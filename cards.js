// Headshot, resume and comp card. With a mouse, clicking the picture downloads the file
// (the card says so on hover). On phones the picture just opens it, and there is a
// separate "download" link underneath.
if (matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.card').forEach(card => {
    card.querySelector('.page').href = card.querySelector('.download').href;
  });
}
