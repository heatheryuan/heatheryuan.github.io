// Carousel arrows: scroll by most of a screen, grey out at either end,
// and disappear when every photo already fits
document.querySelectorAll('.gallery').forEach(gallery => {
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
