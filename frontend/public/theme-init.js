// Runs before the app renders so the page never flashes the wrong theme.
// Kept as an external file because the Content-Security-Policy forbids inline scripts.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('qa-theme');
  } catch (e) {
    /* storage blocked: fall back to system preference */
  }
  var dark = theme ? theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (dark) document.documentElement.classList.add('dark');
})();
