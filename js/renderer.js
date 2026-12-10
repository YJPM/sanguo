/** 写实向三维战略场景：连续地形、动态河水、汉式城邑、军阵与透视拾取。 */
import T from './vendor/three.js';
import { FACTIONS, FORMATIONS } from './config.js';
import { getOfficer } from './data_officers.js';
import { Landscape, WORLD, hexWorld, clamp, random } from './landscape.js';
import { ModelFactory } from './world_models.js';
import { officerAvatar, officerPortrait } from './portraits.js';

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas; this.game = game; this.showTerritory = false;
    this.scene = new T.Scene(); this.scene.background = new T.Color('#bac1b0');
    this.scene.fog = new T.FogExp2('#b8c0ae', .0015);
    this.webgl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.webgl.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
    this.webgl.outputColorSpace = T.SRGBColorSpace;
    this.webgl.toneMapping = T.ACESFilmicToneMapping; this.webgl.toneMappingExposure = 1.12;
    this.webgl.shadowMap.enabled = true; this.webgl.shadowMap.type = T.PCFSoftShadowMap;
    this.camera = new T.PerspectiveCamera(43, 1, 1, 2600);
    this.target = new T.Vector3(790, 10, 635);
    this.distance = 350; this.desiredDistance = 350;
    this.azimuth = .12; this.polar = .83; this.desiredPolar = .83;
    this.raycaster = new T.Raycaster(); this.ndc = new T.Vector2(); this.clock = 0; this.frame = 0;
    // 每帧复用的临时对象，避免在渲染循环里反复分配造成 GC 抖动。
    this._projectVec = new T.Vector3(); this._armyTarget = new T.Vector3(); this._zero = new T.Vector3(0, 0, 0);
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.models = new ModelFactory(); this.armyModels = new Map(); this.cityModels = new Map(); this.labels = new Map(); this.effects = new Map();
    this.labelLayer = document.getElementById('world-labels');
    if (!this.labelLayer) { this.labelLayer = document.createElement('div'); this.labelLayer.id = 'world-labels'; document.body.appendChild(this.labelLayer); }
    this.installWorldStyles(); this.setupLighting();
    this.landscape = new Landscape(this.scene, game.cities);
    for (const city of game.cities) { const model = this.models.city(city, this.landscape); this.cityModels.set(city.id, model); this.scene.add(model); this.makeLabel(city, 'city'); }
    this.fiefModels = new Map();
    for (const fief of game.fiefs) { const model = this.models.fief(fief, this.landscape); this.fiefModels.set(fief.id, model); this.scene.add(model); this.makeLabel(fief, 'fief'); }
    this.paths = new T.Group(); this.scene.add(this.paths);
    this.fxGroup = new T.Group(); this.scene.add(this.fxGroup);
    this.fxMeshes = [];
    this.territory = new T.Group(); this.territory.visible = false; this.scene.add(this.territory); this.updateTerritory();
    this.selection = new T.Mesh(new T.RingGeometry(27, 27.5, 96), new T.MeshBasicMaterial({ color: '#dac793', transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide }));
    this.selection.rotation.x = -Math.PI / 2; this.selection.visible = false; this.scene.add(this.selection);
    this.buildAtmosphere();
    this.freezeStatic();
    this.resize(window.innerWidth, window.innerHeight);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.contextLost = true; this.showError('显卡渲染上下文已中断，请刷新页面恢复三维场景。'); });
    canvas.addEventListener('webglcontextrestored', () => location.reload());
    this.updateCamera(1);
  }
  installWorldStyles() {
    const style = document.createElement('style'); style.textContent = `
      #world-labels{position:fixed;inset:0;z-index:3;pointer-events:none;overflow:hidden}
      .world-label{position:absolute;left:0;top:0;pointer-events:auto;transform:translate(-50%,-100%);border:0;background:transparent;color:#f2ebda;cursor:pointer;text-shadow:0 2px 4px #0c1715,0 0 10px #152019;font:13px 'Microsoft YaHei',sans-serif;white-space:nowrap;padding:4px 8px}
      .world-label b{font:600 21px 'STKaiti','KaiTi','SimSun',serif;letter-spacing:.12em;padding-left:.12em}.world-label small{display:block;font-size:10px;letter-spacing:.05em;color:#efe5ca;margin-top:3px}
      .world-label.city::before{content:'';display:inline-block;width:5px;height:16px;vertical-align:-1px;background:var(--faction);margin-right:7px;box-shadow:0 0 6px #0008}
      .world-label.army{display:flex;align-items:center;gap:8px;font-size:12px;background:linear-gradient(135deg,rgba(17,27,27,.94),rgba(10,17,18,.88));border:1px solid rgba(187,164,119,.35);border-left:3px solid var(--faction);padding:5px 9px 5px 6px;text-shadow:none;text-align:left;box-shadow:0 4px 14px rgba(0,0,0,.55)}
      .world-label.army[hidden]{display:none}
      .world-label.army .army-meta{display:flex;flex-direction:column;gap:2px;min-width:96px}
      .world-label.army .army-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
      .world-label.army b{font:600 13px 'Microsoft YaHei',sans-serif;letter-spacing:0;color:#f4e8c8}
      .world-label.army .army-soldiers{font:600 12px monospace;color:#d4c299}
      .world-label.army .army-morale-track{height:3px;width:100%;background:rgba(255,255,255,.12);overflow:hidden}
      .world-label.army .army-morale-fill{height:100%;transition:width .2s}
      .world-label.army .army-sub{font-size:10px;color:#b8bfb5;display:flex;align-items:center;gap:5px;margin-top:1px}
      .world-label.army .army-sub .cut{color:#f87171;font-weight:600}
      .world-label.fief{font-size:11px;color:#ece3cf;opacity:.85}
      .world-label:focus-visible{outline:2px solid #d7c495;outline-offset:3px}.world-label:hover{color:#fff4bc}.world-label.selected b{color:#f2d995}
      .region-label{position:absolute;pointer-events:none;font:32px 'KaiTi','SimSun',serif;letter-spacing:.5em;color:#f0e9d06b;text-shadow:0 1px 10px #19302399;transform:translate(-50%,-50%)}
      #scene-error{position:fixed;inset:30% 20%;background:#13211ff2;color:#eee4cd;z-index:200;padding:30px;line-height:1.8;border:1px solid #b7a274}
      .battle-float{position:absolute;pointer-events:none;font:600 16px 'Microsoft YaHei',sans-serif;text-shadow:0 2px 5px #071411;transform:translate(-50%,-50%);white-space:nowrap}
      #tactic-banner{position:fixed;z-index:20;left:0;top:0;transform:translate(-50%,calc(-100% - 18px));width:min(350px,84vw);display:flex;align-items:center;gap:14px;padding:10px 14px;background:linear-gradient(135deg,rgba(17,27,27,.96),rgba(10,17,18,.92));border:1px solid #d4c299;border-bottom:2px solid #d4c299;color:#eee4cd;pointer-events:none;box-shadow:0 10px 32px rgba(0,0,0,.78)}
      #tactic-banner::after{content:'';position:absolute;left:50%;bottom:-8px;transform:translateX(-50%);border-left:7px solid transparent;border-right:7px solid transparent;border-top:7px solid #d4c299}
      #tactic-banner .tactic-portrait{width:64px;height:78px;flex-shrink:0;border:1px solid #bba477;box-shadow:0 0 14px rgba(187,164,119,.3);overflow:hidden}
      #tactic-banner .tactic-portrait svg{width:100%;height:100%;display:block}
      #tactic-banner .tactic-portrait .officer-media{width:100%;height:100%}
      #tactic-banner .tactic-portrait img{width:100%;height:100%;object-fit:cover;object-position:center 8%}
      #tactic-banner .tactic-copy{flex:1;min-width:0}
      #tactic-banner .tactic-kicker{font-size:10px;letter-spacing:2px;color:#bba477;margin-bottom:2px}
      #tactic-banner strong{display:block;font:20px/1.2 'KaiTi','SimSun',serif;letter-spacing:2px;color:#f4e8c8;text-shadow:0 2px 8px rgba(0,0,0,.8)}
      #tactic-banner p{font-size:12px;line-height:1.5;margin:5px 0 0;color:#d2c59e}
      #tactic-banner[hidden]{display:none}
    `; document.head.appendChild(style);
  }
  setupLighting() {
    this.scene.add(new T.HemisphereLight('#d9e3e4', '#4a4d30', 2.15));
    this.sun = new T.DirectionalLight('#ffe1ad', 3.1); this.sun.position.set(650, 600, 300); this.sun.castShadow = true;
    const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.left = -300; s.camera.right = 300; s.camera.top = 300; s.camera.bottom = -300; s.camera.near = 1; s.camera.far = 1200; s.bias = -.00025; s.normalBias = .32; s.radius = 2;
    this.scene.add(this.sun, this.sun.target);
    this.webgl.shadowMap.autoUpdate = false; this.webgl.shadowMap.needsUpdate = true;
  }
  buildAtmosphere() {
    const rng = random(89), canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d'), grad = ctx.createRadialGradient(64,64,0,64,64,64); grad.addColorStop(0,'rgba(221,224,206,.15)'); grad.addColorStop(.5,'rgba(221,224,206,.07)'); grad.addColorStop(1,'rgba(221,224,206,0)'); ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
    const texture = new T.CanvasTexture(canvas), material = new T.SpriteMaterial({ map: texture, transparent:true, depthWrite:false, opacity:.55 });
    this.mist=[];
    for(let i=0;i<24;i++){const m=new T.Sprite(material);m.position.set(500+rng()*600,23+rng()*35,450+rng()*220);m.scale.set(100+rng()*150,25+rng()*30,1);this.mist.push(m);this.scene.add(m);}
    this.regions = [];
    for(const [name,col,row] of [['荆 州',34,33],['豫 州',47,26],['扬 州',63,39],['司 隶',35,23],['益 州',16,40]]){
      const el=document.createElement('span');el.className='region-label';el.textContent=name;this.labelLayer.appendChild(el);this.regions.push({el,...hexWorld(col,row)});
    }
  }
  makeLabel(entity,type) {
    const key=`${type}:${entity.id}`; if(this.labels.has(key))return;
    const el=document.createElement('button');el.type='button';el.className=`world-label ${type}`;el.dataset[type]=entity.id;
    el.style.setProperty('--faction',FACTIONS[entity.faction]?.borderColor||'#c8c5ac');
    this.labelLayer.appendChild(el);this.labels.set(key,{el,entity,type});
  }
  // 静态景物（地貌、城邑、据点）永不移动：烘焙一次世界矩阵，之后不再每帧重算。
  freezeStatic() {
    const freeze = root => root.traverse(o => {
      if (o.isMesh || o.isLine || o.isLineSegments || o.isPoints) { o.matrixAutoUpdate = false; o.updateMatrix(); }
    });
    freeze(this.landscape.root);
    for (const model of this.cityModels.values()) freeze(model);
    for (const model of this.fiefModels.values()) freeze(model);
  }
  // 预热着色器，避免首帧与首次阴影渲染卡顿。
  warmup() { this.webgl.compileAsync(this.scene, this.camera).catch(() => {}); }
  showError(message) { let el=document.getElementById('scene-error');if(!el){el=document.createElement('div');el.id='scene-error';document.body.appendChild(el);}el.textContent=message; }
  resize(w,h) { this.webgl.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.width=w;this.height=h; }
  centerOnHex(col,row) { const p=hexWorld(col,row);this.target.set(p.x,this.landscape.height(p.x,p.z),p.z);this.updateCamera(1);this.webgl.shadowMap.needsUpdate=true; }
  setView(view) { this.view=view;this.desiredDistance=view==='overview'?720:205;this.desiredPolar=view==='overview'?.42:1.04; }
  zoomBy(factor) { this.desiredDistance=clamp(this.desiredDistance/factor,95,1450); }
  pan(dx,dy) {
    const k=this.distance/Math.max(500,this.height)*.8,a=this.azimuth;
    this.target.x-= (dx*Math.cos(a)+dy*Math.sin(a))*k;
    this.target.z-= (-dx*Math.sin(a)+dy*Math.cos(a))*k/Math.max(.4,Math.cos(this.polar));
    this.target.x=clamp(this.target.x,40,WORLD.width-40);this.target.z=clamp(this.target.z,35,WORLD.depth-35);this.target.y=this.landscape.height(this.target.x,this.target.z);
  }
  orbit(dx,dy) { this.azimuth-=dx*.005;this.desiredPolar=clamp(this.desiredPolar+dy*.003,.2,1.13); }
  updateCamera(dt) {
    const t=this.reduced.matches?1:1-Math.exp(-dt*8);this.distance=T.MathUtils.lerp(this.distance,this.desiredDistance,t);this.polar=T.MathUtils.lerp(this.polar,this.desiredPolar,t);
    const horizontal=Math.sin(this.polar)*this.distance;
    this.camera.position.set(this.target.x+Math.sin(this.azimuth)*horizontal,this.target.y+Math.cos(this.polar)*this.distance,this.target.z+Math.cos(this.azimuth)*horizontal);
    this.camera.lookAt(this.target);this.camera.updateMatrixWorld();
    this.sun.position.set(this.target.x-150,500,this.target.z-240);this.sun.target.position.set(this.target.x,0,this.target.z);
  }
  project(x,y,z) {
    const p=this._projectVec.set(x,y,z).project(this.camera);
    return {x:(p.x*.5+.5)*this.width,y:(-.5*p.y+.5)*this.height,visible:p.z>0&&p.z<1&&p.x> -1.15&&p.x<1.15&&p.y> -1.2&&p.y<1.2};
  }
  pickHex(clientX,clientY) {
    const rect=this.canvas.getBoundingClientRect();this.ndc.set((clientX-rect.left)/rect.width*2-1,-((clientY-rect.top)/rect.height)*2+1);
    this.raycaster.setFromCamera(this.ndc,this.camera);
    const hits=this.raycaster.intersectObject(this.landscape.ground);
    if(!hits.length)return null;const p=hits[0].point;
    const pixelScaleX=(Math.sqrt(3)*32)/20;
    const pixelScaleY=48/WORLD.stepZ;
    return this.game.hexMap.pixelToHex(p.x*pixelScaleX,p.z*pixelScaleY);
  }
  selectEntity(entity,type) {
    this.selected=entity;this.selectedType=type;
    const p=hexWorld(entity.col,entity.row);this.selection.position.set(p.x,this.landscape.height(p.x,p.z)+.45,p.z);
    this.selection.visible=true;const s=type==='city'?1.12:type==='army'?.35:.45;this.selection.scale.setScalar(s);
  }
  toggleTerritory() { this.showTerritory=!this.showTerritory;this.territory.visible=this.showTerritory;this.updateTerritory();return this.showTerritory; }
  updateTerritory() {
    while(this.territory.children.length){const child=this.territory.children[0];child.geometry.dispose();child.material.dispose();this.territory.remove(child);}
    const buckets={};const map=this.game.hexMap;
    // 精确对应六角格的外边界，地貌不被彩色实心棋盘覆盖。
    const dirs=[[1,0],[1,1],[0,1],[-1,0],[0,-1],[1,-1]];
    for(let r=0;r<map.rows;r++)for(let c=0;c<map.cols;c++){
      const cell=map.grid[r][c];if(cell.owner==='neutral')continue;
      if(!buckets[cell.owner])buckets[cell.owner]=[];
      const p=hexWorld(c,r);
      const odd=r%2===1;
      const nbs=odd?[[1,0],[1,1],[0,1],[-1,0],[0,-1],[1,-1]]:[[1,0],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]];
      for(let k=0;k<6;k++){
        const nc=c+nbs[k][0],nr=r+nbs[k][1];if(map.grid[nr]?.[nc]?.owner===cell.owner)continue;
        // 点顶六边形的右边、右下、左下、左边、左上、右上。
        const a=(k*60-30)*Math.PI/180,b=(k*60+30)*Math.PI/180;
        const x1=p.x+Math.cos(a)*11.547,z1=p.z+Math.sin(a)*11.547,x2=p.x+Math.cos(b)*11.547,z2=p.z+Math.sin(b)*11.547;
        const y1=Math.max(1.4,this.landscape.height(x1,z1)+.55),y2=Math.max(1.4,this.landscape.height(x2,z2)+.55);
        buckets[cell.owner].push(x1,y1,z1,x2,y2,z2);
      }
    }
    for(const [faction,points]of Object.entries(buckets)){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));this.territory.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:FACTIONS[faction].borderColor,transparent:true,opacity:.65,depthWrite:false})));}
  }
  updateArmies(dt) {
    const living=new Set(this.game.armies.map(a=>a.id));
    for(const [id,model]of this.armyModels){if(living.has(id))continue;this.scene.remove(model);model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});this.armyModels.delete(id);const key=`army:${id}`;this.labels.get(key)?.el.remove();this.labels.delete(key);}
    for(const army of this.game.armies){
      let model=this.armyModels.get(army.id);
      if(!model){model=this.models.army(army,this.landscape);const p=hexWorld(army.col,army.row);model.position.set(p.x,this.landscape.height(p.x,p.z)+.3,p.z);this.armyModels.set(army.id,model);this.scene.add(model);this.makeLabel(army,'army');this.webgl.shadowMap.needsUpdate=true;}
      const p=hexWorld(army.col,army.row),target=this._armyTarget.set(p.x,this.landscape.height(p.x,p.z)+.3,p.z);
      if(army.state==='engaging' && army.engageTarget && !this.reduced.matches){
        const ep=hexWorld(army.engageTarget.col,army.engageTarget.row);
        const dirX=ep.x-p.x, dirZ=ep.z-p.z, len=Math.max(1,Math.hypot(dirX,dirZ));
        const lunge=Math.max(0,Math.sin(this.clock*14))*2.6;
        target.x+=dirX/len*lunge; target.z+=dirZ/len*lunge;
        const angle=Math.atan2(dirX,dirZ);
        model.rotation.y=T.MathUtils.lerp(model.rotation.y,angle,Math.min(1,dt*10));
      }
      if(model.position.distanceTo(target)>.08){model.position.lerp(target,1-Math.exp(-dt*(army.state==='engaging'?12:4)));this.webgl.shadowMap.needsUpdate=true;}
      const next=army.path?.[0];if(next && army.state!=='engaging'){const q=hexWorld(next.col,next.row);const a=Math.atan2(q.x-p.x,q.z-p.z);model.rotation.y=T.MathUtils.lerp(model.rotation.y,a,Math.min(1,dt*4));}
      model.userData.ring.material.color.set(army.isCutOff?'#e47f62':FACTIONS[army.faction].borderColor);
      model.userData.ring.material.opacity=this.selected===army?.85:.25;
      if(!this.reduced.matches)this.models.animateBanner(model.userData.banner,this.clock);
    }
  }
  updatePaths() {
    const signature=this.game.armies.map(a=>`${a.id}:${a.col}:${a.row}:${a.path?.length}`).join('|');if(signature===this.pathSignature)return;this.pathSignature=signature;
    while(this.paths.children.length){const c=this.paths.children[0];c.geometry.dispose();c.material.dispose();this.paths.remove(c);}
    for(const army of this.game.armies){if(army.faction!==this.game.playerFaction||!army.path?.length)continue;
      const points=[{col:army.col,row:army.row},...army.path].map(q=>{const p=hexWorld(q.col,q.row);return new T.Vector3(p.x,Math.max(1.8,this.landscape.height(p.x,p.z)+.65),p.z);});
      const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineDashedMaterial({color:'#e8d6a0',dashSize:2.5,gapSize:2,transparent:true,opacity:.68}));line.computeLineDistances();this.paths.add(line);
    }
    if(this.showTerritory)this.updateTerritory();
  }
  updateLabels() {
    for(const {el,entity,type}of this.labels.values()){
      const p=hexWorld(entity.col,entity.row),model=type==='army'?this.armyModels.get(entity.id):null;
      const world=model?.position||{x:p.x,y:this.landscape.height(p.x,p.z),z:p.z};
      const screen=this.project(world.x,world.y+(type==='city'?24:type==='army'?10:9),world.z);
      const hidden=!screen.visible||(type==='fief'&&this.distance>480)||(type==='fief'&&this.game.cities.some(c=>Math.hypot(c.col-entity.col,c.row-entity.row)<2));
      el.hidden=hidden;if(hidden)continue;
      el.style.left=`${screen.x}px`;el.style.top=`${screen.y}px`;el.classList.toggle('selected',this.selected===entity);
      let label = '';
      let sig = '';
      if (type === 'city') {
        label = `<b>${entity.name}</b><small>${FACTIONS[entity.faction].name}　${(entity.soldiers/10000).toFixed(1)}万</small>`;
        sig = label;
      } else if (type === 'army') {
        const off = getOfficer(entity.commanderId);
        const morale = Math.max(0, Math.min(100, Math.round(entity.morale ?? 100)));
        const moraleColor = entity.isCutOff ? '#ef4444' : morale > 50 ? '#4ade80' : '#f59e0b';
        const stateMap = { marching: '行军', idle: '待命', engaging: '交战', confused: '混乱', routed: '溃散' };
        const stateText = entity.isCutOff ? '断粮' : (entity.retreating ? '班师' : (stateMap[entity.state] || '待命'));
        const targetObj = this.game.cities.find(c => c.col === entity.targetCol && c.row === entity.targetRow)
          || this.game.fiefs.find(f => f.col === entity.targetCol && f.row === entity.targetRow);
        const hasDest = entity.path?.length > 0 || entity.state === 'marching' || entity.retreating;
        const targetText = hasDest ? `→ ${targetObj ? targetObj.name : `${entity.targetCol},${entity.targetRow}`}` : '';
        const formName = (FORMATIONS[entity.formation?.toUpperCase()] || FORMATIONS.YULIN).name.slice(0, 2);
        sig = `${entity.commanderId}|${Math.round(entity.soldiers)}|${morale}|${stateText}|${targetText}|${formName}`;
        if (el.dataset.sig !== sig) {
          el.dataset.sig = sig;
          label = `${officerAvatar(off, 34)}<span class="army-meta"><span class="army-top"><b>${off?.name || '军势'}</b><span class="army-soldiers">${Math.round(entity.soldiers).toLocaleString()}</span></span><span class="army-morale-track"><span class="army-morale-fill" style="width:${morale}%;background:${moraleColor}"></span></span><span class="army-sub"><span class="${entity.isCutOff ? 'cut' : ''}">${stateText}·${formName}</span><span>士气${morale}</span>${targetText ? `<span>${targetText}</span>` : ''}</span></span>`;
          el.innerHTML = label;
        }
        el.style.setProperty('--faction',FACTIONS[entity.faction]?.borderColor||'#aaa');
        continue;
      } else {
        label = entity.name;
        sig = label;
      }
      if(el.innerHTML!==label)el.innerHTML=label;
      el.style.setProperty('--faction',FACTIONS[entity.faction]?.borderColor||'#aaa');
    }
    for(const r of this.regions){const p=this.project(r.x,this.landscape.height(r.x,r.z)+1,r.z);r.el.hidden=!p.visible;r.el.style.left=`${p.x}px`;r.el.style.top=`${p.y}px`;r.el.style.opacity=this.distance>420?'.65':'.32';}
  }
  updateCityBanners() {
    for(const city of this.game.cities){const model=this.cityModels.get(city.id);if(model.userData.faction!==city.faction){const old=model.userData.banner;model.remove(old);old.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.map)o.material.map.dispose();}});const flag=this.models.banner(FACTIONS[city.faction].color,FACTIONS[city.faction].badge,3.1,6.5);flag.position.set(0,9,19);model.add(flag);model.userData.banner=flag;model.userData.faction=city.faction;}
      if(!this.reduced.matches)this.models.animateBanner(model.userData.banner,this.clock);
    }
  }
  updateCombatFX(dt) {
    const battle=this.game.battleSystem;
    // 1. 3D 交战火花、箭雨与战法光柱特效
    while(battle.clashSparks?.length){
      const sp=battle.clashSparks.shift();
      const p1=hexWorld(sp.col,sp.row), p2=sp.targetCol!=null?hexWorld(sp.targetCol,sp.targetRow):p1;
      const mx=(p1.x+p2.x)/2, mz=(p1.z+p2.z)/2, my=this.landscape.height(mx,mz)+(sp.isSiege?6:3);
      const count=sp.isSiege?8:5;
      for(let k=0;k<count;k++){
        const mesh=new T.Mesh(new T.BoxGeometry(.45,.45,.45),new T.MeshBasicMaterial({color:sp.isSiege?'#ff6b35':'#ffd166',transparent:true,opacity:1}));
        mesh.position.set(mx+(Math.random()-.5)*4,my+Math.random()*2,mz+(Math.random()-.5)*4);
        this.fxGroup.add(mesh);
        this.fxMeshes.push({kind:'spark',mesh,vx:(Math.random()-.5)*16,vy:8+Math.random()*12,vz:(Math.random()-.5)*16,life:.55});
      }
    }
    while(battle.rangedVolleys?.length){
      const rv=battle.rangedVolleys.shift();
      const p1=hexWorld(rv.fromCol,rv.fromRow), p2=hexWorld(rv.toCol,rv.toRow);
      const y1=this.landscape.height(p1.x,p1.z)+4, y2=this.landscape.height(p2.x,p2.z)+2;
      for(let k=0;k<4;k++){
        const arrow=new T.Mesh(new T.CylinderGeometry(.08,.08,2.2,4),new T.MeshBasicMaterial({color:'#f6d58e',transparent:true,opacity:.95}));
        arrow.rotation.x=Math.PI/2;
        this.fxGroup.add(arrow);
        this.fxMeshes.push({kind:'arrow',mesh:arrow,p1:{x:p1.x+(Math.random()-.5)*5,y:y1,z:p1.z+(Math.random()-.5)*5},p2:{x:p2.x+(Math.random()-.5)*5,y:y2,z:p2.z+(Math.random()-.5)*5},t:-k*.08,dur:.48});
      }
    }
    while(battle.tacticEffects?.length){
      const te=battle.tacticEffects.shift();
      const p=hexWorld(te.targetCol,te.targetRow), y=this.landscape.height(p.x,p.z)+1;
      const ring=new T.Mesh(new T.RingGeometry(2,4.2,36),new T.MeshBasicMaterial({color:te.color||'#fbbf24',transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));
      ring.rotation.x=-Math.PI/2; ring.position.set(p.x,y,p.z);
      const pillar=new T.Mesh(new T.CylinderGeometry(2.5,5.5,38,16,1,true),new T.MeshBasicMaterial({color:te.color||'#fbbf24',transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}));
      pillar.position.set(p.x,y+19,p.z);
      this.fxGroup.add(ring,pillar);
      this.fxMeshes.push({kind:'ring',mesh:ring,life:1.1},{kind:'pillar',mesh:pillar,life:1.1});
    }
    for(let i=this.fxMeshes.length-1;i>=0;i--){
      const fx=this.fxMeshes[i];
      if(fx.kind==='spark'){
        fx.life-=dt; fx.vy-=28*dt;
        fx.mesh.position.x+=fx.vx*dt; fx.mesh.position.y+=fx.vy*dt; fx.mesh.position.z+=fx.vz*dt;
        fx.mesh.material.opacity=Math.max(0,fx.life/.55);
        if(fx.life<=0){this.fxGroup.remove(fx.mesh);fx.mesh.geometry.dispose();fx.mesh.material.dispose();this.fxMeshes.splice(i,1);}
      }else if(fx.kind==='arrow'){
        fx.t+=dt; const u=fx.t/fx.dur;
        if(u<0){fx.mesh.visible=false;continue;}
        fx.mesh.visible=true;
        if(u>=1){this.fxGroup.remove(fx.mesh);fx.mesh.geometry.dispose();fx.mesh.material.dispose();this.fxMeshes.splice(i,1);continue;}
        fx.mesh.position.set(T.MathUtils.lerp(fx.p1.x,fx.p2.x,u),T.MathUtils.lerp(fx.p1.y,fx.p2.y,u)+Math.sin(u*Math.PI)*16,T.MathUtils.lerp(fx.p1.z,fx.p2.z,u));
        fx.mesh.lookAt(fx.p2.x,fx.p2.y,fx.p2.z); fx.mesh.rotateX(Math.PI/2);
      }else if(fx.kind==='ring'){
        fx.life-=dt*.8; const s=1+(1.1-fx.life)*6;
        fx.mesh.scale.setScalar(s); fx.mesh.material.opacity=Math.max(0,fx.life);
        if(fx.life<=0){this.fxGroup.remove(fx.mesh);fx.mesh.geometry.dispose();fx.mesh.material.dispose();this.fxMeshes.splice(i,1);}
      }else if(fx.kind==='pillar'){
        fx.life-=dt*.8; fx.mesh.scale.set(1+(1.1-fx.life)*.8,1,1+(1.1-fx.life)*.8);
        fx.mesh.material.opacity=Math.max(0,fx.life*.45);
        if(fx.life<=0){this.fxGroup.remove(fx.mesh);fx.mesh.geometry.dispose();fx.mesh.material.dispose();this.fxMeshes.splice(i,1);}
      }
    }
    for(let i=battle.floatingTexts.length-1;i>=0;i--){
      const f=battle.floatingTexts[i];f.life-=dt*.65;
      let el=this.effects.get(f);
      if(f.life<=0){el?.remove();this.effects.delete(f);battle.floatingTexts.splice(i,1);continue;}
      if(!el){el=document.createElement('span');el.className='battle-float';el.textContent=f.text.replace(/[\p{Extended_Pictographic}️]/gu,'');el.style.color=f.color;this.labelLayer.appendChild(el);this.effects.set(f,el);}
      const p=hexWorld(f.col,f.row),screen=this.project(p.x,this.landscape.height(p.x,p.z)+12+(1-f.life)*15,p.z);
      el.hidden=!screen.visible;el.style.left=`${screen.x}px`;el.style.top=`${screen.y}px`;el.style.opacity=String(Math.min(1,f.life*2));
    }
    const cutin=battle.tacticCutin;
    if(cutin){
      if(!this.tacticBanner){this.tacticBanner=document.createElement('div');this.tacticBanner.id='tactic-banner';document.body.appendChild(this.tacticBanner);}
      cutin.life-=dt*.32;
      if(this.lastCutin!==cutin){
        this.lastCutin=cutin;
        this.tacticBanner.innerHTML=`<div class="tactic-portrait">${officerPortrait(cutin.officer)}</div><div class="tactic-copy"><div class="tactic-kicker">${FACTIONS[cutin.officer.faction]?.name||''} · 战法发动</div><strong>${cutin.officer.name} · ${cutin.tactic.name}</strong><p>“${cutin.tactic.quote}”</p></div>`;
      }
      const model=cutin.army?this.armyModels.get(cutin.army.id):null;
      const p=hexWorld(cutin.army?.col??cutin.col,cutin.army?.row??cutin.row);
      const world=model?.position||{x:p.x,y:this.landscape.height(p.x,p.z),z:p.z};
      const screen=this.project(world.x,world.y+15,world.z);
      this.tacticBanner.hidden=!screen.visible;
      if(screen.visible){
        const clampedX=clamp(screen.x,190,this.width-190);
        const clampedY=clamp(screen.y,135,this.height-40);
        this.tacticBanner.style.left=`${clampedX}px`;
        this.tacticBanner.style.top=`${clampedY}px`;
      }
      this.tacticBanner.style.opacity=String(Math.min(1,cutin.life*3.5));
      if(cutin.life<=0){battle.tacticCutin=null;this.tacticBanner.hidden=true;}
    }
  }
  render(dt=.016) {
    if(this.contextLost)return;this.clock+=dt;this.frame++;
    this.updateCamera(dt);this.updateArmies(dt);this.updatePaths();this.updateCombatFX(dt);
    if(this.frame%2===0)this.updateLabels();
    if(this.frame%3===0)this.updateCityBanners();
    this.landscape.time.value=this.reduced.matches?0:this.clock;
    if(this.selected){const p=hexWorld(this.selected.col,this.selected.row);this.selection.position.set(p.x,this.landscape.height(p.x,p.z)+.5,p.z);}
    if(this.frame%45===0)this.webgl.shadowMap.needsUpdate=true;
    this.webgl.render(this.scene,this.camera);
  }
  dispose() { this.scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}}});this.webgl.dispose();this.labelLayer.replaceChildren(); }
}
