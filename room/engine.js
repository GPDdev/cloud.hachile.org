import * as THREE from './vendor/three.module.min.js';
import { buildRoom } from './model.js?v=atelier-3';

const clamp = THREE.MathUtils.clamp;
const assetURL = name => new URL('../assets/' + name, import.meta.url).href;
const home = { yaw: 0.269, pitch: 0.132, zoom: 1 };
const minZoom = 0.8;
const maxZoom = 1.65;
// Offsets from each object and minimum framing dimensions in world units.
const shots = {
  album:   { offset: [0, 0, 4.1], size: [3.8, 3.63] },
  profile: { offset: [0.48, 0.48, 3.6], size: [2.65, 2] },
  mail:    { offset: [0.15, 1.9, 1.85], size: [1.72, 1.18] },
  works:   { offset: [0.35, 0.55, 3.9], size: [2.6, 2] }
};

async function startRoom(room) {
  const canvas = room.querySelector('[data-room-canvas]');
  const pins = [...room.querySelectorAll('[data-room-pin]')];
  const zoomButtons = [...document.querySelectorAll('[data-room-zoom]')];
  const resetButton = document.querySelector('[data-room-reset]');
  const motionButton = document.querySelector('[data-room-motion]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(41, 1, 0.12, 100);
  const model = buildRoom(scene, { assetURL });
  // A slow poster or print must not prevent the room from being navigable.
  await Promise.race([model.ready, new Promise(resolve => setTimeout(resolve, 1500))]);
  model.update(0);
  const wanted = { ...home };
  const current = { ...home };
  const aim = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const objects = new Map(Object.entries(model.pickables || {}).map(([name, obj]) => [obj, name]));
  const pickables = [...objects.keys()];
  const byName = new Map(pins.map(pin => [pin.dataset.roomPin, pin]));
  const locations = pins.filter(pin => model.targets[pin.dataset.roomPin]).map(pin => ({
    pin, position: model.targets[pin.dataset.roomPin], width: pin.offsetWidth, height: pin.offsetHeight,
    x: NaN, y: NaN
  }));
  const pointers = new Map();
  let pinch = null;
  let shot = null;
  let replaying = false;
  let sway = !reducedMotion.matches;
  let night;
  let hoveredSlide = null;
  let hoverX = 0;
  let hoverY = 0;
  let hoveredObject = null;
  let width = 0;
  let height = 0;
  let halfHeight = 0;
  let inView = false;
  let contextLost = false;
  let frame = 0;
  let clockTick = 0;
  let lastTime = 0;
  let elapsed = 0;
  let cameraDirty = true;
  let pinsAnchored = false;

  function shouldDraw() {
    return inView && width > 0 && height > 0 && !contextLost && !document.hidden &&
      document.documentElement.dataset.view !== 'journal' && !document.querySelector('dialog[open]');
  }

  function schedule() {
    if (clockTick) {
      clearTimeout(clockTick);
      clockTick = 0;
    }
    if (shouldDraw()) {
      if (!frame) frame = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    }
  }

  function resize({ contentRect }) {
    width = contentRect.width;
    height = contentRect.height;
    if (width && height) {
      const aspect = width / height;
      camera.aspect = aspect;
      // Frame the desk and the two side bays. On phones expand vertically.
      halfHeight = clamp(0.566 / aspect, 0.394, 1.5);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight));
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(2500000 / (width * height))));
      renderer.setSize(width, height, false);
      cameraDirty = true;
    }
    schedule();
  }

  function positionCamera() {
    const { yaw, pitch, zoom } = current;
    const horizontal = 10.32 * Math.cos(pitch);
    camera.position.set(
      -0.18 + Math.sin(yaw) * horizontal,
      2.18 + Math.sin(pitch) * 10.32,
      1.5 + Math.cos(yaw) * horizontal
    );
    const portrait = clamp(1 - camera.aspect, 0, 0.7);
    aim.set(-0.18 + (yaw - home.yaw) * 2.85, 2.18 + (pitch - home.pitch) * 1.6 - portrait * 0.9, 1.5);
    camera.zoom = zoom;
    if (shot) {
      if (shot.name) {
        const { offset, size } = shots[shot.name];
        aim.copy(model.targets[shot.name]);
        if (shot.name === 'album') aim.y += 0.235; // Include the light above the prints.
        camera.position.fromArray(offset).add(aim);
        const span = Math.max(size[0] / camera.aspect, size[1]);
        camera.zoom = 2 * halfHeight * Math.hypot(...offset) / span;
      }
      // Blend from the actual displayed pose so navigation can interrupt a move.
      const remaining = 1 - THREE.MathUtils.smoothstep(shot.progress, 0, 1);
      camera.position.lerp(shot.eye, remaining);
      aim.lerp(shot.aim, remaining);
      camera.zoom += (shot.zoom - camera.zoom) * remaining;
    }
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (shot) return;
    for (const location of locations) {
      const { position, pin } = location;
      projected.copy(position).project(camera);
      const outOfFrame = Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 || Math.abs(projected.z) > 1;
      pin.style.visibility = outOfFrame ? 'hidden' : '';
      if (outOfFrame) continue;
      const halfW = location.width / 2;
      const halfH = location.height / 2;
      const x = clamp(Math.round((projected.x + 1) * width * 5) / 10, halfW + 5, width - halfW - 5);
      // Only the active label is shown, 24px above the picked object.
      const y = clamp(Math.round((1 - projected.y) * height * 5) / 10, 2 * halfH + 29, height - 5);
      if (x !== location.x || y !== location.y) {
        // Compositor-only movement; the label's CSS transform centers its own box.
        pin.style.translate = x + 'px ' + y + 'px';
        location.x = x;
        location.y = y;
      }
    }
  }

  function replayPin(name, slide = null) {
    const pin = byName.get(name);
    if (slide !== null) pin.dataset.slideIndex = String(slide);
    replaying = true;
    try {
      pin.click();
    } finally {
      replaying = false;
      delete pin.dataset.slideIndex;
    }
  }

  function travel(name) {
    if (name === shot?.name) return;
    highlight(null);
    hoverX = hoverY = 0;
    shot = {
      name, eye: camera.position.clone(), aim: aim.clone(), zoom: camera.zoom,
      progress: 0, started: performance.now()
    };
    if (name) room.dataset.focus = name;
    updateZoomButtons();
    cameraDirty = true;
    schedule();
  }

  function arrived() {
    if (!shot.name) {
      shot = null;
      delete room.dataset.focus;
      cameraDirty = true;
    } else if (shot.name === 'album') {
      canvas.focus({ preventScroll: true });
    } else {
      replayPin(shot.name);
      if (!document.querySelector('dialog[open]')) travel(null);
    }
  }

  function draw(time) {
    frame = 0;
    if (!shouldDraw()) return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 1 / 60;
    const smoothing = reducedMotion.matches ? 1 : 1 - Math.exp(-13 * dt);
    const yaw = wanted.yaw + (sway ? hoverX + 0.006 * Math.sin(elapsed * 0.56) : 0);
    const pitch = wanted.pitch + (sway ? hoverY + 0.003 * Math.sin(elapsed * 0.83) : 0);
    const moving = !shot && Math.abs(current.yaw - yaw) + Math.abs(current.pitch - pitch) +
      Math.abs(current.zoom - wanted.zoom) > 0.00012;
    const travelling = shot && shot.progress < 1;
    const idle = !pointers.size && !travelling && Math.abs(current.zoom - wanted.zoom) < 0.001;
    if (!cameraDirty && idle && lastTime && time - lastTime < 32) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastTime = time;
    if (!pinsAnchored) {
      for (const { pin } of locations) {
        pin.style.left = '0';
        pin.style.top = '0';
      }
      pinsAnchored = true;
    }
    if (travelling) {
      const duration = shot.name === 'album' ? 730 : 480;
      shot.progress = reducedMotion.matches ? 1 : clamp((time - shot.started) / duration, 0, 1);
    }
    if (moving) {
      current.yaw += (yaw - current.yaw) * smoothing;
      current.pitch += (pitch - current.pitch) * smoothing;
      current.zoom += (wanted.zoom - current.zoom) * smoothing;
    }
    if (moving || travelling || cameraDirty) {
      positionCamera();
      cameraDirty = false;
    }
    if (!reducedMotion.matches || sway) {
      elapsed += dt;
      if (!reducedMotion.matches) model.update?.(elapsed);
    }
    renderer.render(scene, camera);
    if (room.dataset.roomReady !== 'true') room.dataset.roomReady = 'true';
    if (travelling && shot.progress === 1) arrived();
    if (moving || travelling || cameraDirty || (!shot && (sway || (model.update && !reducedMotion.matches)))) {
      schedule();
    } else {
      lastTime = 0;
      // The desk clock still has to change when animations are disabled.
      if (!shot && shouldDraw()) clockTick = setTimeout(schedule, 60010 - Date.now() % 60000);
    }
  }

  function updateZoomButtons() {
    for (const button of zoomButtons) {
      button.disabled = Boolean(shot?.name) ||
        (button.dataset.roomZoom === 'in' ? wanted.zoom >= maxZoom : wanted.zoom <= minZoom);
    }
  }

  function zoomTo(value) {
    if (shot?.name) return;
    wanted.zoom = clamp(value, minZoom, maxZoom);
    updateZoomButtons();
    schedule();
  }

  function orbit(yaw, pitch) {
    if (shot?.name) return;
    wanted.yaw = clamp(yaw, -0.32, 0.56);
    wanted.pitch = clamp(pitch, -0.05, 0.285);
    schedule();
  }

  function reset() {
    if (shot?.name) {
      travel(null);
      return;
    }
    hoverX = hoverY = 0;
    orbit(home.yaw, home.pitch);
    zoomTo(home.zoom);
  }

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.set(((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2);
    raycaster.setFromCamera(mouse, camera);
    for (const hit of raycaster.intersectObjects(pickables, true)) {
      for (let obj = hit.object; obj; obj = obj.parent) {
        if (shot?.name === 'album') {
          if (Number.isInteger(obj.userData.slide)) return obj.userData.slide;
          if (objects.get(obj) === 'spot') return 'spot';
        } else if (objects.has(obj)) {
          return objects.get(obj);
        }
      }
    }
    // Give thin objects such as the letters a finger-sized touch target.
    if (!shot) {
      let nearest = null;
      let distance = event.pointerType === 'touch' ? 22 : 9;
      for (const { position, pin } of locations) {
        projected.copy(position).project(camera);
        const d = Math.hypot((projected.x - mouse.x) * rect.width, (projected.y - mouse.y) * rect.height) / 2;
        if (d < distance && Math.abs(projected.z) < 1) {
          nearest = pin.dataset.roomPin;
          distance = d;
        }
      }
      return nearest;
    }
    return null;
  }

  function highlight(hit) {
    const name = typeof hit === 'string' ? hit : null;
    const index = typeof hit === 'number' ? hit : null;
    if (hoveredObject === name && hoveredSlide === index) return;
    hoveredObject = name;
    hoveredSlide = index;
    for (const pin of pins) pin.toggleAttribute('data-object-hover', pin.dataset.roomPin === name);
    model.highlightObject?.(name);
    model.highlightSlide?.(index);
    schedule();
  }

  // Handle scene links in capture phase. Native links and the original dialog
  // listeners stay usable while WebGL is loading, unavailable or in classic view.
  document.addEventListener('click', event => {
    if (replaying || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        room.dataset.roomReady !== 'true' || !shouldDraw()) return;
    const link = event.target.closest('[data-room-pin], [data-open]');
    if (!link) return;
    const name = link.dataset.roomPin || link.dataset.open;
    if (!byName.has(name) || !model.targets[name]) return;
    if (name === 'lamp' || name === 'spot') {
      event.preventDefault();
      event.stopImmediatePropagation();
      const lit = model.toggleLight(name);
      byName.get(name).setAttribute('aria-pressed', String(lit));
      renderer.shadowMap.needsUpdate = true;
      schedule();
    } else if (shots[name]) {
      event.preventDefault();
      event.stopImmediatePropagation();
      travel(name);
    }
  }, true);

  function separation() {
    const [a, b] = pointers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2 || (shot && shot.progress < 1)) return;
    highlight(null);
    hoverX = hoverY = 0;
    const x = event.clientX, y = event.clientY;
    pointers.set(event.pointerId, {
      x, y, startX: x, startY: y, yaw: wanted.yaw, pitch: wanted.pitch,
      dragging: false, object: pick(event)
    });
    canvas.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      pinch = { distance: separation(), zoom: wanted.zoom };
      for (const pointer of pointers.values()) pointer.dragging = true;
    }
  });

  canvas.addEventListener('pointermove', event => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) {
      if (event.pointerType === 'mouse' && !pointers.size && (!shot || shot.progress === 1)) {
        const rect = canvas.getBoundingClientRect();
        hoverX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.052;
        hoverY = ((event.clientY - rect.top) / rect.height - 0.5) * -0.018;
        const hit = pick(event);
        highlight(hit);
        canvas.style.cursor = hit !== null ? 'pointer' : shot ? 'default' : 'grab';
        if (sway && !shot) schedule();
      }
      return;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pinch) {
      zoomTo(pinch.zoom * separation() / pinch.distance);
      return;
    }
    const dx = pointer.x - pointer.startX;
    const dy = pointer.y - pointer.startY;
    if (!pointer.dragging && Math.hypot(dx, dy) <= 8) return;
    pointer.dragging = true;
    if (shot) return;
    canvas.style.cursor = 'grabbing';
    orbit(pointer.yaw - dx * 1.02 / Math.min(width, 860),
      pointer.pitch + dy * 0.57 / Math.max(height, 300));
  });

  function releasePointer(event) {
    if (!pointers.delete(event.pointerId)) return;
    pinch = null;
    for (const pointer of pointers.values()) {
      pointer.startX = pointer.x;
      pointer.startY = pointer.y;
      pointer.yaw = wanted.yaw;
      pointer.pitch = wanted.pitch;
    }
    canvas.style.cursor = shot ? 'default' : 'grab';
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }

  canvas.addEventListener('pointerup', event => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const tapped = !pointer.dragging && Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) <= 8;
    releasePointer(event);
    if (!tapped || pointer.object === null || pointer.object !== pick(event)) return;
    if (typeof pointer.object === 'number') replayPin('album', pointer.object);
    else byName.get(pointer.object)?.click();
  });
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('lostpointercapture', releasePointer);
  canvas.addEventListener('pointerleave', () => {
    highlight(null);
    if (pointers.size) return;
    hoverX = hoverY = 0;
    schedule();
  });
  canvas.style.touchAction = 'none';
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && shot?.name && shouldDraw()) reset();
  });
  canvas.addEventListener('keydown', event => {
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    if (shot && shot.progress < 1) return;
    if (shot?.name === 'album') {
      if (event.key === 'Enter' || event.key === ' ') replayPin('album', hoveredSlide ?? 0);
      else if (event.key === 'Home') reset();
      else {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[event.key];
        if (!step) return;
        highlight(hoveredSlide === null ? 0 : (hoveredSlide + 15 + step) % 15);
      }
      event.preventDefault();
      return;
    }
    switch (event.key) {
      case 'ArrowLeft': orbit(wanted.yaw - 0.095, wanted.pitch); break;
      case 'ArrowRight': orbit(wanted.yaw + 0.095, wanted.pitch); break;
      case 'ArrowUp': orbit(wanted.yaw, wanted.pitch + 0.04); break;
      case 'ArrowDown': orbit(wanted.yaw, wanted.pitch - 0.04); break;
      case '+': case '=': zoomTo(wanted.zoom + 0.1); break;
      case '-': zoomTo(wanted.zoom - 0.1); break;
      case 'Home': reset(); break;
      default: return;
    }
    event.preventDefault();
  });
  canvas.addEventListener('wheel', event => {
    if (shot || event.ctrlKey || event.metaKey || !event.deltaY) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
    const next = clamp(wanted.zoom * Math.exp(-delta * 0.0014), minZoom, maxZoom);
    if (next === wanted.zoom) return;
    event.preventDefault();
    zoomTo(next);
  }, { passive: false });
  resetButton?.addEventListener('click', reset);
  for (const button of document.querySelectorAll('[data-room-home]')) {
    button.addEventListener('click', () => {
      if (document.documentElement.dataset.view === 'scene') reset();
    });
  }

  function setMotion(enabled) {
    sway = enabled;
    motionButton?.setAttribute('aria-pressed', String(sway));
    hoverX = hoverY = 0;
    schedule();
  }
  motionButton?.addEventListener('click', () => setMotion(!sway));
  setMotion(sway);
  for (const button of zoomButtons) {
    button.addEventListener('click', () => zoomTo(wanted.zoom + (button.dataset.roomZoom === 'in' ? 0.1 : -0.1)));
  }

  function applyEnvironment() {
    const nextNight = document.documentElement.dataset.light === 'night';
    if (night !== nextNight) {
      night = nextNight;
      model.setNight?.(night);
      for (const name of ['lamp', 'spot']) {
        byName.get(name)?.setAttribute('aria-pressed', String(model.lightStatus?.(name) ?? night));
      }
      renderer.shadowMap.needsUpdate = true;
    }
    if (document.documentElement.dataset.view === 'journal') {
      shot = null;
      updateZoomButtons();
      delete room.dataset.focus;
      highlight(null);
    }
    cameraDirty = true;
    schedule();
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    pinsAnchored = false;
    shot = null;
    updateZoomButtons();
    delete room.dataset.focus;
    highlight(null);
    delete room.dataset.roomReady;
    for (const location of locations) {
      for (const property of ['left', 'top', 'translate', 'visibility']) location.pin.style.removeProperty(property);
      location.x = location.y = NaN;
    }
    schedule();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    renderer.shadowMap.needsUpdate = true;
    scene.traverse(obj => { if (obj.isLight && obj.castShadow) obj.shadow.needsUpdate = true; });
    applyEnvironment();
  });
  new ResizeObserver(([entry]) => resize(entry)).observe(room);
  const pinObserver = new ResizeObserver(entries => {
    for (const entry of entries) {
      const location = locations.find(item => item.pin === entry.target);
      location.width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.target.offsetWidth;
      location.height = entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight;
    }
    cameraDirty = true;
    schedule();
  });
  for (const { pin } of locations) pinObserver.observe(pin);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(room);
  new MutationObserver(applyEnvironment).observe(document.documentElement,
    { attributes: true, attributeFilter: ['data-light', 'data-view'] });
  const dialogObserver = new MutationObserver(() => {
    if (shot?.name && shot.name !== 'album' && !document.querySelector('dialog[open]')) travel(null);
    schedule();
  });
  for (const dialog of document.querySelectorAll('dialog')) {
    dialogObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => setMotion(!reducedMotion.matches));
  model.onTexture(schedule);
  applyEnvironment();
}

const room = document.querySelector('[data-room]');
if (room) startRoom(room).catch(error => {
  // Keep the illustrated page and native links usable if WebGL or a texture is unavailable.
  console.warn('Cloudsdale is showing the illustrated view.', error);
});
