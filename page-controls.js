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

// Load Web Analytics only on the hosted site. Project dialogs share the home URL.
if (location.hostname.endsWith('.vercel.app') && window === window.top) {
  const analytics = import('./assets/vendor/analytics.js').then(module => {
    module.inject({mode: 'production'});
    return module;
  }).catch(() => null);
  const cases = {rfq:'rfq-intelligence', shuttle:'vit-shuttle-tracker',
    dsa:'dsa-mapper', agent:'smart-college-assistant'};
  const projectPaths = new Map(Object.entries(cases).map(([key, slug]) => [key, '/projects/' + slug]));
  const outbound = new Map();
  for (const row of document.querySelectorAll('[data-repo]')) {
    const key = row.dataset.repo;
    projectPaths.set(key, '/open-source/' + key.toLowerCase());
    for (const link of row.querySelectorAll('a[href]')) {
      outbound.set(link.href, '/out/' + key.toLowerCase() + (link.classList.contains('oss-demo') ? '/demo' : '/github'));
    }
  }
  const view = path => {
    if (path) analytics.then(module => module?.pageview({path, route:path}));
  };
  window.portfolioView = key => view(projectPaths.get(key));
  // Distinguish outbound link opens from actual visits on the destination site.
  document.addEventListener('click', event => {
    if (!event.defaultPrevented) view(outbound.get(event.target.closest('a')?.href));
  });
}

// Count a visible production page load once. Opening a panel never adds a view.
if(location.hostname==='pvsl-portfolio.vercel.app' && window===window.top){
  function countLoad(){
    if(document.visibilityState!=='visible')return;
    document.removeEventListener('visibilitychange',countLoad);
    window.portfolioLoad=fetch('/api/views',{method:'POST',headers:{'X-Portfolio-Load':'1'},keepalive:true}).catch(()=>null);
  }
  document.addEventListener('visibilitychange',countLoad);
  countLoad();
}
