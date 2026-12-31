// Brand carousel arrows: scroll by most of a screen, grey out at either end,
// and disappear when every photo already fits
document.querySelectorAll('.gallery-heading + .gallery').forEach(gallery => {
  const buttons = gallery.previousElementSibling.querySelectorAll('button');
  const update = () => buttons.forEach(b => {
    const max = gallery.scrollWidth - gallery.clientWidth;
    b.hidden = max < 2;
    b.disabled = b.dataset.dir < 0 ? gallery.scrollLeft < 2 : gallery.scrollLeft > max - 2;
  });
  buttons.forEach(b => b.addEventListener('click', () =>
    gallery.scrollBy({ left: b.dataset.dir * gallery.clientWidth * 0.8 })));
  gallery.addEventListener('scroll', update);
  addEventListener('resize', update);
  update();
});

// Homepage carousel: drifts to one end, rests, then drifts back. Trackpads and
// fingers scroll it natively (no lag); the drift waits until a moment after you stop,
// then carries on the way you were going. A mouse can also drag it.
const CRUISE = 30;    // pixels per second
const REST = 1500;    // milliseconds to wait at each end
const START = 500;    // and before it first sets off
const IDLE = 900;     // how long it stays put after you stop scrolling or dragging it
document.querySelectorAll('.gallery[data-drift]').forEach(gallery => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let position = gallery.scrollLeft;
  let placed = position;   // where the script last left it
  let direction = 1;
  let waitUntil = Infinity;   // holds still until it has been seen
  new IntersectionObserver((entries, seen) => {
    if (!entries[0].isIntersecting) return;
    seen.disconnect();
    if (waitUntil === Infinity) waitUntil = performance.now() + START;
  }, { threshold: 0.5 }).observe(gallery);
  let userAt = -Infinity;  // when it was last moved by hand
  let touching = false;
  let pointer = null;      // the mouse dragging it
  let moved = 0;
  let last;

  const limit = () => gallery.scrollWidth - gallery.clientWidth;
  const move = x => {
    position = Math.max(0, Math.min(limit(), x));
    gallery.scrollLeft = position;
    placed = gallery.scrollLeft;
  };
  // after a move by hand: head that way, turning round at once if it's at an end
  const follow = dx => {
    if (dx) direction = Math.sign(dx);
    if (position >= limit() - 1) direction = -1;
    else if (position <= 1) direction = 1;
    waitUntil = 0;
  };

  gallery.addEventListener('wheel', e => {
    // the faint tail of a trackpad flick doesn't count: the drift takes over there
    if (Math.abs(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) >= 2) userAt = performance.now();
  }, { passive: true });
  gallery.addEventListener('touchstart', () => touching = true, { passive: true });
  ['touchend', 'touchcancel'].forEach(type => gallery.addEventListener(type, () => touching = false));
  gallery.addEventListener('scroll', () => {
    const x = gallery.scrollLeft, dx = x - placed;
    if (Math.abs(dx) < 1.5) return;   // the drift's own movement
    position = placed = x;
    userAt = performance.now();
    follow(dx);
  }, { passive: true });

  gallery.addEventListener('pointerdown', e => {
    moved = 0;
    if (e.button || e.pointerType !== 'mouse') return;
    pointer = { id: e.pointerId, x: e.clientX };
  });
  gallery.addEventListener('pointermove', e => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = pointer.x - e.clientX;
    if (moved < 4 && Math.abs(dx) < 4) return;          // still just a click
    if (moved < 4) gallery.setPointerCapture(e.pointerId);
    moved += Math.abs(dx);
    userAt = performance.now();
    pointer.x = e.clientX;
    move(position + dx);
    follow(dx);
  });
  const release = e => { if (pointer && e.pointerId === pointer.id) pointer = null; };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // a drag is not a click on the photo
  gallery.addEventListener('click', e => { if (moved >= 4) e.preventDefault(); moved = 0; }, true);
  gallery.addEventListener('dragstart', e => e.preventDefault());

  const step = now => {
    const elapsed = Math.min(now - (last ?? now), 100) / 1000;
    last = now;
    const keyboard = gallery.matches(':focus-visible') || gallery.querySelector(':focus-visible');
    const held = touching || pointer || now - userAt < IDLE;
    if (limit() > 1 && !keyboard && !held && now >= waitUntil) {
      move(position + direction * CRUISE * elapsed);
      if ((position >= limit() - 0.5 && direction > 0) || (position <= 0 && direction < 0)) {
        direction = -direction;
        waitUntil = now + REST;
      }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});
