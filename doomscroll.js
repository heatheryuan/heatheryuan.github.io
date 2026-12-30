// A vertical feed of TikTok videos. Only the current video and the next one are
// loaded; the rest are cover images until you reach them. The address decides which
// series is showing: doomscroll.html is everything, doomscroll.html#baking is one series.
const PLAYER = 'https://www.tiktok.com';
const main = document.querySelector('main');
const tabs = document.querySelector('.tabs');
const feed = document.querySelector('.feed');
const list = document.querySelector('.list');
const listButton = document.querySelector('.list-button');
const steps = document.querySelectorAll('.feed-buttons button');
const icon = (path, name = '') => `<svg class="${name}" viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const SPEAKER = 'M2 6h3l3-3v10L5 10H2z';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let clips = [];
let current = -1;
let sound = false;  // browsers only allow sound after a tap

function makeClip({ id, date, caption }) {
  const el = document.createElement('section');
  el.className = 'clip';
  const day = new Date(date + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  el.innerHTML = `
    <button type="button" class="tap" aria-label="Play or pause">${icon('M4 2.5v11l9-5.5z')}<span class="oops">TikTok didn't load this one. tap to try again</span></button>
    <div class="info"><p class="caption"></p><time datetime="${date}">${day}</time></div>
    <div class="side">
      <button type="button" class="sound" aria-label="Sound on or off">${icon(SPEAKER + 'M10.5 6l4 4M14.5 6l-4 4', 'off')}${icon(SPEAKER + 'M10.5 6a3 3 0 0 1 0 4M12.5 4a6 6 0 0 1 0 8', 'on')}</button>
      <a target="_blank" href="https://www.tiktok.com/@heatheryuann/video/${id}" aria-label="Open on TikTok">${icon('M4 12 12 4M5.5 4H12v6.5')}</a>
    </div>
    <button type="button" class="unmute">tap for sound</button>
    <div class="progress"></div>`;
  const text = el.querySelector('.caption');
  text.textContent = caption;
  text.addEventListener('click', () => text.classList.toggle('open'));
  const clip = { id, el, frame: null, ready: false, playing: false, wanted: false, bar: el.querySelector('.progress') };
  el.querySelector('.tap').addEventListener('click', () => clip.playing ? pause(clip) : play(clip));
  el.querySelector('.sound').addEventListener('click', () => setSound(!sound));
  el.querySelector('.unmute').addEventListener('click', () => setSound(true));
  return clip;
}

const end = document.createElement('section');
end.className = 'clip end';
end.innerHTML = '<p>you made it to the end!</p><button type="button">back to the top</button>';
end.querySelector('button').addEventListener('click', () => feed.scrollTo({ top: 0 }));

function send(clip, type, value) {
  if (clip.ready) clip.frame.contentWindow.postMessage({ type, value, 'x-tiktok-player': true }, PLAYER);
}

const cover = clip => `url("images/tiktok/${clip.id}.jpg")`;

function load(clip) {
  clip.el.style.backgroundImage = cover(clip);
  if (clip.frame) return;
  const frame = document.createElement('iframe');
  frame.title = 'TikTok video';
  frame.tabIndex = -1;
  frame.allow = 'autoplay; encrypted-media';
  frame.src = `${PLAYER}/player/v1/${clip.id}?autoplay=0&muted=1&loop=1&rel=0&controls=0&progress_bar=0&play_button=0&volume_control=0&fullscreen_button=0&timestamp=0&music_info=0&description=0&native_context_menu=0`;
  clip.frame = frame;
  clip.el.prepend(frame);
}

function unload(clip) {
  if (!clip.frame) return;
  clip.frame.remove();
  Object.assign(clip, { frame: null, ready: false, playing: false, wanted: false, failed: false });
  clip.el.classList.remove('started', 'paused', 'failed');
  clip.bar.style.transform = '';
}

function play(clip) {
  if (clip.failed) { unload(clip); load(clip); }
  clip.wanted = true;
  clip.el.classList.remove('paused');
  send(clip, sound ? 'unMute' : 'mute');
  send(clip, 'play');
  // if the browser refuses to start with sound, start without it
  if (sound && clip.ready) setTimeout(() => {
    if (clip === clips[current] && clip.wanted && !clip.playing && !clip.failed) {
      setSound(false);
      feed.classList.remove('sound-chosen');
      send(clip, 'play');
    }
  }, 2500);
}

function pause(clip) {
  clip.wanted = false;
  send(clip, 'pause');
  if (clip === clips[current] && !clip.failed) clip.el.classList.add('paused');
}

function setSound(on) {
  sound = on;
  feed.classList.toggle('sound-on', on);
  feed.classList.add('sound-chosen');
  const clip = clips[current];
  if (clip) send(clip, on ? 'unMute' : 'mute');
}

function goTo(i) {
  if (i === current) return;
  if (clips[current]) pause(clips[current]);
  current = i;
  clips.forEach((clip, n) => { if (n < i - 1 || n > i + 1) unload(clip); });
  [...list.children].forEach((item, n) => n === i ? item.setAttribute('aria-current', 'true') : item.removeAttribute('aria-current'));
  const item = list.children[i];
  if (item) list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  steps[0].disabled = i === 0;
  steps[1].disabled = i === clips.length;
  if (!clips[i]) return;
  load(clips[i]);
  if (clips[i + 1]) clips[i + 1].el.style.backgroundImage = cover(clips[i + 1]);
  play(clips[i]);
}

const step = by => feed.scrollBy({ top: by * feed.clientHeight, behavior: calm ? 'auto' : 'smooth' });

// Messages from the TikTok players
addEventListener('message', e => {
  if (e.origin !== PLAYER || !e.data || !e.data['x-tiktok-player']) return;
  const clip = clips.find(c => c.frame && c.frame.contentWindow === e.source);
  if (!clip) return;
  const { type, value } = e.data;
  if (type === 'onPlayerReady') {
    clip.ready = true;
    if (clip.wanted) play(clip);
  } else if (type === 'onPlayerError') {
    clip.failed = true;
    clip.el.classList.remove('paused');
    clip.el.classList.add('failed');
  } else if (type === 'onStateChange') {
    clip.playing = value === 1;
    if (value === 1) {
      clip.el.classList.add('started');
      if (!clip.wanted) send(clip, 'pause');
      else if (clip === clips[current] && clips[current + 1]) load(clips[current + 1]);  // get the next one ready
    }
  } else if (type === 'onCurrentTime' && value.duration) {
    clip.bar.style.transform = `scaleX(${value.currentTime / value.duration})`;
  }
});

const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
  const i = [...feed.children].indexOf(entry.target);
  if (entry.isIntersecting && i >= 0) goTo(i);
}), { root: feed, threshold: 0.6 });

// Tabs and the list of videos in a series
if (SHOW_SERIES) tabs.innerHTML = '<a href="#">for you</a>' + SERIES.map(s => `<a href="#${s.id}">${s.name}</a>`).join('');

function openList(open) {
  main.classList.toggle('list-open', open);
  listButton.setAttribute('aria-expanded', open);
  listButton.textContent = open ? 'close' : `all ${clips.length} videos`;
}

function showSeries() {
  const series = SHOW_SERIES && SERIES.find(s => s.id === location.hash.slice(1));
  const videos = series ? VIDEOS.filter(v => v.series === series.id) : VIDEOS;
  if (series && series.oldest) videos.sort((a, b) => a.date < b.date ? -1 : 1);

  watcher.disconnect();
  clips.forEach(unload);
  current = -1;
  clips = videos.map(makeClip);
  feed.replaceChildren(...clips.map(c => c.el), end);
  feed.scrollTop = 0;

  main.classList.toggle('has-list', Boolean(series));
  list.replaceChildren(...(series ? videos : []).map((v, i) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.innerHTML = `<img src="images/tiktok/${v.id}.jpg" alt="" width="400" height="711" loading="lazy"><span></span>`;
    item.querySelector('span').textContent = v.title;
    item.addEventListener('click', () => {
      openList(false);
      feed.scrollTo({ top: i * feed.clientHeight, behavior: 'instant' });
    });
    return item;
  }));
  openList(false);

  [...tabs.children].forEach(tab => {
    const selected = tab.getAttribute('href') === '#' + (series ? series.id : '');
    if (selected) {
      tab.setAttribute('aria-current', 'true');
      tabs.scrollLeft = tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2;
    } else tab.removeAttribute('aria-current');
  });

  [...feed.children].forEach(el => watcher.observe(el));
}

listButton.addEventListener('click', () => openList(!main.classList.contains('list-open')));
addEventListener('hashchange', showSeries);
showSeries();

steps.forEach(b => b.addEventListener('click', () => step(Number(b.dataset.step))));

// Mouse wheel or trackpad: one video per flick, ignoring the momentum that follows
let lastWheel = 0, lastSize = 0, lastStep = 0;
main.addEventListener('wheel', e => {
  if (e.ctrlKey || e.target.closest('.caption.open, .list, .tabs')) return;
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
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') step(e.key === 'ArrowDown' ? 1 : -1);
  else if (e.key === 'Escape') openList(false);
  else if (e.key === 'm') setSound(!sound);
  else if (e.key === ' ' && !e.target.closest('button, a') && clips[current]) clips[current].playing ? pause(clips[current]) : play(clips[current]);
  else return;
  e.preventDefault();
});

document.addEventListener('visibilitychange', () => {
  const clip = clips[current];
  if (!clip) return;
  if (document.hidden) send(clip, 'pause');
  else if (clip.wanted) play(clip);
});
