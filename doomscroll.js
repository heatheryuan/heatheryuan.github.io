// A vertical feed of the reels listed in doomscroll-videos.js. Only the current video
// and its neighbours are loaded; the rest are let go and show their cover. Holding on
// to more stalls the browser after a handful of videos.
const feed = document.querySelector('.feed');
const main = document.querySelector('main');
const grid = document.querySelector('.grid-popup');
const tiles = grid.querySelector('.tiles');
const GRID = 'M2 2h5.25v5.25H2zM8.75 2H14v5.25H8.75zM2 8.75h5.25V14H2zM8.75 8.75H14V14H8.75z';
const steps = document.querySelectorAll('.feed-buttons [data-step]');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon = (path, name = '') => `<svg class="${name}" viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const SPEAKER = 'M2 6h3l3-3v10L5 10H2z';
let current = -1;
let sound = false;  // browsers only allow sound after a tap

const clips = REELS.map(({ file, title, url }, i) => {
  const el = document.createElement('section');
  el.className = 'clip';
  el.innerHTML = `
    <video poster="reels/${file}.jpg" preload="none" loop muted playsinline></video>
    <button type="button" class="tap" aria-label="Play or pause">${icon('M4 2.5v11l9-5.5z')}</button>
    <button type="button" class="all" aria-label="See all videos">${icon(GRID, 'solid')}</button>
    <div class="side">
      <button type="button" class="sound" aria-label="Sound on or off">${icon(SPEAKER + 'M10.5 6l4 4M14.5 6l-4 4', 'off')}${icon(SPEAKER + 'M10.5 6a3 3 0 0 1 0 4M12.5 4a6 6 0 0 1 0 8', 'on')}</button>
    </div>
    <a class="out" target="_blank" href="${url}" aria-label="Open on ${url.includes('youtube') ? 'YouTube' : 'TikTok'}">${icon('M4.5 11.5l7-7M5.5 4.5h6v6')}</a>
    <div class="progress"></div>`;
  el.setAttribute('aria-label', title);
  const video = el.querySelector('video');
  const bar = el.querySelector('.progress');
  video.addEventListener('timeupdate', () => bar.style.transform = `scaleX(${video.currentTime / video.duration || 0})`);
  video.addEventListener('play', () => el.classList.remove('paused'));
  el.querySelector('.tap').addEventListener('click', () => toggle(i));
  el.querySelector('.all').addEventListener('click', openGrid);
  el.querySelector('.sound').addEventListener('click', () => setSound(!sound));

  const tile = document.createElement('button');
  tile.type = 'button';
  tile.innerHTML = `<img src="reels/${file}-thumb.jpg" alt="" width="400" height="711" loading="lazy"><span></span>`;
  tile.querySelector('span').textContent = title;
  tile.addEventListener('click', () => {
    grid.close();
    feed.scrollTo({ top: i * feed.clientHeight, behavior: 'instant' });
    goTo(i);
  });
  tiles.append(tile);
  return { el, video, tile, bar, src: `reels/${file}.mp4` };
});
feed.append(...clips.map(c => c.el));

function play({ el, video }) {
  video.muted = !sound;
  video.play().catch(error => {
    if (error.name !== 'NotAllowedError') return;    // e.g. scrolled on before it started
    if (sound) { setSound(false); video.play().catch(() => el.classList.add('paused')); }
    else el.classList.add('paused');
  });
}

function pause({ el, video }) {
  video.pause();
  el.classList.add('paused');
}

const toggle = i => clips[i].video.paused ? play(clips[i]) : pause(clips[i]);

function setSound(on) {
  sound = on;
  feed.classList.toggle('sound-on', on);
  if (clips[current]) clips[current].video.muted = !on;
}

function goTo(i) {
  if (i === current) return;
  if (clips[current]) clips[current].video.pause();
  current = i;
  clips.forEach(({ video, el, tile, bar, src }, n) => {
    if (n !== i) { el.classList.remove('paused'); bar.style.transform = ''; }
    if (Math.abs(n - i) <= 1) {
      if (!video.getAttribute('src')) { video.preload = 'auto'; video.src = src; }
      else if (n !== i && video.currentTime) video.currentTime = 0;
    } else if (video.getAttribute('src')) {
      video.removeAttribute('src');
      video.preload = 'none';
      video.load();   // drops the download and the decoded video
    }
    n === i ? tile.setAttribute('aria-current', 'true') : tile.removeAttribute('aria-current');
  });
  steps[0].disabled = i === 0;
  steps[1].disabled = i === clips.length - 1;
  if (!grid.open) play(clips[i]);
}

function openGrid() {
  clips[current]?.video.pause();
  grid.showModal();
  clips[current]?.tile.scrollIntoView({ block: 'center' });
}
grid.addEventListener('close', () => { if (clips[current]) play(clips[current]); });
grid.querySelector('.close').addEventListener('click', () => grid.close());
grid.addEventListener('click', e => { if (e.target === grid) grid.close(); });  // the dimmed edge

const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) goTo(clips.findIndex(c => c.el === entry.target));
}), { root: feed, threshold: 0.6 });
clips.forEach(c => watcher.observe(c.el));

const step = by => feed.scrollBy({ top: by * feed.clientHeight, behavior: calm ? 'auto' : 'smooth' });
steps.forEach(b => b.addEventListener('click', () => step(Number(b.dataset.step))));

// Mouse wheel or trackpad: one video per flick, ignoring the momentum that follows
let lastWheel = 0, lastSize = 0, lastStep = 0;
main.addEventListener('wheel', e => {
  if (e.ctrlKey || grid.open) return;
  e.preventDefault();
  const now = performance.now(), size = Math.abs(e.deltaY);
  const newFlick = now - lastWheel > 150 || size > lastSize * 1.5 + 10;
  if (size > 3 && newFlick && now - lastStep > 500) {
    lastStep = now;
    step(Math.sign(e.deltaY));
  }
  lastWheel = now;
  lastSize = size;
}, { passive: false });

addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || grid.open) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') step(e.key === 'ArrowDown' ? 1 : -1);
  else if (e.key === 'm') setSound(!sound);
  else if (e.key === ' ' && !e.target.closest('button, a') && current >= 0) toggle(current);
  else return;
  e.preventDefault();
});

document.addEventListener('visibilitychange', () => {
  if (!clips[current] || grid.open) return;
  if (document.hidden) clips[current].video.pause();
  else if (!clips[current].el.classList.contains('paused')) play(clips[current]);
});
