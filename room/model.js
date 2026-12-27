import * as T from './vendor/three.module.min.js';
import { buildArchitecture } from './architecture.js';
import { buildDesk } from './desk.js';

const v = (x, y, z) => new T.Vector3(x, y, z);
const clay = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .77, ...options });
const plane = new T.PlaneGeometry(1, 1);
const cube = new T.BoxGeometry(1, 1, 1);
const ball = new T.SphereGeometry(1, 20, 16);

function add(parent, geometry, material, x, y, z, w = 1, h = 1, d = 1) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  obj.scale.set(w, h, d);
  obj.receiveShadow = material.isMeshStandardMaterial;
  parent.add(obj);
  return obj;
}
function group(parent, x, y, z) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function bevel(parent, material, x, y, z, width, height, depth, radius) {
  const a = width / 2 - radius, b = height / 2 - radius;
  const outline = new T.Shape();
  outline.moveTo(-a,-b);
  outline.lineTo(a,-b);
  outline.lineTo(a,b);
  outline.lineTo(-a,b);
  outline.closePath();
  const solid = new T.ExtrudeGeometry(outline, {
    depth: depth - 2 * radius, bevelSize: radius, bevelThickness: radius,
    bevelSegments: 4, bevelEnabled: true
  });
  const obj = add(parent, solid, material, x, y, z - depth/2 + radius);
  obj.castShadow = true;
  return obj;
}
function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function buildWall(scene, kit) {
  const wall = group(scene, -4, 3.49, .046);
  const spot = group(scene, -4, 5.17, .36);
  const bronze = clay('#aa774a',{metalness:.22,roughness:.45});
  const tape = clay('#e8caa4');
  const cream = clay('#f7dfc2');
  const walnut = clay('#783d36');
  bevel(wall, walnut, 0, -1.458, .012, 3.44, .1, .29, .027);
  const name = paint(640,120,(ctx,w,h)=>{
    ctx.fillStyle = '#f1dab9';
    ctx.beginPath();
    for(let x=0; x<=w; x+=16) ctx.lineTo(x,3 + Math.sin(x*3.72)*3);
    for(let x=w; x>=0; x-=16) ctx.lineTo(x,h-3 + Math.sin(x*4.21)*3);
    ctx.fill();
    ctx.fillStyle = '#352740';
    ctx.font = 'italic 88px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Skyblue', w/2, 87);
  });
  add(wall,plane,clay('white',{map:name,alphaTest:.5}),0,1.215,.018,1.56,.27).rotation.z = -.035;
  // The first click can land in the space between two prints.
  add(wall,plane,new T.MeshBasicMaterial({visible:false}),0,-.11,-.01,3.31,2.94);
  const photos = [];
  const palette = ['#cad4e7','#374065','#ffdeb4','#ebd5f8','#ffeff1','#445864','#fce5d0'];
  const angles = [-6,7,-3,6,-8,5,-7,4,-6,7,-4,6,-5,3,-6];
  const offsets = [-.06,.046,0,.054,-.071,.04,-.053,.08,-.036,.089,.025,.076,-.022,.047,.04];
  const frames = [...document.querySelectorAll('[data-slide] img')];
  frames.forEach((img,i)=>{
    const row = Math.floor(i/5), col = i%5;
    const photo = group(wall, (col-2)*.643 + Math.sin(i*12.8)*.022, [.68,-.19,-.909][row]+offsets[i],.01);
    photo.userData.slide = i;
    photo.rotation.z = T.MathUtils.degToRad(angles[i]);
    const size = [.49,.496,.517,.525,.493,.51,.48,.559,.48,.535,.51,.527,.458,.52,.471][i];
    add(photo,cube,cream,0,0,0,size+.026,size+.026,.017).castShadow = true;
    const paper = clay(palette[i%palette.length]);
    add(photo,plane,paper,0,0,.009,size,size);
    const map = kit.texture(img.src.split('/').pop());
    const ink = clay('#e6dcef',{map,emissiveMap:map,alphaTest:.5});
    const art = add(photo,plane,ink,0,0,.012,size,size);
    photos.push({art,paper,photo,size});
    const edge = col%2 ? -1 : 1;
    for (const sign of (i%4 === 3 ? [-1,1] : [edge])) {
      add(photo,plane,tape,sign*size*.27,size*.5+.01,.016,.137,.05).rotation.z = -sign*.24;
    }
  });
  bevel(spot,bronze,0,.141,-.23,.272,.172,.198,.018);
  add(spot,cube,bronze,0,.145,-.026,.07,.052,.29);
  add(spot,new T.CylinderGeometry(.063,.141,.235,24),bronze,0,.032,.083);
  const bulb = new T.MeshBasicMaterial();
  add(spot,ball,bulb,0,-.081,.083,.121,.025,.121);
  const light = new T.SpotLight(0xffc666,0,3.8,Math.PI*.175,.64,1.6);
  light.position.set(-4,5.087,.488);
  light.target.position.set(-4,4.29,.016);
  scene.add(light,light.target);
  let lit;
  function illuminate(on) {
    lit = on;
    bulb.color.set(on ? '#fff5a9' : '#a97f57');
    light.intensity = on ? 4.1 : 0;
    return lit;
  }
  return {
    wall,spot,illuminate,
    toggle: () => illuminate(!lit),
    fit() {
      for(const {art,size} of photos) {
        const image = art.material.map.image;
        if (!image) continue;
        const ratio = image.width/image.height;
        art.scale.set(size*Math.min(ratio,1),size*Math.min(1/ratio,1),1);
      }
    },
    highlight(index) {
      photos.forEach(({photo,art,paper},i)=>{
        const active = i === index;
        photo.scale.setScalar(active ? 1.09 : 1);
        photo.position.z = active ? .066 : .01;
        art.material.emissive.set(active ? '#a4a0a0' : '#000000');
        paper.emissive.set(active ? '#494036' : '#000000');
      });
    }
  };
}

function buildBureau(scene) {
  const wood = clay('#503322'), dark = clay('#40232a'), warm = clay('#805737');
  const gold = clay('#e3b275',{metalness:.15,roughness:.44});
  const trim = clay('#af8056');
  const chest = group(scene,4.24,0,.72);
  for (const x of [-1.23,1.23]) for (const z of [-.44,.44]) {
    add(chest,new T.CylinderGeometry(.134,.092,.24,16),dark,x,.131,z);
  }
  bevel(chest,wood,0,.829,0,2.83,1.364,1.18,.08);
  bevel(chest,clay('#844744'),0,1.526,0,3.04,.18,1.34,.064);
  for(let i=0;i<3;i++) {
    const y=.432+i*.397;
    bevel(chest,warm,0,y,.603,2.596,.348,.171,.071);
    for(const x of [-.768,.768]) add(chest,ball,gold,x,y,.718,.067,.067,.073);
  }
  chest.scale.set(.925,.98,.971);
  const mirror = group(scene,4.24,3.906,.15);
  mirror.scale.set(.917,.937,1);
  add(mirror,new T.CircleGeometry(1,56),clay('#515f85',{metalness:.18,roughness:.35}),0,0,0,.793,.97);
  for(const [r,tube,mat] of [[.866,.111,dark],[.836,.072,trim],[.757,.022,wood]]) {
    add(mirror,new T.TorusGeometry(r,tube,12,60),mat,0,0,mat===dark?0:.081,1,1.171);
  }
  for(const side of [-1,1]) {
    const pts = Array.from({length:26},(_,i)=>{
      const angle = i*.266;
      const r = .21-i*.007;
      return v(side*(.425+r*Math.cos(angle)),1.108+r*Math.sin(angle),.012);
    });
    add(mirror,new T.TubeGeometry(new T.CatmullRomCurve3(pts),38,.046,9),trim,0,0,0);
  }
  const props = group(chest,0,1.615,.105);
  const slate = group(props,-.672,0,.054);
  slate.rotation.y = -.082;
  const ink = clay('#17152a');
  bevel(slate,ink,0,.351,0,1.07,.687,.144,.024);
  const board = paint(620,340,(ctx,w,h)=>{
    ctx.fillStyle='#171425';ctx.fillRect(0,0,w,h);
    ctx.lineWidth=3;ctx.strokeStyle=ctx.fillStyle='#ffe6cc';
    ctx.font='34px Georgia';
    for (const y of [133,229]) ctx.fillRect(10,y,600,3);
    ctx.fillText('PROJECT',16,91);ctx.fillText('SCENE    01      TAKE    2',16,200);ctx.fillText('DIR.',16,304);
    ctx.font='italic 62px Georgia';ctx.fillText('Cloudsdale',219,96);
    ctx.font='italic 54px Georgia';ctx.fillText('Skyblue',180,306);
  });
  add(slate,plane,clay('#ffffff',{map:board}),0,.332,.075,1.031,.596);
  const stripes = paint(640,60,(ctx,w,h)=>{
    ctx.fillStyle='#100c19';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#f2e4cd';ctx.transform(1,0,.67,1,0,0);
    for(let i=0;i<6;i++)ctx.fillRect(5+i*105,0,51,h);
  });
  const stripe = clay('#ffffff',{map:stripes});
  for(const angle of [0,.304]){
    const bar=group(slate,-.535,.7,0);
    bar.rotation.z=angle;
    add(bar,cube,ink,.535,0,0,1.08,.099,.15);
    add(bar,plane,stripe,.535,0,.077,1.065,.094);
  }
  add(slate,cube,wood,-.469,.687,.089,.133,.168,.045);
  for(const y of [.647,.728])add(slate,ball,gold,-.469,y,.117,.019,.019,.015);
  const cover = group(props,.803,.393,.065);
  cover.rotation.x=-.116;
  bevel(cover,clay('#542548'),0,0,0,1.02,.777,.186,.033);
  for (const s of [-1,1]){
    add(cover,cube,trim,0,s*.29,.095,.829,.021,.01);
    add(cover,cube,trim,s*.404,0,.095,.023,.591,.01);
    for(const t of [-1,1])add(cover,cube,gold,s*.407,t*.29,.109,.059,.059,.012).rotation.z=Math.PI/4;
  }
  for(const [size,z,mat] of [[.177,.099,trim],[.114,.108,clay('#9766ac')]]) {
    add(cover,cube,mat,0,0,z,size,size,.012).rotation.z=Math.PI/4;
  }
  const bottle = clay('#779a40',{roughness:.39});
  add(props,ball,bottle,.073,.157,.373,.179,.17,.172);
  add(props,new T.CylinderGeometry(.061,.078,.1,18),bottle,.073,.327,.37);
  add(props,new T.CylinderGeometry(.083,.083,.039,18),bottle,.073,.378,.37);
  return props;
}

function sunlight(scene) {
  const light = group(scene,0,0,0);
  const shaft = paint(256,512,(ctx,w,h)=>{
    const g = ctx.createLinearGradient(0,0,w,0);
    for(const [pos,opacity] of [[0,0],[.16,.19],[.4,.53],[.5,.62],[.8,.24],[1,0]])g.addColorStop(pos,'rgba(255,176,103,'+opacity+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='destination-in';
    const falloff = ctx.createLinearGradient(0,0,0,h);
    for(const [pos,alpha] of [[0,0],[.12,.85],[.38,.95],[.75,.65],[1,0]])falloff.addColorStop(pos,'rgba(255,255,255,'+alpha+')');
    ctx.fillStyle=falloff;ctx.fillRect(0,0,w,h);
  });
  const sun = (map,opacity) => new T.MeshBasicMaterial({
    map, transparent:true, opacity, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide
  });
  for(const [x,width,alpha] of [[-.69,1.42,.32],[-1.28,.19,.265],[.69,1.48,.235],[.45,.305,.205]]) {
    const beam = add(light,plane.clone(),sun(shaft,alpha),x-1.18,2.53,3.38);
    const p=beam.geometry.attributes.position;
    for(let i=0;i<4;i++){
      const top=i<2;
      p.setXYZ(i,(top?1.18:-1.18)+p.getX(i)*width*(top?1:1.7),top?2.95:-2.95,top?-2.87:2.87);
    }
  }
  const sunlight = paint(512,512,(ctx,w,h)=>{
    ctx.filter='blur(4px)';
    ctx.fillStyle='#ffc585';
    for(let col=0;col<4;col++)for(let row=0;row<3;row++)ctx.fillRect(26+col*115,38+row*143,103,131);
  });
  const patch=add(light,plane.clone(),sun(sunlight,.234),-1.236,.008,3.43,3.06,3.1);
  patch.rotation.x=-Math.PI/2;
  patch.geometry.applyMatrix4(new T.Matrix4().makeShear(0,0,.56,0,0,0));
  const dust = new T.BufferGeometry();
  const rng = T.MathUtils.seededRandom;
  const positions = [];
  for(let i=0;i<112;i++){
    const y=rng()*4.96;
    positions.push(-3.08+y*.495+rng()*2.23,y+.14,5.129-y*.83+2*(rng()-.5));
  }
  dust.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const motes = new T.Points(dust,new T.PointsMaterial({size:.024,color:0xffeca7,transparent:true,opacity:.72,depthWrite:false}));
  light.add(motes);
  return {light,motes};
}

export function buildRoom(scene, {assetURL}) {
  const manager = new T.LoadingManager();
  const ready = new Promise(resolve=>{ manager.onLoad=resolve; });
  const loader = new T.TextureLoader(manager);
  const maps = new Map();
  const kit = {assetURL,texture(name) {
    if(!maps.has(name)){
      const map=loader.load(assetURL(name));
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=4;
      maps.set(name,map);
    }
    return maps.get(name);
  }};
  const architecture = buildArchitecture(scene,kit);
  const desk = buildDesk(scene,kit);
  const gallery = buildWall(scene,kit);
  const bureau = buildBureau(scene);
  const {light,motes} = sunlight(scene);
  const ambient = new T.HemisphereLight('#c1cef9','#918b9f',1.45);
  const key = new T.DirectionalLight('#ffebda',1);
  key.position.set(3,6,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-8,right:8,top:7,bottom:-7,near:.1,far:20});
  key.shadow.normalBias=.016;
  key.shadow.bias=-.00045;
  const glow = new T.PointLight(0xffddbb,0,2.75,1.48);
  scene.add(ambient,key,glow);
  const targets = {...desk.targets,album:v(-4,3.49,.15),spot:v(-4,5.17,.44),works:v(3.64,2.04,1.02)};
  const pickables = {...desk.pickables,album:gallery.wall,spot:gallery.spot,works:bureau};
  const switches = {};
  let currentNight;
  function setNight(night) {
    if(night===currentNight)return;
    currentNight=night;
    switches.lamp=switches.spot=night;
    architecture.setNight(night);
    desk.setNight(night);
    gallery.illuminate(night);
    ambient.color.set(night?'#9dacf4':'#c1cef9');
    ambient.groundColor.set(night?'#7b70ac':'#918b9f');
    ambient.intensity=night ? .53 : 1.45;
    key.color.set(night?'#a4a1e2':'#ffebda');
    key.intensity=night ? .23 : .91;
    light.visible=!night;
    scene.background=new T.Color(night?'#060510':'#151323');
  }
  setNight(false);
  return {
    targets,pickables,setNight,ready:ready.then(()=>{gallery.fit();desk.update(0);}),
    toggleLight(name){return switches[name]=name==='spot'?gallery.toggle():desk.toggleLamp();},
    lightStatus(name){return switches[name];},
    highlightSlide:gallery.highlight,
    highlightObject(name){
      glow.intensity=name ? .65 : 0;
      if(name) glow.position.copy(targets[name]).add(v(0,.14,.91));
    },
    update(time){
      desk.update(time);
      motes.position.y=.123*Math.sin(time*.475);
      motes.position.x=.091*Math.sin(time*.32);
    }
  };
}
