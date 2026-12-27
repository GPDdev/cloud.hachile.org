import * as THREE from './vendor/three.module.min.js';

const point = (x, y, z) => new THREE.Vector3(x, y, z);

function paintedMap(width, height, draw) {
  const bitmap = document.createElement('canvas');
  bitmap.width = width;
  bitmap.height = height;
  draw(bitmap.getContext('2d'), width, height);
  const image = new THREE.CanvasTexture(bitmap);
  image.colorSpace = THREE.SRGBColorSpace;
  image.anisotropy = 4;
  return image;
}

// A pair of tangent curves meeting at the crown, shared by the recess and its trim.
function lancet(path, x, half, base, spring, height) {
  const rise = height - spring;
  path.moveTo(x - half, base);
  path.lineTo(x - half, spring);
  path.bezierCurveTo(x - half, spring + .42 * rise, x - .6 * half, height - .28 * rise, x, height);
  path.bezierCurveTo(x + .6 * half, height - .28 * rise, x + half, spring + .42 * rise, x + half, spring);
  path.lineTo(x + half, base);
  path.closePath();
  return path;
}

function glassArch(x, r, spring, tip, border) {
  const dimensions = [x, r + border, 1.05 - border, spring, tip + border * 1.34];
  return lancet(new THREE.Path(), ...dimensions);
}

function checkerboard() {
  const map = paintedMap(512, 512, ctx => {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const dark = row !== col;
        const x = col * 256, y = row * 256;
        const tile = ctx.createLinearGradient(x, y, x + 130, y + 256);
        tile.addColorStop(0, dark ? '#475a73' : '#93a1be');
        tile.addColorStop(1, dark ? '#44526c' : '#8e99b5');
        ctx.fillStyle = tile;
        ctx.fillRect(x, y, 256, 256);
        ctx.strokeStyle = '#26253b24';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(x, y, 256, 256);
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 10);
  return map;
}

function pillarMarbling() {
  return paintedMap(256, 1024, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#ab9dbd');
    gradient.addColorStop(.14, '#f7f3f8');
    gradient.addColorStop(.94, '#e8e2f1');
    gradient.addColorStop(1, '#c4bfd3');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(133, 152 + i * 319);
      ctx.strokeStyle = '#85719695';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(62, -74);
      ctx.bezierCurveTo(37, -41, 7, -8, -9, 34);
      ctx.bezierCurveTo(-25, 69, -6, 104, -63, 158);
      ctx.moveTo(7, 3);
      ctx.bezierCurveTo(-24, -8, -47, 21, -31, 29);
      ctx.bezierCurveTo(-22, 35, -16, 16, -26, 19);
      ctx.moveTo(2, 11);
      ctx.quadraticCurveTo(24, 16, 24, 33);
      ctx.stroke();
      ctx.restore();
    }
  });
}

function meadowRug() {
  return paintedMap(768, 768, (ctx, width) => {
    ctx.translate(width / 2, width / 2);
    for (const [r, color] of [[390, '#886539'], [378, '#d6b980'], [345, '#b7996c'], [329, '#7b9c59'], [307, '#708f4e']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * Math.PI);
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.save();
      ctx.translate(0, i % 2 ? 249 : 220);
      ctx.rotate(i * .25);
      for (let petal = 0; petal < 5; petal++) {
        ctx.rotate(Math.PI * .4);
        ctx.fillStyle = '#fff1c6';
        ctx.beginPath();
        ctx.ellipse(0, -17, 12, 17, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e2ab56';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }
  });
}

function windowSky(night) {
  return paintedMap(1536, 768, (ctx, width, height) => {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, night ? '#0b1231' : '#9384a8');
    sky.addColorStop(.48, night ? '#37406a' : '#ffd6d6');
    sky.addColorStop(1, night ? '#696590' : '#ffc6be');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    if (!night) return;
    let state = 937;
    function random() {
      state = Math.imul(1664525, state) + 1013904223 >>> 0;
      return state / 4294967296;
    }
    for (let i = 0; i < 300; i++) {
      ctx.globalAlpha = .14 + .72 * random();
      ctx.fillStyle = '#e5ecff';
      ctx.beginPath();
      ctx.arc(width * random(), height * random(), .2 + 1.08 * random(), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// A small hand-lettered print for the return wall. The portrait is a separate cutout.
function posterPaper() {
  return paintedMap(384, 580, (ctx, w, h) => {
    const violet = ctx.createLinearGradient(0, 0, 0, h);
    violet.addColorStop(0, '#19162d');
    violet.addColorStop(.6, '#3c2f60');
    violet.addColorStop(1, '#161a32');
    ctx.fillStyle = violet;
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#9995ba';
    ctx.strokeRect(13, 13, w - 26, h - 26);
    ctx.strokeStyle = '#bf8399';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(184, 266, 124 + i * 4, 137 + i * 8, .34, 0, 2 * Math.PI);
      ctx.stroke();
    }
    const buildings = [121, 156, 77, 172, 148, 109, 71, 162, 105, 206, 173, 92];
    buildings.forEach((height, i) => {
      const left = 21 + i * 29;
      ctx.fillStyle = i % 2 ? '#243552' : '#20213e';
      ctx.fillRect(left, 465 - height, 28, height);
      for (let j = 0; j < height - 30; j += 13) {
        ctx.fillStyle = (i + j) % 4 ? '#7085b2' : '#c3be91';
        ctx.fillRect(left + 5, 465 - height + j + 10, 16, 5);
      }
    });
    ctx.fillStyle = '#e8d1a5';
    ctx.textAlign = 'center';
    ctx.font = '26px Georgia';
    ctx.fillText('C L O U D S D A L E', 192, 60);
    ctx.font = 'italic 42px Georgia';
    ctx.fillText('Skyblue', 192, 526);
  });
}

function drapery(surface, cols, rows) {
  const positions = [], indices = [], shades = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const [x, y, z, shade] = surface(col / cols, row / rows);
      positions.push(x, y, z);
      shades.push(shade, shade, shade);
      if (row && col) {
        const i = row * (cols + 1) + col;
        indices.push(i-cols-2, i-1, i, i-cols-2, i, i-cols-1);
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

export function buildArchitecture(scene, { texture }) {
  const room = new THREE.Group();
  room.name = 'Cloudsdale atelier';
  scene.add(room);
  const clay = (color, props = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, ...props });
  const plaster = clay('#474c6a');
  const recess = clay('#363854');
  const limestone = clay('#888eb0');
  const trim = clay('#61668c');
  const ledge = clay('#444061');
  const side = clay('#2a293f');
  const gilding = clay('#e4b86c', { metalness: .17, roughness: .56 });
  const block = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);
  function add(geometry, material, x, y, z, w = 1, h = 1, d = 1) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.receiveShadow = true;
    room.add(mesh);
    return mesh;
  }
  const box = (mat, ...args) => add(block, mat, ...args);
  const solid = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
  const cord = (pts, radius, material) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, radius, 7), material, 0, 0, 0);

  // The casing is open all the way to the landscape beyond both windows.
  const wall = new THREE.Shape();
  wall.moveTo(-6.45, 0);
  wall.lineTo(6.45, 0);
  wall.lineTo(6.45, 7.6);
  wall.lineTo(-6.45, 7.6);
  wall.closePath();
  for (const x of [-.84, .84]) wall.holes.push(glassArch(x, .752, 3.7, 5.76, 0));
  add(solid(wall, .22), plaster, 0, 0, -.22);
  for (const x of [-.84, .84]) {
    const frame = lancet(new THREE.Shape(), x, .836, .96, 3.7, 5.88);
    frame.holes.push(glassArch(x, .743, 3.7, 5.76, 0));
    add(solid(frame, .17), limestone, 0, 0, -.06);
    box(trim, x, 3.35, -.032, .055, 4.61, .1);
    for (const y of [2.93, 4.21]) box(trim, x, y, -.032, 1.495, .052, .1);
  }
  box(limestone, 0, 1, .108, 3.59, .115, .37);
  box(ledge, 0, .89, .045, 3.45, .10, .16);
  const daylight = windowSky(false);
  const darkness = windowSky(true);
  const outside = new THREE.MeshBasicMaterial({ map: daylight, fog: false });
  add(plane, outside, 0, 3.57, -4.6, 24.9, 9.4);
  const clouds = new THREE.MeshBasicMaterial({
    map: texture('cloudsdale.webp'), transparent: true, opacity: .11,
    fog: false, color: '#ffdfda', depthWrite: false
  });
  add(plane, clouds, -4.6, 2.3, -4.55, 24.9, 9.4);
  // The side niches sit behind the art and mirror.
  const pointed = lancet(new THREE.Shape(), 0, 1.785, .39, 3.18, 5.99);
  const arch = lancet(new THREE.Shape(), 0, 1.875, .32, 3.18, 6.11);
  arch.holes.push(lancet(new THREE.Path(), 0, 1.775, .44, 3.18, 5.97));
  const insetPanel = new THREE.ShapeGeometry(pointed, 28);
  const raisedTrim = solid(arch, .12);
  for (const x of [-4, 4]) {
    add(insetPanel, recess, x, 0, .016);
    add(raisedTrim, trim, x, 0, .022);
  }
  // Shallow pointed corbels under the ceiling cornice.
  const crown = new THREE.Shape();
  crown.moveTo(-.4, 0);
  crown.bezierCurveTo(-.4, .15, -.13, .32, 0, .32);
  crown.bezierCurveTo(.13, .32, .4, .15, .4, 0);
  crown.closePath();
  const corbels = new THREE.InstancedMesh(solid(crown, .06), ledge, 16);
  for (let i = 0; i < 16; i++) corbels.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * .80 - 6, 6.16, .025));
  room.add(corbels);
  box(ledge, 0, 6.57, .05, 12.9, .17, .22);
  box(limestone, 0, 6.72, .055, 12.9, .16, .42);
  box(trim, 0, 6.89, .065, 12.9, .18, .58);
  box(ledge, 0, .19, .04, 12.9, .38, .20);
  box(trim, 0, .39, .10, 12.9, .085, .18);
  box(ledge, 0, 7.17, 10.1, 13.1, .21, 21);
  for (const dir of [-1, 1]) {
    box(side, dir * 6.46, 3.74, 10.25, .20, 7.6, 20.9);
    box(ledge, dir * 6.3, .18, 10.25, .15, .36, 20.9);
    box(trim, dir * 6.27, .39, 10.25, .17, .08, 20.9);
    box(trim, dir * 6.27, 6.74, 10.25, .26, .29, 20.9);
  }
  const marble = clay('#8a8baa', { map: pillarMarbling() });
  const column = new THREE.LatheGeometry([
    [.02,0], [.35,0], [.37,.07], [.37,.16], [.32,.22], [.30,.29], [.278,.48], [.255,.92],
    [.268,.98], [.274,1.04], [.239,1.08], [.218,5.89], [.238,6.10], [.255,6.12], [.255,6.20],
    [.262,6.24], [.31,6.36], [.333,6.4], [.332,6.5], [.025,6.5]
  ].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  // Map by shaft height so that the moulding rings don't compress the vine motif.
  const coords = column.attributes.uv;
  for (let i = 0; i < coords.count; i++) coords.setY(i, column.attributes.position.getY(i) / 6.5);
  for (const x of [-6,-2,2,6]) add(column, marble, x, 0, .225).rotation.y = Math.PI;

  // Folded velvet fans out from each tieback. The centre valance hangs in a catenary.
  const velvet = clay('#18506b', { side: THREE.DoubleSide, vertexColors: true, roughness: .96 });
  const piping = clay('#448fa4');
  for (const dir of [-1,1]) {
    const panel = (u, v) => {
      const d = (v - .58) / .58;
      const width = .38 + .78 * Math.abs(d) ** 1.12;
      const wave = Math.sin((u * 3.6 + .05 * Math.sin(v * Math.PI)) * 2 * Math.PI);
      const x = 1.55 - d * d * .14 + width * (u - .5);
      const z = .36 + .11 * wave * width + .095 * Math.sin(Math.PI * v * 2) + .18 * v ** 10;
      return [dir * x, 5.93 - 5.04 * v + wave * .06 * (d ** 4), z, .73 + .25 * wave];
    };
    add(drapery(panel, 49, 34), velvet, 0, 0, 0);
    cord(Array.from({ length: 28 }, (_, n) => point(...panel(0, n/27).slice(0,3))), .015, piping);
    const tie = Array.from({length: 15}, (_, n) => {
      const a = n / 14 * Math.PI;
      return point(dir * (1.55 + .205 * Math.cos(a)), 3.075 - .066 * Math.sin(a), .31 + .165 * Math.sin(a));
    });
    cord(tie, .037, gilding);
    add(new THREE.SphereGeometry(.056, 12, 8), gilding, dir*1.585, 2.9, .46, .85, 2.1, .85);
  }
  const swag = (u, v) => {
    const bend = 1 - (u * 2 - 1) ** 2;
    const pleat = Math.cos(2.5 * Math.PI * v);
    return [(u - .5) * 3.64, 5.91 - .36 * bend - v * (.235 + .48 * bend), .616 + .048 * pleat + .1 * bend, .77 + .22 * pleat];
  };
  add(drapery(swag, 44, 15), velvet, 0, 0, 0);
  cord(Array.from({length: 36}, (_, n) => point(...swag(n/35, 1).slice(0,3))), .015, piping);

  const tiles = clay('#ffffff', { map: checkerboard(), roughness: .72 });
  add(plane, tiles, 0, -.006, 11.45, 13.8, 23).rotation.x = -Math.PI / 2;
  const rug = clay('#a2acaa', { map: meadowRug() });
  add(new THREE.CircleGeometry(1, 72), rug, 2.71, .012, 4.95, 2.64, 1.365).rotation.x = -Math.PI / 2;
  // A framed print of the owner's portrait on the return wall.
  box(ledge, -6.306, 3.65, 1.78, .11, 2.62, 1.76);
  box(gilding, -6.24, 3.65, 1.78, .038, 2.55, 1.68);
  add(plane, clay('#ffffff', { map: posterPaper() }), -6.21, 3.65, 1.78, 1.64, 2.51).rotation.y = Math.PI / 2;
  const art = clay('#c6b8e3', { map: texture('sketchbook.webp'), alphaTest: .45 });
  add(plane, art, -6.19, 3.73, 1.78, 1.08, 1.32).rotation.y = Math.PI / 2;
  return {
    setNight(night) {
      outside.map = night ? darkness : daylight;
      outside.color.set(night ? '#b9b9eb' : '#ffffff');
      clouds.visible = !night;
    }
  };
}
