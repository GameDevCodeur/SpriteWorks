/* Accès à l'évaluation : dix chapitres validés, sauf compte administrateur. */
(function () {
  'use strict';
  var key = 'spriteworks-progress:css-en-profondeur';
  var slugs = [
    '01-cascade-et-specificite','02-selecteurs-avances','03-unites-couleurs-typographie',
    '04-modele-de-boite','05-positionnement','06-flexbox','07-grid',
    '08-responsive-design','09-variables-transitions-animations','10-projet-final'
  ];
  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch (e) { return {}; }
  }
  function showGate(missing) {
    var content = document.querySelector('.evaluation-content');
    if (content) content.hidden = true;
    var box = document.createElement('section');
    box.className = 'callout gate';
    box.setAttribute('role', 'status');
    var title = document.createElement('h2');
    title.textContent = 'Évaluation finale verrouillée';
    var p = document.createElement('p');
    p.textContent = 'Validez d’abord les dix chapitres du parcours. Il reste ' + missing.length + ' chapitre' + (missing.length > 1 ? 's' : '') + ' à terminer.';
    var link = document.createElement('a');
    link.className = 'btn btn-primary';
    link.href = 'chapitres/' + missing[0] + '.html';
    link.textContent = 'Reprendre le chapitre à valider →';
    box.appendChild(title); box.appendChild(p); box.appendChild(link);
    var container = document.querySelector('.section-container');
    if (container) container.appendChild(box);
  }
  var done = read();
  var missing = slugs.filter(function (slug) {
    return !(done[slug] || done['chapitres/' + slug]);
  });
  if (!missing.length) return;
  if (!window.SpriteWorksDB) { showGate(missing); return; }
  window.SpriteWorksDB.getClient().then(function (db) {
    return db.auth.getUser().then(function (r) {
      if (!r.data.user) { showGate(missing); return; }
      return db.rpc('sw_is_admin').then(function (result) {
        if (result.error || !result.data) showGate(missing);
      });
    });
  }).catch(function () { showGate(missing); });
})();
