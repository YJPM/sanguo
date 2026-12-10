/** 启动三维沙盘；固定逻辑步长与渲染分离，避免帧率改变游戏速度。 */
import { Game } from './game.js';
import { Renderer } from './renderer.js';
import { UIController } from './ui.js';
import { sound } from './audio.js';

function start() {
  const boot = document.getElementById('scene-loading');
  try {
    const game = new Game();
    // 开局军势属于真实可操作状态，兵员来自对应城池，并非装饰模型。
    for (const [cityId, commanderId, col, row, soldiers, formation] of [
      ['jiangling', 'guanyu', 39, 36, 8000, 'yulin'],
      ['jiangling', 'zhaoyun', 36, 36, 5000, 'fengshi'],
      ['xuchang', 'xiahoudun', 43, 30, 7000, 'yulin'],
      ['jianye', 'zhouyu', 59, 35, 6000, 'yanxing'],
      ['xiapi', 'lvbu', 54, 26, 7000, 'fengshi'],
    ]) {
      const city = game.cities.find(c => c.id === cityId);
      city.soldiers -= soldiers;
      game.dispatchArmy({ faction: city.faction, commanderId, cityId, col, row, targetCol: col, targetRow: row, soldiers, formation });
      game.hexMap.paintArmyPath(col, row, city.faction, formation);
    }
    game.logs = [];
    game.logMessage('荆州军已于江陵城外集结。选择城池拜将出阵，或推进时序观察战局。');
    const renderer = new Renderer(document.getElementById('game-canvas'), game);
    const ui = new UIController(game, renderer);
    Object.assign(window, { game, renderer, ui, sound });
    renderer.centerOnHex(38, 38); renderer.setView('battle');
    renderer.warmup();
    renderer.distance = renderer.desiredDistance; renderer.polar = renderer.desiredPolar; renderer.updateCamera(1);
    game.selectedEntity = game.cities.find(c => c.id === 'jiangling'); game.selectedType = 'city';
    renderer.selectEntity(game.selectedEntity, 'city');
    ui.updateTopBar(); ui.renderLogStream(); ui.showInspectorPanel();
    window.addEventListener('resize', () => renderer.resize(innerWidth, innerHeight));
    window.addEventListener('pagehide', () => renderer.dispose(), { once: true });
    let last = performance.now(), accumulator = 0;
    let uiTimer = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, .08); last = now;
      if (document.hidden) { accumulator = 0; return; }
      const modalOpen = document.getElementById('modal-wrapper')?.open;
      if (game.isPlaying && !modalOpen) {
        accumulator += dt * game.gameSpeed;
        while (accumulator >= .25) { game.tick(); accumulator -= .25; }
      } else accumulator = 0;
      renderer.render(dt);
      uiTimer += dt;
      if (uiTimer > .4) { uiTimer = 0; ui.updateTopBar(); if (game.isPlaying) ui.updateInspectorPanel(); }
      if (boot && !boot.hidden) boot.hidden = true;
      window.__ready = true;
    }
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    if (boot) { boot.hidden = false; boot.textContent = `三维场景未能启动：${error.message}。请确认浏览器已开启硬件加速。`; }
    else { const el = document.createElement('p'); el.style.cssText = 'position:fixed;inset:30%;z-index:999;background:#11231f;color:white;padding:30px'; el.textContent = `三维场景未能启动：${error.message}`; document.body.appendChild(el); }
  }
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', start, { once: true }); else start();
