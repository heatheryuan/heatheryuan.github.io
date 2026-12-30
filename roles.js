// Homepage: flip through the roles one at a time, and wave on tap
const roles = document.querySelectorAll('.roles > span');
if (roles.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let current = 0;
  setInterval(() => {
    roles[current].className = 'out';
    current = (current + 1) % roles.length;
    roles[current].className = 'on';
    const previous = (current + roles.length - 1) % roles.length;
    setTimeout(() => roles[previous].className = '', 500);
  }, 3000);
}

const wave = document.querySelector('.wave-emoji');
if (wave) {
  wave.addEventListener('click', () => {
    wave.classList.remove('waving');
    void wave.offsetWidth; // restart the animation
    wave.classList.add('waving');
  });
  wave.addEventListener('animationend', () => wave.classList.remove('waving'));
}
