// Light or dark: follows the device until the corner button is used, then remembers the choice.
// Loaded in <head> so the page never flashes the wrong colours.
(() => {
  const root = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
  let button;
  const show = theme => {
    root.dataset.theme = theme;
    button?.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  };
  const apply = () => show(saved() || (device.matches ? 'dark' : 'light'));
  apply();
  device.addEventListener('change', apply);
  addEventListener('pageshow', apply);   // coming back with the back button

  const FADE = 700;                       // each fade's own length
  const fadeIn = (el, delay) =>           // from nothing to however visible it normally is
    el.animate([{ opacity: 0, offset: 0 }], { duration: FADE, delay, easing: 'ease-out', fill: 'backwards' }).finished;

  // The page content in sections: the banner, the greeting, then each heading with what's under it.
  const sections = () => {
    const found = [];
    let open = null;
    const sort = el => {
      for (const child of el.children) {
        if (child.matches('header')) {                  // banner, then the greeting
          for (const part of child.children) found.push(open = [part]);
        } else if (child.matches('section, article')) {  // one turn per heading inside
          open = null;
          sort(child);
          open = null;
        } else if (!open || child.matches('h1, h2, h3, h4:not(.intro), .gallery')) {
          found.push(open = [child]);
        } else {
          open.push(child);
        }
      }
    };
    sort(document.querySelector('body > main'));
    return [...found, ...[...document.querySelectorAll('body > footer')].map(el => [el])];
  };

  // The page content, section by section, starting after `start` ms.
  const arrive = start => {
    const all = [];

    // sections below the screen all share the last turn
    const content = sections().map(parts => ({ parts, top: Math.min(Math.round(parts[0].getBoundingClientRect().top), innerHeight) }));
    const turns = [...new Set(content.map(c => c.top))].sort((a, b) => a - b);
    for (const { parts, top } of content) all.push(...parts.map(el => fadeIn(el, start + turns.indexOf(top) * 180)));
    return Promise.all(all);
  };

  // first the new background spreads out from the button, then the page comes in on top of it
  let changing = false;
  const change = async theme => {
    changing = true;
    const wash = document.createElement('div');
    wash.className = `wash ${theme}`;
    wash.setAttribute('aria-hidden', 'true');
    document.body.append(wash);
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    // big enough that the solid middle of the blot (see styles.css) reaches the farthest corner
    const size = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 4;
    try {
      wash.animate(
        { maskSize: ['0px 0px', `${size}px ${size}px`],
          maskPosition: [`${x}px ${y}px`, `${x - size / 2}px ${y - size / 2}px`] },
        { duration: 1100, easing: 'ease-in-out', fill: 'forwards' });
      // The name and tabs don't wait for the spread to finish: copies of both, in the new colours,
      // fade in on top together, and the real ones take their place when the colours switch.
      const wait = ms => new Promise(done => setTimeout(done, ms));
      await wait(700);
      const originals = [...document.querySelectorAll('body > .site-name, body > nav')];
      const arriving = originals.map(el => {
        const spot = el.getBoundingClientRect();
        const copy = el.cloneNode(true);
        copy.classList.add('arriving', theme);
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        Object.assign(copy.style, { left: `${spot.left + scrollX}px`, top: `${spot.top + scrollY}px`,
          width: `${spot.width}px`, height: `${spot.height}px` });
        document.body.append(copy);
        // the name as one piece, the tabs one after another
        const parts = copy.matches('nav') ? [...copy.children] : [copy];
        return { el, copy, done: Promise.all(parts.map((part, i) => fadeIn(part, i * 70))) };
      });
      await wait(250);
      originals.forEach(el => el.style.visibility = 'hidden');
      show(theme);
      const content = arrive(170);    // as the last tab starts, so the two overlap
      wash.remove();   // same colour as the page now, so this doesn't show
      await Promise.all(arriving.map(async ({ el, copy, done }) => {
        await done;
        el.style.removeProperty('visibility');
        copy.remove();
      }));
      await content;
    } finally {
      show(theme);
      wash.remove();
      changing = false;
    }
  };

  addEventListener('DOMContentLoaded', () => {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme';
    button.innerHTML =
      '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/></svg>' +
      '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/></svg>';
    button.addEventListener('click', () => {
      if (changing) return;
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', theme); } catch {}
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show(theme);
      change(theme);
    });
    document.body.append(button);
    apply();
  });
})();
