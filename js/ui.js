// 军令台与地图交互。弹窗独立于战局刷新，避免推进期间丢失编制输入。
import { FACTIONS, FORMATIONS, TACTICS } from './config.js';
import { getOfficer, OFFICERS } from './data_officers.js';
import { sound } from './audio.js';
import { icon } from './icons.js';
import { officerAvatar, officerPortrait, statsRadarSvg } from './portraits.js';

const $ = id => document.getElementById(id);
const number = value => Math.floor(Number(value) || 0).toLocaleString('zh-CN');
const plain = value => String(value ?? '').replace(/[\p{Extended_Pictographic}️‍⃣]/gu, '').trim();
const escape = value => plain(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const factionOf = id => FACTIONS[id] || FACTIONS.neutral;

export class UIController {
  constructor(game, renderer) {
    this.game = game;
    this.renderer = renderer;
    this.activeModal = null;
    this.currentView = 'battle';
    this.territoryVisible = Boolean(renderer.showTerritory);
    this.lastLog = null;
    this.targetingArmyId = null;
    document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
    this.initEventListeners();
    this.syncMapButtons();
    if (!game.selectedEntity) {
      const city = game.cities.find(item => item.id === 'jiangling') || game.cities[0];
      if (city) this.selectEntity(city, 'city');
    } else this.showInspectorPanel();
    this.updateTopBar();
    this.renderLogStream();
  }

  initEventListeners() {
    const canvas = this.renderer.canvas;
    let drag = null;
    document.addEventListener('pointerdown', () => { sound.init(); sound.resume(); }, { once: true });
    canvas.addEventListener('contextmenu', event => event.preventDefault());
    canvas.addEventListener('pointerdown', event => {
      if (drag || ![0, 2].includes(event.button)) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false, rotate: event.button === 2 };
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
    });
    canvas.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) drag.moved = true;
      if (drag.moved) {
        canvas.classList.add('is-dragging');
        if (drag.rotate) this.renderer.orbit(dx, dy);
        else this.renderer.pan(dx, dy);
      }
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    const endPointer = (event, cancelled = false) => {
      if (!drag || event.pointerId !== drag.id) return;
      const current = drag;
      drag = null;
      canvas.classList.remove('is-dragging');
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (cancelled || current.rotate || current.moved || Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 5) return;
      const hex = this.renderer.pickHex(event.clientX, event.clientY);
      if (hex) this.handleHexClick(hex.col, hex.row);
    };
    canvas.addEventListener('pointerup', event => endPointer(event));
    canvas.addEventListener('pointercancel', event => endPointer(event, true));
    canvas.addEventListener('lostpointercapture', () => { drag = null; canvas.classList.remove('is-dragging'); });
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      this.renderer.zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
    $('world-labels').addEventListener('click', event => {
      const label = event.target.closest('button[data-city],button[data-army],button[data-fief]');
      if (!label) return;
      for (const [type, collection] of [['army', this.game.armies], ['city', this.game.cities], ['fief', this.game.fiefs]]) {
        if (label.dataset[type] === undefined) continue;
        const entity = collection.find(item => item.id === label.dataset[type]);
        if (entity) this.handleHexClick(entity.col, entity.row, type, entity.id);
        break;
      }
    });
    window.addEventListener('keydown', event => {
      const target = event.target;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || $('modal-wrapper').open || target.closest('input,select,textarea,button,[contenteditable="true"]')) return;
      if (event.code === 'Escape' && this.targetingArmyId) {
        event.preventDefault();
        this.targetingArmyId = null;
        this.updateInspectorPanel();
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) this.togglePlay();
      }
      if (target === canvas) {
        const moves = { ArrowLeft: [65, 0], ArrowRight: [-65, 0], ArrowUp: [0, 65], ArrowDown: [0, -65] };
        if (moves[event.key]) { event.preventDefault(); this.renderer.pan(...moves[event.key]); }
        if (['+', '=', '-', '_'].includes(event.key)) { event.preventDefault(); this.renderer.zoomBy(['+', '='].includes(event.key) ? 1.15 : 1 / 1.15); }
      }
    });
    $('modal-wrapper').addEventListener('close', () => { this.activeModal = null; $('modal-wrapper').returnValue = ''; });
    this.game.onUIUpdate = () => {
      this.updateTopBar();
      this.renderLogStream();
      if (this.game.selectedEntity) this.updateInspectorPanel();
    };
  }

  selectEntity(entity, type) {
    this.game.selectedEntity = entity;
    this.game.selectedType = type;
    this.renderer.selectEntity(entity, type);
    this.showInspectorPanel();
  }

  handleHexClick(col, row, preferredType = null, preferredId = null) {
    if (this.targetingArmyId) {
      const res = this.game.redirectArmy(this.targetingArmyId, col, row);
      if (res.ok) {
        this.targetingArmyId = null;
        this.updateInspectorPanel();
        this.renderLogStream();
      } else {
        this.game.logMessage(`⚠️【军令受阻】${res.reason}`);
        this.renderLogStream();
      }
      return;
    }
    sound.playClick();
    const collections = [['army', this.game.armies], ['city', this.game.cities], ['fief', this.game.fiefs]];
    if (preferredType) {
      const collection = collections.find(([type]) => type === preferredType)?.[1];
      const entity = collection?.find(item => item.id === preferredId);
      if (entity) { this.selectEntity(entity, preferredType); return; }
    }
    for (const [type, collection] of collections) {
      const entity = collection.find(item => item.col === col && item.row === row);
      if (entity) { this.selectEntity(entity, type); return; }
    }
    const cell = this.game.hexMap.grid[row]?.[col];
    if (cell) this.selectEntity(cell, 'hex');
  }

  togglePlay() { sound.init(); this.game.togglePlay(); }
  setSpeed(speed) { this.game.setSpeed(speed); sound.playClick(); }
  setView(view) {
    this.currentView = view;
    this.renderer.setView(view);
    this.syncMapButtons();
    sound.playClick();
  }
  setLayer(visible) {
    if (this.territoryVisible !== visible) this.territoryVisible = this.renderer.toggleTerritory();
    this.syncMapButtons();
    sound.playClick();
  }
  syncMapButtons() {
    for (const view of ['overview', 'battle']) $(`view-${view}`).setAttribute('aria-pressed', String(this.currentView === view));
    $('layer-terrain').setAttribute('aria-pressed', String(!this.territoryVisible));
    $('layer-territory').setAttribute('aria-pressed', String(this.territoryVisible));
  }
  locateJiangling() {
    const city = this.game.cities.find(item => item.id === 'jiangling');
    if (!city) return;
    this.renderer.centerOnHex(city.col, city.row);
    this.selectEntity(city, 'city');
    sound.playClick();
  }
  toggleSound() {
    sound.init();
    sound.enabled = !sound.enabled;
    const button = $('btn-sound');
    button.innerHTML = icon(sound.enabled ? 'volume' : 'mute');
    button.setAttribute('aria-label', sound.enabled ? '静音' : '开启声音');
    button.setAttribute('aria-pressed', String(!sound.enabled));
    if (sound.enabled) sound.playClick();
  }
  toggleLog() {
    const expanded = $('log-toggle').getAttribute('aria-expanded') !== 'true';
    $('log-toggle').setAttribute('aria-expanded', String(expanded));
    $('log-toggle').textContent = expanded ? '收起' : '展开';
    $('log-stream').hidden = !expanded;
  }

  updateTopBar() {
    const cities = this.game.cities.filter(city => city.faction === this.game.playerFaction);
    const gold = cities.reduce((sum, city) => sum + city.gold, 0);
    const food = cities.reduce((sum, city) => sum + city.food, 0);
    const soldiers = cities.reduce((sum, city) => sum + city.soldiers, 0) + this.game.armies.filter(army => army.faction === this.game.playerFaction).reduce((sum, army) => sum + army.soldiers, 0);
    const faction = factionOf(this.game.playerFaction);
    $('hud-faction-name').textContent = `${faction.name} · ${faction.shortName}`;
    $('hud-gold').textContent = number(gold);
    $('hud-food').textContent = number(food);
    $('hud-soldiers').textContent = number(soldiers);
    $('hud-cities').textContent = `${cities.length} 座`;
    $('hud-time').textContent = `${this.game.year}年 ${this.game.month}月 ${['上旬', '中旬', '下旬'][this.game.deca - 1]}`;
    const playing = this.game.isPlaying;
    $('hud-phase').textContent = playing ? '军令执行' : '战略研判';
    $('advance-status').textContent = playing ? '各军奉令行进，再按空格暂停' : '运筹帷幄，静候军令';
    const play = $('btn-play-toggle');
    const playState = String(playing);
    if (play.dataset.playing !== playState) {
      play.innerHTML = `${icon(playing ? 'pause' : 'play')}<span>${playing ? '暂缓行军' : '推进战局'}</span><kbd>空格</kbd>`;
      play.classList.toggle('is-playing', playing);
      play.dataset.playing = playState;
      play.setAttribute('aria-pressed', playState);
    }
    document.querySelectorAll('[data-speed]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.speed) === this.game.gameSpeed)));
  }

  renderLogStream() {
    const newest = this.game.logs[0];
    if (this.lastLog === newest) return;
    this.lastLog = newest;
    $('log-stream').innerHTML = this.game.logs.slice(0, 12).map(log => `<div class="log-item"><span class="log-time">${escape(log.time)}</span><span class="log-text">${escape(log.text)}</span></div>`).join('') || '<p class="empty-message">四野静谧，尚无军情。</p>';
  }

  showInspectorPanel() { $('inspector-panel').hidden = false; this.updateInspectorPanel(); }

  updateInspectorPanel() {
    const entity = this.game.selectedEntity;
    const type = this.game.selectedType;
    if (!entity) return;
    const faction = factionOf(type === 'hex' ? entity.owner : entity.faction);
    const own = entity.faction === this.game.playerFaction;
    const row = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    const header = (kicker, name) => `<div class="panel-header"><div class="panel-kicker">${kicker}</div><div class="panel-title-row"><h2>${escape(name)}</h2><span class="faction-badge">${escape(faction.name)}</span></div></div>`;
    let content = '';
    if (type === 'city') {
      const governor = getOfficer(entity.governor);
      const officers = entity.officers.map(id => getOfficer(id)).filter(Boolean);
      const officerChips = officers.map(o => `<button type="button" class="officer-chip" onclick="window.ui.openOfficerModal('${escape(o.id)}')">${officerAvatar(o, 24)}<span>${escape(o.name)}</span></button>`).join('');
      const fiefs = this.game.fiefs.filter(fief => fief.cityId === entity.id && fief.faction === entity.faction).length;
      content = `${header('城池要览', entity.name)}<div class="panel-body"><p class="entity-description">据城蓄粮，控扼山河。城防与兵站，是出征的根本。</p><dl class="detail-list">${row('太守', escape(governor?.name || '暂缺'))}${row('驻军', `${number(entity.soldiers)} <small>/ ${number(entity.maxSoldiers)}</small>`)}${row('城防', `${number(entity.durability)} <small>/ ${number(entity.maxDurability)}</small>`)}${row('府库', `${number(entity.gold)} <small>贯</small>`)}${row('兵粮', `${number(entity.food)} <small>石</small>`)}${row('所辖据点', `${fiefs} 处`)}</dl><div class="officer-list"><span>驻城将领（点击查看详情）</span><div class="officer-chips">${officerChips || '暂无驻留武将'}</div></div>${own ? `<div class="panel-actions"><button class="btn btn-primary" data-inspector-action="dispatch">${icon('sword')}拜将出征</button><button class="btn" onclick="window.ui.openOverseerModal()">内政</button></div>` : '<p class="panel-footnote">从令台出征，可将此城设为进军目标。</p>'}</div>`;
    } else if (type === 'army') {
      const commander = getOfficer(entity.commanderId);
      const formation = FORMATIONS[entity.formation.toUpperCase()] || FORMATIONS.YULIN;
      const base = this.game.cities.find(city => city.id === entity.cityId);
      const stateMap = { marching: '行军中', idle: '原地待命', engaging: '交战中', confused: '混乱动摇', routed: '溃散', returned: '已归建' };
      const stateText = entity.retreating ? '班师回城中' : (stateMap[entity.state] || '待命');
      const targetEntity = this.game.cities.find(c => c.col === entity.targetCol && c.row === entity.targetRow) || this.game.fiefs.find(f => f.col === entity.targetCol && f.row === entity.targetRow);
      const targetText = entity.state === 'idle' && (!entity.path || !entity.path.length) ? '无（已抵达）' : (targetEntity ? targetEntity.name : `(${entity.targetCol}, ${entity.targetRow})`);
      const isTargeting = this.targetingArmyId === entity.id;
      const actions = own ? (isTargeting
        ? `<p class="panel-footnote">请在地图上点击目标城池、府邑或地块（按 Esc 取消）。</p><div class="panel-actions"><button class="btn" data-inspector-action="cancel-redirect">取消改道</button></div>`
        : `<div class="panel-actions"><button class="btn btn-primary" data-inspector-action="redirect">${icon('sword')}改道进军</button><button class="btn" data-inspector-action="retreat">班师回城</button></div>`) : '';
      const commanderCard = commander ? `<button type="button" class="army-commander-card" onclick="window.ui.openOfficerModal('${escape(commander.id)}')">${officerAvatar(commander, 46)}<div><strong>${escape(commander.name)}</strong><small>${escape(commander.title)} · 统${commander.stats.lead} 武${commander.stats.might} 智${commander.stats.intel}</small></div></button>` : '';
      content = `${header('野外军势', `${commander?.name || '无名'}军`)}<div class="panel-body">${commanderCard}<p class="entity-description">${escape(formation.desc)}</p><dl class="detail-list">${row('状态', escape(stateText))}${row('进军目标', escape(targetText))}${row('阵型', escape(formation.name))}${row('兵力', `${number(entity.soldiers)} <small>人</small>`)}${row('士气', `${number(entity.morale)} <small>/ 100</small>`)}${row('兵站', entity.isCutOff ? '<span class="tag-danger">粮道断绝</span>' : '<span class="tag-success">粮道畅通</span>')}${row('补给本城', escape(base?.name || '无'))}${row('战法蓄意', `${number(entity.tacticsGauge)}%`)}</dl><div class="officer-list"><span>武将个性</span>${commander?.traits.map(escape).join('、') || '无'}</div>${actions}</div>`;
    } else if (type === 'fief') {
      const city = this.game.cities.find(item => item.id === entity.cityId);
      const overseer = getOfficer(entity.overseer);
      content = `${header(entity.isPass ? '关隘要冲' : '战略据点', entity.name)}<div class="panel-body"><p class="entity-description">兵站中继与领邑税赋，皆系于此。确保粮道与本城连通。</p><dl class="detail-list">${row('所属城池', escape(city?.name || '无'))}${row('担当官', escape(overseer?.name || '尚未委任'))}${row('基础旬产金', `${number(entity.goldPerTurn)} 贯`)}${row('基础旬产粮', `${number(entity.foodPerTurn)} 石`)}</dl>${own ? '<div class="panel-actions"><button class="btn btn-primary" data-inspector-action="overseer">委任内政官</button></div>' : ''}</div>`;
    } else {
      content = `${header('山川地势', entity.terrain.name)}<div class="panel-body"><p class="entity-description">${escape(entity.terrain.desc)}</p><dl class="detail-list">${row('坐标', `${entity.col}, ${entity.row}`)}${row('行军消耗', `${entity.terrain.moveCost} 倍`)}${row('防御加成', `${Math.round(entity.terrain.defBonus * 100)}%`)}</dl></div>`;
    }
    const panel = $('inspector-panel');
    // 数据没有变化时保留现有节点，不打断键盘焦点或滚动。
    if (panel.dataset.signature === content) return;
    panel.dataset.signature = content;
    const focusedAction = panel.contains(document.activeElement) ? document.activeElement.dataset.inspectorAction : null;
    panel.innerHTML = content;
    panel.querySelector('[data-inspector-action="dispatch"]')?.addEventListener('click', () => this.openDispatchModal(entity.id));
    panel.querySelector('[data-inspector-action="overseer"]')?.addEventListener('click', () => this.openOverseerModal(entity.id));
    panel.querySelector('[data-inspector-action="redirect"]')?.addEventListener('click', () => { this.targetingArmyId = entity.id; this.updateInspectorPanel(); });
    panel.querySelector('[data-inspector-action="cancel-redirect"]')?.addEventListener('click', () => { this.targetingArmyId = null; this.updateInspectorPanel(); });
    panel.querySelector('[data-inspector-action="retreat"]')?.addEventListener('click', () => {
      const res = this.game.retreatArmy(entity.id);
      if (!res.ok) this.game.logMessage(`⚠️【军令受阻】${res.reason}`);
      this.updateInspectorPanel();
      this.renderLogStream();
    });
    if (focusedAction && !$('modal-wrapper').open) panel.querySelector(`[data-inspector-action="${focusedAction}"]`)?.focus({ preventScroll: true });
  }

  openModal(type, title, subtitle, content, footer = '', wide = false) {
    const dialog = $('modal-wrapper');
    this.activeModal = type;
    dialog.classList.toggle('modal-wide', wide);
    dialog.innerHTML = `<div class="modal-header"><div><h1 id="modal-title">${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div><button class="modal-close" aria-label="关闭弹窗" onclick="window.ui.closeModal()">${icon('close')}</button></div><div class="modal-content">${content}<p class="form-error" id="modal-error" role="status"></p></div>${footer ? `<div class="modal-footer">${footer}</div>` : ''}`;
    sound.playClick();
    if (!dialog.open) dialog.showModal();
  }
  closeModal() { sound.playClick(); $('modal-wrapper').close(); this.activeModal = null; }
  modalError(message) { $('modal-error').textContent = message; }

  openDispatchModal(preferredCityId = null) {
    const cities = this.game.cities.filter(city => city.faction === this.game.playerFaction);
    if (!cities.length) {
      this.openModal('dispatch', '拜将出征', '军令编制', '<p class="empty-message">已无可用城池，暂不能派遣军队。</p>');
      return;
    }
    const selected = this.game.selectedType === 'city' ? this.game.selectedEntity?.id : null;
    const current = cities.find(city => city.id === preferredCityId) || cities.find(city => city.id === selected) || cities.find(city => city.id === 'jiangling') || cities[0];
    const content = `<div class="form-row"><label for="dispatch-city">出征城池</label><select id="dispatch-city" autofocus onchange="window.ui.onDispatchCityChange(this.value)">${cities.map(city => `<option value="${escape(city.id)}" ${city.id === current.id ? 'selected' : ''}>${escape(city.name)} · 驻军 ${number(city.soldiers)} · 粮 ${number(city.food)}</option>`).join('')}</select></div><div class="form-row"><label for="dispatch-commander">领军主将</label><select id="dispatch-commander"></select></div><fieldset class="form-row"><legend>行军阵型</legend><div class="formation-grid">${Object.values(FORMATIONS).map((formation, index) => `<label class="formation-card"><input type="radio" name="dispatch-formation" value="${formation.id}" ${index === 0 ? 'checked' : ''}><span class="f-info"><strong>${escape(formation.name)}</strong><p>${escape(formation.desc)}</p></span></label>`).join('')}</div></fieldset><div class="form-row"><div class="soldier-heading"><label for="dispatch-soldiers">出征兵力</label><output id="soldiers-num" for="dispatch-soldiers">0 人</output></div><input type="range" id="dispatch-soldiers" min="0" max="0" step="100" value="0" oninput="window.ui.updateSoldierCount()" aria-describedby="soldiers-hint"><p id="soldiers-hint" class="field-hint"></p></div><div class="form-row"><label for="dispatch-target">进军目标</label><select id="dispatch-target"></select><p class="field-hint">优先攻取襄阳，也可选择府邑与关隘。出征后按“推进战局”执行军令。</p></div>`;
    this.openModal('dispatch', '拜将出征', '定主将 · 选军阵 · 明进退', content, '<button class="btn" onclick="window.ui.closeModal()">暂缓</button><button class="btn btn-primary" id="dispatch-confirm" onclick="window.ui.confirmDispatch()">下达出征令</button>');
    this.onDispatchCityChange(current.id);
  }

  onDispatchCityChange(cityId) {
    const city = this.game.cities.find(item => item.id === cityId && item.faction === this.game.playerFaction);
    if (!city || !$('dispatch-commander')) return;
    const previousCommander = $('dispatch-commander').value;
    const officers = city.officers.map(getOfficer).filter(officer => officer && !this.game.armies.some(army => army.commanderId === officer.id) && !this.game.fiefs.some(fief => fief.overseer === officer.id));
    $('dispatch-commander').innerHTML = officers.length ? officers.map(officer => `<option value="${escape(officer.id)}">${escape(officer.name)} · 统 ${officer.stats.lead} / 武 ${officer.stats.might} / 智 ${officer.stats.intel}</option>`).join('') : '<option value="">城内无空闲将领</option>';
    if (officers.some(officer => officer.id === previousCommander)) $('dispatch-commander').value = previousCommander;
    const maximum = Math.max(0, Math.floor((city.soldiers - 2000) / 100) * 100);
    const slider = $('dispatch-soldiers');
    slider.min = maximum >= 2000 ? '2000' : '0';
    slider.max = String(maximum);
    slider.value = String(maximum >= 2000 ? Math.min(8000, maximum) : 0);
    slider.disabled = maximum < 2000;
    $('soldiers-hint').textContent = maximum >= 2000 ? `留守至少 2,000 人，本城可出征上限 ${number(maximum)} 人。` : '本城需至少 4,000 驻军，方可留守 2,000 人并派出一军。';
    this.updateSoldierCount();
    const distance = target => Math.hypot(target.col - city.col, target.row - city.row);
    const cities = this.game.cities.filter(target => target.id !== city.id).sort((a, b) => {
      const score = target => target.id === 'xiangyang' && target.faction !== this.game.playerFaction ? -10000 : target.faction !== this.game.playerFaction ? 0 : 10000;
      return score(a) - score(b) || distance(a) - distance(b);
    });
    const fiefs = this.game.fiefs.filter(target => target.col !== city.col || target.row !== city.row).sort((a, b) => Number(a.faction === this.game.playerFaction) - Number(b.faction === this.game.playerFaction) || distance(a) - distance(b));
    $('dispatch-target').innerHTML = `<optgroup label="城池">${cities.map(target => `<option value="${target.col},${target.row}">${escape(target.name)} · ${escape(factionOf(target.faction).name)}</option>`).join('')}</optgroup><optgroup label="府邑与关隘">${fiefs.map(target => `<option value="${target.col},${target.row}">${escape(target.name)} · ${escape(factionOf(target.faction).name)}</option>`).join('')}</optgroup>`;
    const selectedTarget = this.game.selectedEntity;
    if (['city', 'fief'].includes(this.game.selectedType) && selectedTarget?.id !== city.id && selectedTarget?.faction !== this.game.playerFaction) $('dispatch-target').value = `${selectedTarget.col},${selectedTarget.row}`;
    $('dispatch-confirm').disabled = !officers.length || maximum < 2000 || !$('dispatch-target').value;
    this.modalError(!officers.length ? '城内暂无空闲将领，请选择其他城池。' : '');
  }
  updateSoldierCount() { $('soldiers-num').textContent = `${number($('dispatch-soldiers').value)} 人`; }

  confirmDispatch() {
    const city = this.game.cities.find(item => item.id === $('dispatch-city').value && item.faction === this.game.playerFaction);
    const commanderId = $('dispatch-commander').value;
    const soldiers = Number($('dispatch-soldiers').value);
    const formation = document.querySelector('input[name="dispatch-formation"]:checked')?.value || 'yulin';
    const [targetCol, targetRow] = $('dispatch-target').value.split(',').map(Number);
    if (!city || !city.officers.includes(commanderId) || this.game.armies.some(army => army.commanderId === commanderId)) { this.modalError('主将已无法出征，请重新选择城池与主将。'); return; }
    if (!Number.isFinite(soldiers) || soldiers < 2000 || soldiers > city.soldiers - 2000) { this.modalError('可出征兵力不足，请保留至少 2,000 人守城。'); return; }
    if (!Number.isFinite(targetCol) || !Number.isFinite(targetRow)) { this.modalError('请选择有效的进军目标。'); return; }
    const path = this.game.hexMap.findPath(city.col, city.row, targetCol, targetRow, this.game.playerFaction);
    if (!path || path.length < 2) { this.modalError('山河阻隔，当前目标没有可通行路线，请改选其他目标。'); return; }
    city.soldiers -= soldiers;
    const army = this.game.dispatchArmy({ faction: this.game.playerFaction, commanderId, cityId: city.id, col: city.col, row: city.row, targetCol, targetRow, soldiers, formation });
    this.closeModal();
    this.selectEntity(army, 'army');
    this.updateTopBar();
    this.renderLogStream();
  }

  openOverseerModal(preferredId = null) {
    const fiefs = this.game.fiefs.filter(f => f.faction === this.game.playerFaction);
    const officers = this.game.officers.filter(o => o.faction === this.game.playerFaction);
    const rows = fiefs.map(f => {
      const city = this.game.cities.find(c => c.id === f.cityId);
      return `<tr class="${f.id === preferredId ? 'is-preferred' : ''}"><th scope="row">${escape(f.name)}</th><td>${escape(city?.name || '无')}</td><td>${number(f.goldPerTurn)} / ${number(f.foodPerTurn)}</td><td><select aria-label="${escape(f.name)}担当官" onchange="window.ui.assignOverseer('${f.id}',this.value)"><option value="">暂不委任</option>${officers.map(o => `<option value="${o.id}" ${f.overseer === o.id ? 'selected' : ''}>${escape(o.name)} · 政治 ${o.stats.pol}</option>`).join('')}</select></td></tr>`;
    }).join('');
    this.openModal('overseer', '府政委任', '理财足食，方能用兵', `<p class="intro-copy">按旬结算府邑产出。担当官的政治能力提高金钱与兵粮收益；同一官员不可同时担任多府职务，也不能兼任出征主将。</p><div class="table-wrap"><table class="data-table"><thead><tr><th>府邑</th><th>本城</th><th>基础产金 / 产粮</th><th>担当官</th></tr></thead><tbody>${rows}</tbody></table></div>`, '<button class="btn btn-primary" onclick="window.ui.closeModal()">完成委任</button>', true);
  }
  assignOverseer(fiefId, officerId) {
    const fief = this.game.fiefs.find(f => f.id === fiefId && f.faction === this.game.playerFaction);
    if (!fief) return;
    if (officerId && (this.game.armies.some(a => a.commanderId === officerId) || this.game.fiefs.some(f => f.id !== fiefId && f.overseer === officerId))) {
      this.modalError('该将领已领军出征或在其他府邑任职，请改选空闲官员。');
      this.openOverseerModal(fiefId); this.modalError('该将领已有军政职务，委任未生效。'); return;
    }
    fief.overseer = officerId || null;
    this.game.logMessage(`【内政】${fief.name}${officerId ? `委任${getOfficer(officerId).name}为担当官` : '暂撤担当官'}。`);
    this.modalError('委任已生效，下旬结算时计入收益。'); sound.playClick();
  }
  openAutomationModal() {
    const modes = [
      ['off', '亲自统筹', '所有事务由你决定。', '无'],
      ['domestic', '内政托管', '自动委任担当官，并在府库充足时募兵。', '委任 · 募兵'],
      ['military', '军事托管', '自动迎击逼近的敌军，并派军夺取周边据点。', '迎敌 · 出征'],
      ['full', '全托管', '内政与军事一并交由幕府处理。', '委任 · 募兵 · 迎敌 · 出征'],
    ];
    const cards = modes.map(([id, title, desc, scope]) => `<button type="button" class="automation-option" data-automation-mode="${id}" aria-pressed="${this.game.automationMode === id}" onclick="window.ui.setAutomationMode('${id}')"><span class="automation-option-heading"><strong>${title}</strong><span>${scope}</span></span><span>${desc}</span></button>`).join('');
    this.openModal('automation', '军政托管', '托付事务，仍可随时收回军令', `<p class="intro-copy">托管每隔一段时日执行一次。军事托管会调动驻军出征；全托管同时会任命担当官、消耗府库募兵。</p><div class="automation-options">${cards}</div><p class="automation-current" id="automation-current" role="status"></p>`, '<button class="btn" onclick="window.ui.closeModal()">返回战局</button>', true);
    this.updateAutomationModal();
  }

  setAutomationMode(mode) {
    if (!['off', 'domestic', 'military', 'full'].includes(mode)) return;
    if (this.game.automationMode === mode) return;
    this.game.automationMode = mode;
    const names = { off: '亲自统筹', domestic: '内政托管', military: '军事托管', full: '全托管' };
    this.game.logMessage(`【军令】${mode === 'off' ? '收回托管军令，改由主公亲自统筹。' : `已启用${names[mode]}。`}`);
    sound.playClick();
    this.updateAutomationModal();
    this.updateTopBar();
  }

  updateAutomationModal() {
    document.querySelectorAll('[data-automation-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.automationMode === this.game.automationMode)));
    const names = { off: '亲自统筹', domestic: '内政托管', military: '军事托管', full: '全托管' };
    const status = $('automation-current');
    if (status) status.textContent = `当前安排：${names[this.game.automationMode]}`;
  }

  openProposalModal() {
    const advisor = this.game.officers.filter(o => o.faction === this.game.playerFaction).sort((a,b) => b.stats.intel - a.stats.intel)[0];
    const proposals = [
      ['feast', '犒赏三军', '1000', '恢复在野己方军队的全部士气。'],
      ['cut_supply', '袭扰粮道', '800', '使一支敌军的补给中断三日，并削减其士气。'],
      ['farm', '劝课农桑', '1200', '本次屯田使各府基础产粮永久提升 40%，每府仅可推行一次。']
    ];
    this.openModal('proposal', '军师献策', '审势而动，谋定而行', `<div class="advisor-message">${icon('fan')}<div><strong>${escape(advisor?.name || '谋臣')}</strong><p>兵马未动，粮草先行。请主公量府库、度敌情而后施策。</p></div></div>${proposals.map(([id,title,cost,desc]) => `<section class="proposal-card"><h2>${title}<span class="proposal-cost">${cost} 贯</span></h2><p>${desc}</p><button class="btn" onclick="window.ui.executeProposal('${id}')">采纳此策</button></section>`).join('')}`);
  }
  executeProposal(type) {
    const city = this.game.cities.find(c => c.faction === this.game.playerFaction);
    const cost = { feast:1000, cut_supply:800, farm:1200 }[type];
    if (!city || !cost) return;
    const friends = this.game.armies.filter(a => a.faction === this.game.playerFaction);
    const enemies = this.game.armies.filter(a => a.faction !== this.game.playerFaction);
    const fiefs = this.game.fiefs.filter(f => f.faction === this.game.playerFaction && !f.farmed);
    if (city.gold < cost) { this.modalError(`${city.name}府库不足 ${cost} 贯。`); return; }
    if (type === 'feast' && !friends.length) { this.modalError('暂无己方在野部队，无需犒赏。'); return; }
    if (type === 'cut_supply' && !enemies.length) { this.modalError('暂无可袭扰的敌方部队。'); return; }
    if (type === 'farm' && !fiefs.length) { this.modalError('现有府邑均已推行屯田。'); return; }
    city.gold -= cost;
    if (type === 'feast') friends.forEach(a => { a.morale = 100; });
    if (type === 'cut_supply') { enemies[0].supplyRaidDays = 3; enemies[0].isCutOff = true; enemies[0].morale = Math.max(0,enemies[0].morale-30); }
    if (type === 'farm') fiefs.forEach(f => { f.foodPerTurn = Math.floor(f.foodPerTurn*1.4); f.farmed = true; });
    this.game.logMessage(`【军师】${{feast:'犒赏三军，士气恢复',cut_supply:'袭扰敌军补给，持续三日',farm:'劝课农桑，增加府邑粮产'}[type]}，耗资${cost}贯。`);
    sound.playChime(); this.closeModal(); this.updateTopBar();
  }
  openFactionsModal() {
    const rows = Object.values(FACTIONS).filter(f => f.id !== 'neutral').map(f => {
      const cities = this.game.cities.filter(c => c.faction === f.id);
      const soldiers = cities.reduce((s,c) => s+c.soldiers,0) + this.game.armies.filter(a => a.faction === f.id).reduce((s,a) => s+a.soldiers,0);
      return `<tr><th scope="row">${escape(f.name)}</th><td>${cities.length}</td><td>${this.game.fiefs.filter(x=>x.faction===f.id).length}</td><td>${number(soldiers)}</td><td>${escape(f.desc)}</td></tr>`;
    }).join('');
    this.openModal('factions','天下大势','列国军势与领地一览',`<div class="table-wrap"><table class="data-table"><thead><tr><th>势力</th><th>城池</th><th>府邑</th><th>总兵</th><th>势力</th></tr></thead><tbody>${rows}</tbody></table></div>`,'<button class="btn btn-primary" onclick="window.ui.closeModal()">返回沙盘</button>',true);
  }
  openHelpModal() {
    this.openModal('help','用兵指南','山川有形，进退有度',`<div class="help-grid"><section><h2>观察山河</h2><p>左键或单指拖动平移，右键拖动旋转，滚轮缩放。俯瞰适合观察全局，临阵适合查看城池与军阵；势力图层显示领土边界。聚焦地图后，也可使用方向键与加减键。</p></section><section><h2>下达军令</h2><p>选择己方城池，点击拜将出征，编制主将、兵力和阵型，指定府邑或敌城。点击推进战局执行，按空格暂停；弹窗打开时暂缓模拟。</p></section><section><h2>粮道与阵型</h2><p>部队行军开辟己方领土，需连续连通己方城邑或据点才能补给。断粮会降低士气与兵力。锋矢重机动，方圆重防守，雁行远射，鹤翼扩张，冲车擅长破城。</p></section><section><h2>军政相辅</h2><p>委任高政治官员增加每旬府邑收益，军师计策消耗府库。当前为本地架空战略沙盘，地貌和武将编制不代表真实历史，刷新页面会重新开局。</p></section></div>`,'<button class="btn btn-primary" onclick="window.ui.closeModal()">返回战局</button>',true);
  }
  openRosterModal(filterFaction = 'all') {
    const factions = [['all', '全部'], ...Object.values(FACTIONS).filter(f => f.id !== 'neutral').map(f => [f.id, f.name])];
    const list = OFFICERS.filter(o => filterFaction === 'all' || o.faction === filterFaction);
    const filters = factions.map(([id, name]) => `<button type="button" aria-pressed="${filterFaction === id}" onclick="window.ui.openRosterModal('${id}')">${escape(name)}</button>`).join('');
    const cards = list.map(o => `<button type="button" class="roster-card" onclick="window.ui.openOfficerModal('${escape(o.id)}')">${officerAvatar(o, 46)}<div><strong>${escape(o.name)}</strong><small>${escape(factionOf(o.faction).shortName)} · ${escape(o.title)}</small><small>统${o.stats.lead} 武${o.stats.might} 智${o.stats.intel} 政${o.stats.pol} 魅${o.stats.cha}</small></div></button>`).join('');
    this.openModal('roster', '天下名将录', '五维能力 · 专属战法 · 人物列传', `<div class="roster-filters">${filters}</div><div class="roster-grid">${cards}</div>`, '<button class="btn btn-primary" onclick="window.ui.closeModal()">返回沙盘</button>', true);
  }
  openOfficerModal(officerId) {
    const o = getOfficer(officerId);
    if (!o) return;
    const faction = factionOf(o.faction);
    const tactic = TACTICS[o.tactic] || TACTICS.WEIWU;
    const statList = [['统帅', o.stats.lead], ['武力', o.stats.might], ['智力', o.stats.intel], ['政治', o.stats.pol], ['魅力', o.stats.cha]].map(([label, val]) => `<div class="stat-bar-row"><span>${label}</span><div class="stat-bar-track"><div class="stat-bar-fill" style="width:${val}%"></div></div><strong>${val}</strong></div>`).join('');
    const content = `
      <div class="officer-detail-grid">
        <div class="officer-portrait-box">${officerPortrait(o)}</div>
        <div>
          <div class="officer-meta-bar">
            <span class="faction-badge">${escape(faction.name)}</span>
            <span class="officer-title-tag">${escape(o.title)}</span>
            <span class="officer-title-tag">忠诚 ${o.loyalty}</span>
          </div>
          <p class="intro-copy" style="margin-bottom:10px">${escape(o.bio)}</p>
          <div class="officer-stats-wrap">
            ${statsRadarSvg(o.stats, faction.borderColor || '#bba477')}
            <div class="stat-bars">${statList}</div>
          </div>
          <div class="officer-tactic-box">
            <strong>专属战法：${escape(tactic.name)}（冷却 ${tactic.cooldown} 回合）</strong>
            <p>${escape(tactic.effectDesc)}</p>
          </div>
          <div class="officer-list"><span>武将个性</span>${o.traits.map(escape).join(' · ')}</div>
        </div>
      </div>
    `;
    this.openModal('officer', o.name, `${faction.name} · ${o.title}`, content, '<button class="btn" onclick="window.ui.openRosterModal()">名将录</button><button class="btn btn-primary" onclick="window.ui.closeModal()">关闭</button>', true);
  }
}

