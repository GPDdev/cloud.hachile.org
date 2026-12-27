const root = document.documentElement;
const viewButtons = document.querySelectorAll('[data-view-choice]');
const lightButton = document.querySelector('[data-light-switch]');
const roomModule = new URL('room/engine.js?v=atelier-3', document.currentScript.src);
let roomLoad;

function remembered(key) {
  try { return localStorage.getItem('cloudsdale-' + key); } catch { return null; }
}

function remember(key, value) {
  try { localStorage.setItem('cloudsdale-' + key, value); } catch { /* Private browsing */ }
}

function showView(value) {
  root.dataset.view = value === 'journal' ? 'journal' : 'scene';
  for (const button of viewButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.viewChoice === root.dataset.view));
  }
  if (root.dataset.view === 'scene' && !roomLoad) {
    roomLoad = import(roomModule.href).catch(() => { roomLoad = null; });
  }
}

function setLight(value) {
  lightButton.value = ['day','night'].includes(value) ? value : 'auto';
  const hour = new Date().getHours();
  const auto = hour < 6 || hour >= 18 ? 'night' : 'day';
  const mode = lightButton.value === 'auto' ? auto : lightButton.value;
  if (root.dataset.light !== mode) root.dataset.light = mode;
}
setInterval(() => setLight(lightButton.value), 60000);

const menu = document.querySelector('.menu');
const nav = document.querySelector('.nav');
const details = [...document.querySelectorAll('details')];
function toggleNav(open) {
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('expanded',open);
}
document.addEventListener('click',event=>{
  toggleNav(menu.contains(event.target) && !nav.classList.contains('expanded'));
  for(const item of details) if (!item.contains(event.target)) item.open = false;
  if (event.target.closest('[data-room-home]') && root.dataset.view === 'journal') {
    showView('scene');
    remember('view','scene');
  }
},true);
document.addEventListener('keydown',event=>{
  if (event.key !== 'Escape') return;
  toggleNav(false);
  for(const item of details) item.open=false;
});

showView(remembered('view'));
setLight(remembered('light'));
for (const button of viewButtons) {
  button.addEventListener('click', () => {
    showView(button.dataset.viewChoice);
    remember('view', root.dataset.view);
  });
}
lightButton.addEventListener('change', () => {
  setLight(lightButton.value);
  remember('light',lightButton.value);
});

for (const link of document.querySelectorAll('a[data-open]')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const dialog = document.getElementById(link.dataset.open);
    if (typeof dialog?.showModal !== 'function') return;
    event.preventDefault();
    if(dialog === album && link.dataset.slideIndex !== undefined) {
      turnPage(Number(link.dataset.slideIndex)-current);
    }
    dialog.showModal();
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

const album = document.getElementById('album');
const slides = [...album.querySelectorAll('[data-slide]')];
let current = 0;
function turnPage(step) {
  slides[current].hidden = true;
  current = (current + step + slides.length) % slides.length;
  slides[current].hidden = false;
  album.querySelector('output').textContent = (current + 1) + ' / ' + slides.length;
}
for (const button of album.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => turnPage(Number(button.dataset.step)));
}
album.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  turnPage(event.key === 'ArrowLeft' ? -1 : 1);
});
