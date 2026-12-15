// A page-level shortcut preference. Public assets remain accessible to browsers.
(() => {
  document.addEventListener('contextmenu', event => {
    if (event.target.closest?.('input, textarea, [contenteditable="true"]')) return;
    event.preventDefault();
  });
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    const inspect = ((event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey)) &&
      ['i', 'j', 'c'].includes(key);
    const source = (event.ctrlKey || (event.metaKey && event.altKey)) && key === 'u';
    if (key === 'f12' || inspect || source) event.preventDefault();
  }, {capture: true});
})();
