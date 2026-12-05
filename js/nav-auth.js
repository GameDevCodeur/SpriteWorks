/* Favicon commun : résout l'icône depuis l'emplacement réel de ce script.
   Fonctionne aussi dans les pages profondes et lors d'un déploiement en sous-dossier. */
(function () {
  'use strict';
  var script = document.currentScript;
  var iconHref = script && script.src
    ? new URL('../favicon.ico', script.src).href
    : new URL('/favicon.ico', window.location.href).href;
  var icon = document.querySelector('link[rel~="icon"]');
  if (!icon) {
    icon = document.createElement('link');
    icon.rel = 'icon';
    document.head.appendChild(icon);
  }
  icon.type = 'image/x-icon';
  icon.href = iconHref;
})();

/* SpriteWorks — lien Connexion / Déconnexion dans la navigation.
   Chargé sur toutes les pages. Lit la session Supabase enregistrée dans le
   navigateur, sans charger la bibliothèque tant qu'on ne clique pas. */
/* Menu repliable sur mobile (bouton .nav-toggle de l'en-tête) */
(function () {
  'use strict';
  var btn = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  function setOpen(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
  }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
})();

(function () {
  'use strict';

  var link = document.querySelector('header nav a[href$="connexion.html"]');
  if (!link) return;

  var loginHref = link.getAttribute('href');
  var prefix = loginHref.replace(/connexion\.html$/, '');

  function sessionKey() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.+-auth-token$/.test(k)) return k;
      }
    } catch (e) {}
    return null;
  }

  function isLoggedIn() {
    var k = sessionKey();
    if (!k) return false;
    try {
      var s = JSON.parse(localStorage.getItem(k));
      return !!(s && (s.refresh_token || (s.currentSession && s.currentSession.refresh_token)));
    } catch (e) { return false; }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src; el.onload = resolve; el.onerror = reject;
      document.head.appendChild(el);
    });
  }

  function ensureClient() {
    var p = Promise.resolve();
    if (!window.supabase || !window.supabase.createClient) p = p.then(function () { return loadScript(prefix + 'js/vendor/supabase.min.js'); });
    return p.then(function () {
      if (!window.SpriteWorksDB) return loadScript(prefix + 'js/supabase.js');
    }).then(function () { return window.SpriteWorksDB.getClient(); });
  }

  function logout(event) {
    event.preventDefault();
    link.textContent = 'Déconnexion…';
    var timeout = new Promise(function (resolve) { setTimeout(resolve, 4000); });
    Promise.race([ensureClient().then(function (db) { return db.auth.signOut(); }), timeout])
      .catch(function () {})
      .then(function () {
        var k = sessionKey();
        if (k) { try { localStorage.removeItem(k); } catch (e) {} }
        location.reload();
      });
  }

  function render(loggedIn) {
    if (loggedIn) {
      link.textContent = 'Déconnexion';
      link.setAttribute('href', '#');
      link.classList.add('nav-logout');
      link.removeAttribute('aria-current');
      link.classList.remove('active');
      link.onclick = logout;
    } else {
      link.textContent = 'Connexion';
      link.setAttribute('href', loginHref);
      link.classList.remove('nav-logout');
      link.onclick = null;
    }
  }

  render(isLoggedIn());

  /* Mise à jour immédiate après connexion / déconnexion sur la même page */
  document.addEventListener('spriteworks:auth', function (e) {
    render(!!(e.detail && e.detail.user));
  });
  /* … et dans les autres onglets ouverts */
  window.addEventListener('storage', function (e) {
    if (!e.key || /^sb-.+-auth-token$/.test(e.key)) render(isLoggedIn());
  });
})();
