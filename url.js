// Old bookmarks and shared links may end in .html: tidy the address bar without reloading.
if (location.protocol !== 'file:' && location.pathname.endsWith('.html')) {
  history.replaceState(null, '', location.pathname.replace(/(index)?\.html$/, '') + location.search + location.hash);
}
