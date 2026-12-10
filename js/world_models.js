/** 城墙、汉式楼阁与军阵模型；静态同材质几何合批，避免每块砖单独绘制。 */
import T from './vendor/three.js';
import { random, hexWorld } from './landscape.js';
import { FACTIONS } from './config.js';

function surfaceTexture(kind) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), rng = random(kind === 'stone' ? 11 : 23);
  ctx.fillStyle = kind === 'stone' ? '#8d8b7c' : '#414b48'; ctx.fillRect(0, 0, 256, 256);
  if (kind === 'stone') {
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) {
      const x = c * 34 + (r % 2) * 17, y = r * 17;
      const v = 103 + Math.floor(rng() * 39); ctx.fillStyle = `rgb(${v+4},${v+3},${v-7})`; ctx.fillRect(x + 1, y + 1, 32, 15);
      ctx.strokeStyle = 'rgba(235,225,197,.1)'; ctx.strokeRect(x + 1, y + 1, 32, 15);
    }
  } else {
    for (let x = 0; x < 256; x += 10) {
      ctx.fillStyle = '#68706a'; ctx.fillRect(x, 0, 2, 256);
      ctx.fillStyle = '#303c39'; ctx.fillRect(x + 7, 0, 2, 256);
    }
    for (let y = 0; y < 256; y += 16) { ctx.fillStyle = 'rgba(10,20,20,.26)'; ctx.fillRect(0, y, 256, 2); }
  }
  const pixels = ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < pixels.data.length; i += 4) { const n = (rng() - .5) * 18; for (let j = 0; j < 3; j++) pixels.data[i+j] += n; }
  ctx.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(canvas); texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}
export class ModelFactory {
  constructor() {
    const stone = surfaceTexture('stone'), roof = surfaceTexture('roof');
    this.mats = {
      stone: new T.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: .16, roughness: .96, color: '#b5b2a0' }),
      roof: new T.MeshStandardMaterial({ map: roof, bumpMap: roof, bumpScale: .11, roughness: .72, color: '#b0b7ac', side: T.DoubleSide }),
      wood: new T.MeshStandardMaterial({ color: '#433329', roughness: .9 }),
      plaster: new T.MeshStandardMaterial({ color: '#bdad87', roughness: 1 }),
      dark: new T.MeshStandardMaterial({ color: '#20231e', roughness: .9 }),
      ground: new T.MeshStandardMaterial({ color: '#8b8265', roughness: 1 }),
      road: new T.MeshStandardMaterial({ color: '#877e69',roughness:1,side:T.DoubleSide }),
      armor: new T.MeshStandardMaterial({ color: '#4b5350', roughness: .66, metalness: .42 }),
      skin: new T.MeshStandardMaterial({ color: '#a98d6e', roughness: .86 }),
      spear: new T.MeshStandardMaterial({ color: '#afa795', metalness: .55, roughness: .45 }),
    };
    this.boxGeo = new T.BoxGeometry(1, 1, 1);
  }
  makeBatch() { return new Batch(this.mats); }
  roof(batch, x, y, z, width, depth, height) {
    // 双坡硬山顶：一条贯通屋脊，左右坡面挑檐上翘，避免四坡金字塔造型。
    const positions=[],uvs=[],indices=[],gables=[],gableIndices=[],N=12;
    for(const side of [-1,1]){
      const base=positions.length/3;
      for(let i=0;i<=N;i++){
        const t=i/N,zz=z-depth/2+t*depth,flare=Math.pow(Math.abs(t-.5)*2,5)*height*.14;
        positions.push(x,y+height,z-depth/2+t*depth,x+side*width/2,y+flare,z-depth/2+t*depth);
        uvs.push(t*depth/7,0,t*depth/7,width/7);
        if(i<N){const k=base+i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();batch.add('roof',g);
    for(const end of [-1,1]){
      const ez=z+end*depth/2,base=gables.length/3;
      gables.push(x-width/2,y,ez,x+width/2,y,ez,x,y+height,ez);
      gableIndices.push(...(end<0?[base,base+2,base+1]:[base,base+1,base+2]));
    }
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gables,3));gg.setIndex(gableIndices);gg.computeVertexNormals();batch.add('plaster',gg);
    batch.box('wood',x,y+height+.08,z,.22,.2,depth+.6);
  }
  house(batch, x, z, width, depth, height, y = 0, grand = false) {
    batch.box('plaster', x, y+height*.5, z, width, height, depth);
    batch.box('wood', x, y+.15, z, width+1, .3, depth+1);
    batch.box('dark', x, y+height*.42, z+depth*.501, width*.2, height*.75, .12);
    for (const s of [-1,1]) {
      batch.box('wood', x+s*width*.46, y+height*.5, z+depth*.51, .3, height, .4);
      if (grand) batch.box('wood', x+s*width*.23, y+height*.55, z+depth*.52, .25, height, .3);
    }
    this.roof(batch,x,y+height,z,width+2,depth+2,height*.52);
  }
  tower(batch, x, z, h = 6, size = 5) {
    batch.box('stone',x,h*.45,z,size,h*.9,size);
    batch.box('wood',x,h+1,z,size*.85,2.2,size*.85);
    this.roof(batch,x,h+2.1,z,size+2,size+2,2.2);
  }
  road(batch,landscape,cx,cz,scale,points,width=2.2){
    const vertices=[],indices=[];
    for(let i=0;i<points.length-1;i++){
      const [ax,az]=points[i],[bx,bz]=points[i+1],dx=bx-ax,dz=bz-az,len=Math.max(.01,Math.hypot(dx,dz)),nx=-dz/len*width/2,nz=dx/len*width/2;
      for(const [x,z]of [[ax+nx,az+nz],[ax-nx,az-nz],[bx+nx,bz+nz],[bx-nx,bz-nz]]){
        const wx=cx+x*scale,wz=cz+z*scale,wy=(landscape.height(wx,wz)-landscape.height(cx,cz))/scale+.28;
        vertices.push(x,wy,z);
      }
      const k=i*4;indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();batch.add('road',g);
  }
  city(city, landscape) {
    const group = new T.Group(), batch = this.makeBatch(), rng=random(city.col*31+city.row), size=city.id==='jiangling'?1.16:1;
    const {x,z}=hexWorld(city.col,city.row); group.position.set(x,landscape.height(x,z)+.2,z); group.scale.setScalar(size);
    batch.box('ground',0,.05,0,43,.3,38);
    // 南门开洞，四面城墙与连续垛口。
    batch.box('stone',-13,2.7,19,17,5.4,2.1);batch.box('stone',13,2.7,19,17,5.4,2.1);batch.box('stone',0,5,19,9,1.2,2.1);
    batch.box('stone',0,2.7,-19,44,5.4,2.1);batch.box('stone',-22,2.7,0,2.1,5.4,38);batch.box('stone',22,2.7,0,2.1,5.4,38);
    for(let i=-21;i<=21;i+=2.6){batch.box('stone',i,5.8,-19,1.5,1.3,2.1);if(Math.abs(i)>5)batch.box('stone',i,5.8,19,1.5,1.3,2.1);}
    for(let i=-18;i<=18;i+=2.6)for(const s of [-1,1])batch.box('stone',s*22,5.8,i,2.1,1.3,1.5);
    for(const sx of [-1,1])for(const sz of [-1,1])this.tower(batch,sx*22,sz*19,6.6,5.3);
    this.tower(batch,0,19,7.2,9);
    batch.box('stone',0,.5,-3,14,1,13);
    this.house(batch,0,-3,12,10,5,1,true);this.house(batch,0,-3,8,6,3,7,true);
    // 主街由城门通向府衙，分出短巷接入村舍；路面连续贴合地势。
    this.road(batch,landscape,x,z,size,[[0,18],[0,26],[0,29],[-12,32],[-20,32],[0,29],[12,32],[20,32]],2.3);
    for(let i=0;i<29;i++){
      const px=(rng()-.5)*33,pz=(rng()-.5)*28;
      if(Math.abs(px)<8&&pz<5&&pz>-12)continue;
      this.house(batch,px,pz,2.6+rng()*2.5,2.8+rng()*2,1.6+rng()*1.5);
    }
    // 城外村舍与城门前的石板道。
    for(let i=0;i<12;i++){
      const px=(rng()-.5)*52,pz=25+rng()*10;
      const baseY=(landscape.height(x+px*size,z+pz*size)-group.position.y)/size;
      if(Math.abs(px)>6 && baseY>-4) this.house(batch,px,pz,3+rng()*2,3,2,baseY);
    }
    // 城外道路随地表生成，避免整块石板跨过河岸悬空。
    group.add(batch.finish());
    const banner=this.banner(FACTIONS[city.faction].color,FACTIONS[city.faction].badge,3.1,6.5);
    banner.position.set(0,9,19);group.add(banner);group.userData.banner=banner;group.userData.faction=city.faction;
    return group;
  }
  fief(fief, landscape) {
    const group=new T.Group(),batch=this.makeBatch(),{x,z}=hexWorld(fief.col,fief.row);
    group.position.set(x,landscape.height(x,z),z);
    if(fief.isPass){batch.box('stone',0,3,0,15,6,3);this.tower(batch,-7,0,7,4);this.tower(batch,7,0,7,4);this.house(batch,0,0,6,4,2.5,6,true);}
    else{this.house(batch,0,0,4.8,4,2.5);this.house(batch,5,2,3,2.4,1.8);batch.box('ground',0,.2,0,12,.4,10);}
    group.add(batch.finish());const flag=this.banner(FACTIONS[fief.faction].color,'',1.2,3.6);flag.position.set(3,0,0);group.add(flag);return group;
  }
  banner(color, character, width=2.5, height=6) {
    const group=new T.Group(),pole=new T.Mesh(new T.CylinderGeometry(.09,.13,height,6),this.mats.wood);pole.position.y=height/2;group.add(pole);
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=192;const c=canvas.getContext('2d');
    c.fillStyle=color;c.fillRect(0,0,128,192);c.strokeStyle='#c9b582';c.lineWidth=5;c.strokeRect(7,7,114,178);
    if(character){c.fillStyle='#ebe2c8';c.font='bold 82px KaiTi,serif';c.textAlign='center';c.fillText(character,64,120);}
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const geo=new T.PlaneGeometry(width,width*1.55,7,9),mat=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.9});
    const flag=new T.Mesh(geo,mat);flag.position.set(width*.48,height-width*.72,0);flag.castShadow=true;flag.userData.original=Float32Array.from(geo.attributes.position.array);group.add(flag);group.userData.cloth=flag;return group;
  }
  army(army, landscape) {
    const group=new T.Group(),rng=random(army.commanderId.length*93),batch=this.makeBatch();
    const cloth=new T.MeshStandardMaterial({color:FACTIONS[army.faction].color,roughness:1});batch.mats={...this.mats,cloth};
    const spearTip=new T.ConeGeometry(.13,.8,5),helmet=new T.SphereGeometry(.37,7,6,0,Math.PI*2,0,Math.PI*.6);
    const n=army.formation==='heyi'?9:7,rows=army.formation==='chongche'?4:6;
    for(let r=0;r<rows;r++)for(let col=0;col<n;col++){
      const wedge=army.formation==='fengshi'?Math.abs(col-(n-1)/2)*1.2:0;
      const x=(col-(n-1)/2)*1.35+(rng()-.5)*.15,z=(r-(rows-1)/2)*1.5+wedge;
      // 人体比例的甲士：头盔、皮肤、躯干、分立双腿、长矛及盾牌。
      batch.add('armor',new T.CylinderGeometry(.33,.44,.85,6),x,1.27,z);
      batch.add('skin',new T.SphereGeometry(.28,6,5),x,1.93,z);
      batch.add('armor',helmet.clone(),x,2.1,z);
      batch.box('cloth',x,.76,z,.73,.45,.55);
      for(const s of [-1,1]){batch.add('dark',new T.CylinderGeometry(.12,.10,.62,5),x+s*.18,.35,z);batch.add('armor',new T.CylinderGeometry(.12,.1,.7,5),x+s*.43,1.28,z);}
      batch.add('wood',new T.CylinderGeometry(.035,.035,3.7,4),x+.56,2.2,z);
      batch.add('spear',spearTip.clone(),x+.56,4.4,z);
      if(col%2===0)batch.box('armor',x-.52,1.17,z-.15,.15,.83,.57);
    }
    if(army.formation==='chongche'){
      batch.box('wood',0,1.3,-2,2.2,2,5);this.roof(batch,0,2.5,-2,3.5,6,1.3);
      for(const x of [-1.4,1.4])for(const z of [-3.8,0]){const g=new T.CylinderGeometry(.7,.7,.25,10);g.rotateZ(Math.PI/2);batch.add('wood',g,x,.7,z);}
    }
    group.add(batch.finish());
    const flag=this.banner(FACTIONS[army.faction].color,FACTIONS[army.faction].badge,2,6);flag.position.set(-1,0,0);group.add(flag);group.userData.banner=flag;
    const ring=new T.Mesh(new T.RingGeometry(7.5,7.7,64),new T.MeshBasicMaterial({color:FACTIONS[army.faction].borderColor,transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.25;group.add(ring);group.userData.ring=ring;
    return group;
  }
  animateBanner(group,time) {
    const cloth=group.userData.cloth;if(!cloth)return;const p=cloth.geometry.attributes.position,src=cloth.userData.original;
    for(let i=0;i<p.count;i++){const x=src[i*3],y=src[i*3+1],u=x+cloth.geometry.parameters.width/2;p.setZ(i,Math.sin(time*2.6+x*2.7+y*.8)*u*.12);}
    p.needsUpdate=true;cloth.geometry.computeVertexNormals();
  }
}
class Batch {
  constructor(mats){this.mats=mats;this.parts=new Map();}
  box(mat,x,y,z,w,h,d){this.add(mat,new T.BoxGeometry(w,h,d),x,y,z);}
  add(mat,geo,x=0,y=0,z=0){geo.translate(x,y,z);if(!this.parts.has(mat))this.parts.set(mat,[]);this.parts.get(mat).push(geo);}
  finish(){
    const group=new T.Group();
    for(const [key,list] of this.parts){
      const pos=[],norm=[],uv=[],idx=[];let offset=0;
      for(const g of list){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;pos.push(...p.array);norm.push(...n.array);if(u)uv.push(...u.array);else uv.push(...new Float32Array(p.count*2));if(g.index)for(const i of g.index.array)idx.push(i+offset);else for(let i=0;i<p.count;i++)idx.push(i+offset);offset+=p.count;g.dispose();}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
      const mesh=new T.Mesh(geo,this.mats[key]);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    }
    return group;
  }
}
