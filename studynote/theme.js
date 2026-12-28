/* A shared, persistent light/dark theme for all Study Notes pages. */
(function () {
  'use strict';
  const key = 'studynote-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  let preference = null;
  try { const stored = localStorage.getItem(key); if (stored === 'light' || stored === 'dark') preference = stored; } catch (_) {}
  let toggle = null;
  const icons = {
    moon: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.9 13.4A9 9 0 0 1 10.6 3.1 9 9 0 1 0 20.9 13.4Z"/></svg>',
    sun: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>'
  };
  function apply() {
    const theme = preference || (system.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    if (toggle) {
      const next = theme === 'dark' ? 'Light' : 'Dark';
      toggle.innerHTML = (theme === 'dark' ? icons.sun : icons.moon) + '<span>' + next + ' mode</span>';
      toggle.setAttribute('aria-label', 'Switch to ' + next.toLowerCase() + ' mode');
      toggle.title = 'Switch to ' + next.toLowerCase() + ' mode';
    }
  }
  apply();
  function init() {
    const header = document.querySelector('.header-inner');
    if (!header || document.querySelector('.theme-toggle')) return;
    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'theme-toggle';
    toggle.addEventListener('click', function () {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, preference); } catch (_) {}
      apply();
    });
    header.appendChild(toggle);
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  if (system.addEventListener) system.addEventListener('change', apply);
  else if (system.addListener) system.addListener(apply);
  window.addEventListener('storage', function (event) {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
    apply();
  });
})();
