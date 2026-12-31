// The doomscroll tab is a mangled version of its own letters. It straightens out,
// one letter at a time, while you hover or focus it, and tangles up again when you
// leave. On the doomscroll page itself it stays straight.
(() => {
  const link = document.querySelector('body > nav a[href="doomscroll.html"]');
  if (!link) return;
  const word = link.querySelector('.scratch');

  // turn (deg), lean (deg), width, height, drop (em) for each letter of "doomscroll"
  const mess = [
    [-38,  30, 1.4, 0.55,  0.02], [ 46, -20, 0.8, 0.75, -0.03], [-52,  10, 1.3, 0.55,  0.03],
    [ 24,  42, 0.8, 0.8,  -0.01], [ 62, -28, 1.2, 0.55,  0.02], [-40,  36, 1.4, 0.7,  -0.03],
    [ 48,  18, 0.9, 0.55,  0.03], [-56, -32, 1.2, 0.6,  -0.02], [ 58,  24, 1.3, 0.4,   0.01],
    [-62, -18, 1.3, 0.45,  0.02]];
  const text = word.textContent;
  link.setAttribute('aria-label', text);
  word.textContent = '';
  [...text].forEach((letter, i) => {
    const span = document.createElement('span');
    const [turn, lean, wide, tall, drop] = mess[i % mess.length];
    span.textContent = letter;
    span.style.cssText = `--turn:${turn}deg;--lean:${lean}deg;--wide:${wide};--tall:${tall};` +
      `--drop:${drop}em;--pull:${-0.08 - i * 0.09}em`;
    word.append(span);
  });

  if (link.hasAttribute('aria-current')) {   // you're in: it stays straight
    [...word.children].forEach(letter => letter.classList.add('straight'));
    sessionStorage.setItem('was-doomscrolling', '1');   // so the next page can tangle it up
    return;
  }

  // a ripple that bends the strokes themselves, dropped from each letter as it unravels
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" aria-hidden="true" style="position:absolute">
    <filter id="bend" x="-30%" y="-60%" width="160%" height="220%">
      <feTurbulence type="turbulence" baseFrequency="0.07" numOctaves="1" seed="4" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G"/>
    </filter></svg>`);
  const letters = [...word.children];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const EACH = still.matches ? 0 : 75;   // ms from one letter snapping to the next
  let timers = [];
  let open = false;
  // unravels left to right, one letter at a time; tangles back up all together
  const set = straight => {
    if (straight === open) return;
    open = straight;
    timers.forEach(clearTimeout);
    word.classList.toggle('tangling', !straight);
    if (straight) word.classList.remove('done');
    timers = letters.map((letter, i) => setTimeout(() => {
      letter.classList.toggle('straight', straight);
      // the underline waits until the last letter has landed
      if (straight && i === letters.length - 1) word.classList.add('done');
    }, straight ? i * EACH : 0));   // tangling up: every letter at once
  };
  word.classList.add('messy');

  // just left the doomscroll page: arrive straight, then tangle up as if you had moved away
  const back = sessionStorage.getItem('was-doomscrolling');
  sessionStorage.removeItem('was-doomscrolling');
  if (back) {
    open = true;
    letters.forEach(letter => letter.classList.add('straight'));
    word.classList.add('done');
  }
  const tangle = then => requestAnimationFrame(() => requestAnimationFrame(() => { then(); }));

  // phones have no hover, so there it sorts itself out after a moment and stays
  if (matchMedia('(hover: none)').matches) {
    if (back) tangle(() => set(false));
    setTimeout(() => set(true), back ? 2000 : 1500);
    return;
  }
  let clicked = false;   // on the way in: don't tangle up while the page loads
  const leave = () => { if (!clicked && !link.matches(':hover, :focus-visible')) set(false); };
  const enter = () => set(true);
  link.addEventListener('mouseenter', enter);
  link.addEventListener('focus', enter);
  link.addEventListener('mouseleave', leave);
  link.addEventListener('blur', leave);
  link.addEventListener('click', e => { clicked = !(e.metaKey || e.ctrlKey || e.shiftKey); });
  // coming back with the browser's back button
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    clicked = false;
    sessionStorage.removeItem('was-doomscrolling');
    tangle(leave);
  });
  if (back) tangle(leave);
})();
