import * as THREE from './vendor/three.module.min.js';

const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = 2 * Math.PI;

function place(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function material(color, roughness = .69, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(parent, shape, finish, x, y, z) {
  return place(parent, new THREE.Mesh(shape, finish), x, y, z);
}

function roundBlock(parent, finish, x, y, z, width, height, depth, radius, bevel = .012) {
  const w = width / 2 - bevel, h = height / 2 - bevel;
  const r = Math.min(w, h, radius);
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, curveSegments: 5, bevelSegments: 3,
    bevelSize: bevel, bevelThickness: bevel, bevelEnabled: bevel > 0
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return mesh(parent, geometry, finish, x, y, z);
}

function plate(parent, finish, x, y, z, width, depth, height, radius, bevel) {
  const block = roundBlock(parent, finish, x, y, z, width, depth, height, radius, bevel);
  block.rotation.x = -Math.PI / 2;
  return block;
}

function turned(parent, finish, x, y, z, path, segments = 36) {
  return mesh(parent, new THREE.LatheGeometry(path.map(([r, h]) =>
    new THREE.Vector2(r, h)), segments), finish, x, y, z);
}

function curvedRod(parent, finish, points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => vec(...p)));
  return mesh(parent, new THREE.TubeGeometry(curve, 23, radius, 9, false), finish, 0, 0, 0);
}

function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function footGeometry() {
  // A cabriole leg sweeps inward below the apron and flares back out at the floor.
  const profile = [[.056,0,.18],[.092,.026,.18],[.099,.073,.177],[.083,.15,.166],
    [.075,.36,.119],[.078,.67,.042],[.092,.86,.013],[.133,1.14,.004],
    [.168,1.34,.021],[.197,1.406,.026],[.199,1.437,.024],[.169,1.467,.023],
    [.169,1.575,.023],[0,1.575,.023]];
  const geometry = new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)), 20);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const row = profile[i % profile.length];
    pos.setX(i, pos.getX(i) + row[2]);
    pos.setZ(i, pos.getZ(i) + row[2] * .72);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function clockFace(group, kit) {
  const back = material('#382b3a', .35);
  const rim = material('#805b3c', .45, .25);
  plate(group, back, 0, .041, .008, 1.26, .33, .078, .052);
  plate(group, rim, 0, .057, .006, 1.24, .32, .018, .055, .005);
  const bezel = place(group, new THREE.Group(), 0, .568, 0);
  bezel.rotation.x = -.092;
  roundBlock(bezel, rim, 0, 0, -.026, 1.76, 1.116, .086, .064);
  roundBlock(bezel, back, 0, 0, .011, 1.746, 1.107, .066, .064);
  const screen = canvasTexture(960, 576, () => {});
  const picture = kit.texture('cloud-portrait.webp');
  const display = new THREE.MeshBasicMaterial({ map: screen });
  const glass = mesh(bezel, new THREE.PlaneGeometry(1.639, .981), display, 0, 0, .045);
  // Soft light reflected on the varnished desktop, including in the static-light pass.
  const reflection = new THREE.MeshBasicMaterial({
    map: canvasTexture(192, 80, (ctx, w, h) => {
      ctx.scale(w, h);
      const glow = ctx.createRadialGradient(.5, .5, .02, .5, .5, .5);
      glow.addColorStop(0, '#c6ffff95');
      glow.addColorStop(.48, '#9fe6ff50');
      glow.addColorStop(1, '#88b0ff00');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1, 1);
    }),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const glint = mesh(group, new THREE.PlaneGeometry(1.64, .58), reflection, 0, .008, .21);
  glint.rotation.x = -Math.PI / 2;
  const context = screen.image.getContext('2d');
  const calendar = new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
    weekday: 'short', month: 'short', day: 'numeric'
  });
  let lastMinute, hasArt;
  glass.onBeforeRender = () => {
    const stamp = Date.now();
    const minute = Math.floor(stamp / 60000);
    if (lastMinute === minute && hasArt === Boolean(picture.image)) return;
    lastMinute = minute;
    const now = new Date(stamp);
    const time = [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
    hasArt = Boolean(picture.image);
    context.fillStyle = '#477a91';
    context.fillRect(0, 0, 960, 576);
    if (hasArt) context.drawImage(picture.image, 106, -16, 863, 647);
    const shade = context.createLinearGradient(0, 270, 940, 390);
    shade.addColorStop(0, '#172641');
    shade.addColorStop(.4, '#234764b0');
    shade.addColorStop(.75, '#16435935');
    shade.addColorStop(1, '#48567717');
    context.fillStyle = shade;
    context.fillRect(0, 0, 960, 576);
    context.fillStyle = '#fffefa';
    context.font = '145px "Segoe UI", sans-serif';
    context.fillText(time, 47, 207);
    context.font = '44px "Segoe UI", sans-serif';
    context.fillText(calendar.format(now), 54, 271);
    context.font = 'italic 38px Georgia, serif';
    context.fillText('Skyblue Mornbreeze', 53, 509);
    screen.needsUpdate = true;
  };
  return night => {
    display.color.set(night ? '#a5a8d7' : '#e2eaff');
    reflection.opacity = night ? .61 : .21;
  };
}

function makeLamp(lamp, brass, shadow) {
  const bronze = material('#805336', .4, .45);
  const lead = material('#482e42', .5, .22);
  const damson = material('#8e4876', .62);
  const bead = new THREE.SphereGeometry(.031, 12, 7);
  turned(lamp, bronze, 0, 0, 0, [[0,0],[.272,.001],[.293,.029],[.285,.06],[.25,.085],
    [.209,.126],[.116,.167],[.08,.19],[.051,.22],[0,.22]]);
  turned(lamp, brass, 0, .031, 0, [[.285,0],[.294,.009],[.284,.018]]);
  shadow(lamp, 0, .004, 0, .88, .84);
  curvedRod(lamp, brass, [[0,.16,0],[-.052,.39,0],[-.04,.48,0],[.06,.638,0],
    [.079,.76,0],[.035,1.023,0]], .044);
  turned(lamp, bronze, .034, .992, 0, [[0,0],[.073,.011],[.073,.054],[.108,.068],[.105,.125],[0,.14]]);
  // A fluted shade. Each scallop has a thin raised seam and a hanging glass bead.
  const ribs = 10;
  const axes = [[.016,.595],[.103,.582],[.196,.549],[.271,.488],[.333,.40],
    [.365,.294],[.381,.177],[.38,.075],[.36,0]];
  const shade = new THREE.LatheGeometry(axes.map(([r,h]) => new THREE.Vector2(r,h)), 80);
  const attr = shade.attributes.position;
  for (let i=0; i<attr.count; i++) {
    const u = Math.floor(i/axes.length) / 80;
    const swell = (1-Math.cos(u*tau*ribs)) * .5;
    const factor = 1 + .031 * swell;
    attr.setXYZ(i, attr.getX(i)*factor, attr.getY(i) - .028*swell*(1-attr.getY(i)/.595), attr.getZ(i)*factor);
  }
  shade.computeVertexNormals();
  damson.side = THREE.DoubleSide;
  mesh(lamp,shade,damson,.03,1.079,0);
  for (let i=0; i<ribs; i++) {
    const a = i*tau/ribs;
    const point = (r,h) => [.03+Math.sin(a)*(r+.004),1.079+h,Math.cos(a)*(r+.004)];
    curvedRod(lamp,lead,axes.map(([r,h])=>point(r,h)),.008);
    mesh(lamp,bead,damson,...point(.357,-.027)).scale.y = 1.28;
  }
  turned(lamp,brass,.03,1.664,0,[[0,0],[.081,.008],[.066,.033],[.055,.065],[.036,.084],[0,.093]]);
  const bulb = new THREE.MeshBasicMaterial({color:'#fff2c2'});
  mesh(lamp,new THREE.CircleGeometry(.142,24),bulb,.03,1.072,0).rotation.x=-Math.PI/2;
  const light = place(lamp,new THREE.SpotLight('#ffb96c',0,3.45,.79,.69,1.55),.015,1.06,.028);
  light.target = place(lamp,new THREE.Object3D(),-.32,0,.19);
  return function illuminate(on) {
    light.intensity = on ? 6.9 : 0;
    damson.emissive.set(on ? '#3d1333' : '#000000');
    bulb.color.set(on ? '#fff1b0' : '#c6af89');
  };
}

function makeLetters(parent, shadow) {
  const paper = canvasTexture(512,285,(ctx,w,h)=>{
    ctx.fillStyle='#fae8c8'; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#bf9470'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(w*.5,h*.565); ctx.lineTo(w,0);
    ctx.moveTo(0,h); ctx.lineTo(w*.39,h*.46);ctx.moveTo(w,h);ctx.lineTo(w*.61,h*.46);ctx.stroke();
    ctx.fillStyle='#ae483b'; ctx.beginPath();ctx.arc(w*.5,h*.55,22,0,tau);ctx.fill();
    ctx.fillStyle='#daa76d';ctx.font='italic 28px Georgia';ctx.fillText('S',w*.486,h*.58);
  });
  const face=material('#ffffff');face.map=paper;
  const writing = material('#ffffff');
  writing.map=canvasTexture(512,285,(ctx,w,h)=>{
    ctx.fillStyle='#f8e5c6';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#986744';ctx.strokeRect(10,10,w-20,h-20);
    ctx.fillStyle='#815437';ctx.font='italic 35px Georgia';ctx.fillText('Cloudsdale',44,76);
    ctx.font='italic 28px Georgia';ctx.fillText('To my friends across the sky',42,154);
    ctx.fillText('Skyblue',300,222);
    ctx.fillStyle='#bd8f69';ctx.fillRect(416,36,49,66);
  });
  const page=new THREE.PlaneGeometry(.504,.268);
  for (let i=0; i<8;i++) {
    const x=(i%4-1.5)*.55;
    const z=i<4?-.159:.159;
    const card=mesh(parent,page,(i%3===0 || i===5)?face:writing,x,.01,z);
    card.rotation.set(-Math.PI/2,0,.028*Math.sin(i*4));
    shadow(parent,x,.003,z,.76,.46);
  };
}

export function buildDesk(scene, kit) {
  const desk = place(scene,new THREE.Group(),0,0,3);
  desk.scale.set(.919, .987, 1);
  const walnut = material('#46262e',.56);
  const cherry = material('#813e40',.46);
  const darkWood = material('#3b2526');
  const brass = material('#e5b361',.36,.48);
  const teal = material('#1e5963',.5);
  const upholstery = material('#522b57',.87);
  const softShadow = new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,
    map:canvasTexture(100,100,(ctx)=>{
      const shade=ctx.createRadialGradient(50,50,0,50,50,50);
      shade.addColorStop(0,'#24132599');shade.addColorStop(.55,'#1d0d2645');shade.addColorStop(1,'#200b1600');
      ctx.fillStyle=shade;ctx.fillRect(0,0,100,100);
    })
  });
  const quad = new THREE.PlaneGeometry();
  function shadow(parent,x,y,z,w,d) {
    const obj=mesh(parent,quad,softShadow,x,y,z);
    obj.rotation.x=-Math.PI/2;obj.scale.set(w,d,1);
  }
  const legs=footGeometry();
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const foot=mesh(desk,legs,walnut,sx*2.106,0,sz*.522);
    foot.scale.set(sx,1,sz);
    shadow(desk,sx*2.28,.012,sz*.65,.59,.53);
  }
  shadow(desk,0,.009,0,6.6,3.36);
  plate(desk,darkWood,0,1.535,0,4.66,1.23,.23,.13,.021);
  plate(desk,walnut,0,1.405,0,4.67,1.24,.05,.125,.011);
  plate(desk,walnut,0,1.639,0,5.09,1.53,.097,.138,.018);
  plate(desk,cherry,0,1.78,0,5.30,1.68,.2,.166,.033);
  plate(desk,walnut,0,1.687,0,5.23,1.62,.042,.163,.009);
  roundBlock(desk,cherry,0,1.525,.642,2.12,.252,.109,.048,.019);
  roundBlock(desk,brass,0,1.524,.71,.324,.081,.049,.018,.008);
  const top=place(desk,new THREE.Group(),0,1.88,0);
  const stool=place(scene,new THREE.Group(),-.774,0,4.65);
  for (let i=0;i<4;i++) {
    const a=i*tau/4+.4;
    const x=.36*Math.cos(a),z=.36*Math.sin(a);
    const leg=mesh(stool,new THREE.CylinderGeometry(.075,.052,.692,18),walnut,x,.347,z);
    leg.rotation.set(-z*.2,0,x*.2);
    shadow(stool,x,.011,z,.38,.35);
  }
  turned(stool,walnut,0,.6,0,[[0,0],[.385,0],[.458,.066],[.489,.113],[.496,.166],[.45,.189],[0,.189]]);
  turned(stool,upholstery,0,.758,0,[[0,0],[.446,0],[.492,.038],[.5,.113],[.46,.169],[.383,.21],[.235,.228],[.086,.232],[0,.2]]);
  turned(stool,brass,0,.751,0,[[.478,0],[.492,.014],[.482,.024]]);
  shadow(stool,0,.01,0,1.6,1.5);
  const screen=place(top,new THREE.Group(),-.57,0,.102);
  screen.rotation.y=.013;
  const setDisplay = clockFace(screen, kit);
  shadow(top,-.62,.006,.095,2.23,.55);
  const lamp=place(top,new THREE.Group(),2.022,0,-.375);
  const illuminate=makeLamp(lamp,brass,shadow);
  const mail=place(top,new THREE.Group(),1.276,0,.469);
  makeLetters(mail,shadow);
  const mug=place(top,new THREE.Group(),1.356,0,-.098);
  const ceramic=material('#283648',.25,.09);
  turned(mug,ceramic,0,0,0,[[0,0],[.117,0],[.128,.036],[.139,.315],[.138,.334],[.124,.334],[.119,.281],[.12,.06],[0,.044]]);
  turned(mug,brass,0,.322,0,[[.139,0],[.14,.007],[.139,.012]]);
  curvedRod(mug,ceramic,[[.114,.272,0],[.203,.298,0],[.237,.246,0],[.224,.144,0],[.124,.067,0]],.023);
  mesh(mug,new THREE.CircleGeometry(.123,32),material('#391c17',.22),0,.295,0).rotation.x=-Math.PI/2;
  const logo=mesh(mug,new THREE.CircleGeometry(.068,26),new THREE.MeshStandardMaterial({map:kit.texture('mark.png')}),.023,.162,.134);
  logo.rotation.y=.17;
  shadow(mug,0,.003,0,.53,.44);
  const vaporMap=canvasTexture(128,256,(ctx)=>{
    ctx.filter='blur(8px)';ctx.strokeStyle='#ffeadd';ctx.lineWidth=11;
    ctx.beginPath();ctx.moveTo(65,257);ctx.bezierCurveTo(137,167,6,117,81,1);ctx.stroke();
  });
  const vapor=new THREE.Sprite(new THREE.SpriteMaterial({map:vaporMap,transparent:true,depthWrite:false,opacity:.33}));
  place(mug,vapor,.009,.462,.008);vapor.scale.set(.205,.36,1);
  const ink=place(top,new THREE.Group(),.661,0,-.369);
  const glass=material('#232137',.22,.17);
  turned(ink,glass,0,0,0,[[0,0],[.237,.007],[.291,.033],[.315,.117],[.285,.211],[.178,.251],[.11,.269],[.11,.308],[0,.313]]);
  turned(ink,brass,0,.26,0,[[.105,0],[.128,.017],[.126,.04],[.105,.045]]);
  shadow(ink,0,.004,0,.89,.58);
  const quill = new THREE.Shape();
  quill.moveTo(.056,.06);
  quill.quadraticCurveTo(.274,.432,.914,.45);
  quill.quadraticCurveTo(.74,.388,.536,.218);
  quill.lineTo(.39,.197);quill.lineTo(.458,.165);
  quill.quadraticCurveTo(.264,.065,.056,.06);
  const feather=mesh(ink,new THREE.ShapeGeometry(quill),material('#b265a5'),0,.273,0);
  feather.material.side=THREE.DoubleSide;
  curvedRod(ink,brass,[[.013,.292,.006],[.309,.454,.006],[.631,.637,.006],[.894,.717,.006]],.009);
  const holder=place(top,new THREE.Group(),-2.117,0,.071);
  turned(holder,teal,0,0,0,[[0,0],[.125,0],[.169,.335],[.147,.335],[.101,.041],[0,.041]]);
  shadow(holder,0,.005,0,.58,.49);
  for(const [index,color] of ['#ec9e83','#43829e','#f7ce71','#926d8d','#61bbab'].entries()){
    const x=(index-2)*.048;
    const pen=mesh(holder,new THREE.CylinderGeometry(.017,.019,.479+(.08*Math.sin(index)),8),material(color),x,.384,.022*Math.cos(index*3));
    pen.rotation.z=-x*1.6;
  }
  const leaves=material('#e1cc95');
  for(const [i,cover] of [walnut,teal,upholstery].entries()){
    const book=place(top,new THREE.Group(),-1.958+i*.178,0,-.421);
    const h=[.44,.525,.483][i];
    roundBlock(book,cover,0,h/2,0,.164,h,.39,.018,.008);
    roundBlock(book,leaves,0,h+.002,-.017,.128,.009,.327,.004,.002);
    for(const y of [.06,h-.083,h-.12])roundBlock(book,brass,0,y,.197,.138,.013,.006,.004,.001);
  }
  desk.traverse(obj=>{
    if(obj.isMesh&&obj.material.isMeshStandardMaterial) {
      obj.receiveShadow=true;
      obj.castShadow=true;
    }
  });
  let nightMode, lit;
  function setNight(night) {
    if (nightMode === night) return;
    nightMode = night;
    lit = night;
    illuminate(lit);
    setDisplay(night);
  }
  setNight(false);
  return {
    targets: {
      profile: vec(-.524, 2.42, 3.16),
      mail: vec(1.181, 1.875, 3.482),
      lamp: vec(1.88, 3.23, 2.625)
    },
    pickables: { profile: screen, mail, lamp },
    setNight,
    toggleLamp() {
      lit = !lit;
      illuminate(lit);
      return lit;
    },
    update(seconds) {
      vapor.position.x = .02 * Math.sin(seconds * 1.3);
      vapor.material.rotation = .12 * Math.sin(seconds * 1.8);
      vapor.material.opacity = .29 + Math.sin(seconds * 1.51) * .09;
    }
  };
}
