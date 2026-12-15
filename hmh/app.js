'use strict';

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const icon = (button, name) => button.querySelector('use').setAttribute('href', '#' + name);
const nav = one('#nav');
const menu = one('.hamburger');
function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  icon(menu, open ? 'close' : 'menu');
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
window.matchMedia('(max-width:760px)').addEventListener('change', () => showMenu(false));

const gallery = one('#gallery');
const demo = one('#demo');
const dialog = one('#film');
const film = dialog.querySelector('video');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const videos = all('main video');
const visible = new Set();
const preferences = new Map();

// Keep user pauses across task changes, viewport exits and modal playback.
function syncClips() {
  for (const video of videos) {
    const wantsPlay = preferences.get(video) ?? !reduce.matches;
    if (wantsPlay && visible.has(video) && !document.hidden && !dialog.open && !video.closest('[hidden]')) {
      if (video.paused) video.play().catch(() => {});
    } else if (!video.paused) video.pause();
  }
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting && entry.intersectionRatio >= 0.2) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  syncClips();
}, {threshold:[0, 0.2]});
for (const video of videos) {
  const button = video.closest('.viewport, .player').querySelector('.playback');
  const label = button.getAttribute('aria-label').slice(5);
  function toggle() {
    preferences.set(video, video.paused);
    syncClips();
  }
  function update() {
    icon(button, video.paused ? 'play' : 'pause');
    button.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + label);
  }
  button.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  for (const type of ['play', 'pause', 'emptied']) video.addEventListener(type, update);
  observer.observe(video);
}
document.addEventListener('visibilitychange', syncClips);
reduce.addEventListener('change', syncClips);
one('#watch').addEventListener('click', event => {
  if (!dialog.showModal) return;
  event.preventDefault();
  dialog.showModal();
  syncClips();
  film.play().catch(() => {});
});
dialog.addEventListener('close', () => {
  film.pause();
  syncClips();
});
one('#dismiss').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

demo.controls = false;
one('.controls').hidden = false;
const captions = {
  mop: one('#detail').textContent,
  case: 'Follow the handle as the case swings beside the moving leg.',
  box: 'Watch how both hands support the carton while the legs straighten.',
  chair: 'Follow the hands along the backrest as the chair moves into place.',
  bottle: 'Watch the fingers close around the bottle and lift it from the surface.'
};
const seek = one('.controls input');
const speed = one('#speed');
const rates = [1, 0.5, 0.25, 2];
let rate = 0;
const clock = t => '0:' + String(Math.floor(t)).padStart(2, '0');
function updateTime() {
  const duration = demo.duration || 0;
  seek.value = duration ? Math.round(1000 * demo.currentTime / duration) : 0;
  seek.style.setProperty('--progress', seek.value / 10 + '%');
  const time = clock(demo.currentTime) + ' / ' + clock(duration);
  one('#timing').textContent = time;
  seek.setAttribute('aria-valuetext', time);
}
for (const type of ['loadedmetadata', 'timeupdate', 'emptied']) demo.addEventListener(type, updateTime);
seek.addEventListener('input', () => {
  if (demo.duration) {
    demo.currentTime = demo.duration * seek.value / 1000;
    updateTime();
  } else demo.preload = 'auto';
});
speed.addEventListener('click', () => {
  rate = (rate + 1) % rates.length;
  demo.defaultPlaybackRate = demo.playbackRate = rates[rate];
  speed.textContent = rates[rate] + '×';
  speed.setAttribute('aria-label', 'Playback speed ' + speed.textContent);
});
function choose(group, selected) {
  all(group).forEach(button => button.setAttribute('aria-pressed', button === selected));
}
for (const button of all('.tasks button')) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const id = button.dataset.id;
    choose('.tasks button', button);
    one('#detail').textContent = captions[id];
    demo.setAttribute('aria-label', button.textContent + ' comparison, slow motion');
    demo.poster = 'media/' + id + '.webp';
    demo.src = 'media/' + id + '.mp4';
    demo.preload = 'auto';
    demo.load();
    syncClips();
  });
}

const wide = one('#wide');
function expanded() {
  return gallery === document.fullscreenElement || gallery.classList.contains('expanded');
}
function updateWide() {
  wide.setAttribute('aria-label', expanded() ? 'Exit expanded view' : 'Expand demo');
  icon(wide, expanded() ? 'close' : 'expand');
}
wide.addEventListener('click', async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (gallery.classList.contains('expanded')) gallery.classList.remove('expanded');
  else {
    try { await gallery.requestFullscreen(); }
    catch { gallery.classList.add('expanded'); }
  }
  updateWide();
});
document.addEventListener('fullscreenchange', updateWide);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (gallery.classList.contains('expanded')) {
    gallery.classList.remove('expanded');
    updateWide();
    wide.focus();
  }
  if (nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});

const panels = all('.method-list details');
const illustrations = all('.method-view figure');
panels.forEach((panel, index) => {
  panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    panels.forEach(other => { if (other !== panel) other.open = false; });
    illustrations.forEach((figure, i) => { figure.hidden = i !== index; });
    syncClips();
  });
});
const split = one('.compare input');
split.addEventListener('input', () => {
  split.parentElement.style.setProperty('--split', split.value + '%');
});

const bars = all('#bars li');
const total = one('#metricTotal');
const nameLabel = one('#metricName');
const note = one('#metricNote');
const results = [
  [total.firstChild.data, nameLabel.textContent, note.textContent,
   bars.map(row => parseFloat(row.querySelector('b').textContent))],
  ['73.6', 'Contact-safe tracking',
   'In 73.6% of all trials, the humanoid tracked the reference without lower-body contact with the object.',
   [72.2, 88.3, 71.6, 98.9, 33.4, 64.3]],
  ['46.3', 'Stable, contact-safe tracking',
   'These trials also met the pelvis posture criterion, with stance tilt at most 8° and mean foot slip at most 12 cm/s.',
   [32.3, 44.4, 47.3, 83.8, 11.6, 54.2]]
];
all('.metrics button').forEach((button, index) => {
  button.addEventListener('click', () => {
    choose('.metrics button', button);
    const [percent, name, explanation, values] = results[index];
    total.firstChild.data = percent;
    nameLabel.textContent = name;
    note.textContent = explanation;
    bars.forEach((row, i) => {
      row.querySelector('i').style.setProperty('--percent', values[i] + '%');
      row.querySelector('b').textContent = values[i].toFixed(1) + '%';
    });
  });
});
const copy = one('#copy');
let reset;
copy.addEventListener('click', async () => {
  const bib = one('#bib');
  let done = false;
  try {
    await navigator.clipboard.writeText(bib.textContent);
    done = true;
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(bib);
    try { done = document.execCommand('copy'); } catch {}
    if (done) selection.removeAllRanges();
  }
  icon(copy, done ? 'check' : 'icon-copy');
  copy.querySelector('span').textContent = done ? 'Copied!' : 'Text selected';
  one('#copyStatus').textContent = done ? 'BibTeX copied' : 'Use your copy shortcut to copy the selected citation.';
  clearTimeout(reset);
  reset = setTimeout(() => {
    icon(copy, 'icon-copy');
    copy.querySelector('span').textContent = 'Copy BibTeX';
    one('#copyStatus').textContent = '';
  }, 2200);
});
