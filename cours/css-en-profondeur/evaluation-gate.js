/* Accès à l'évaluation finale : les dix chapitres doivent être validés localement. */
(function () {
  'use strict';
  var key = 'spriteworks-progress:css-en-profondeur';
  var slugs = [
    '01-cascade-et-specificite',
    '02-selecteurs-avances',
    '03-unites-couleurs-typographie',
    '04-modele-de-boite',
    '05-positionnement',
    '06-flexbox',
    '07-grid',
    '08-responsive-design',
    '09-variables-transitions-animations',
    '10-projet-final'
  ];
  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch (e) { return {}; }
  }
  var done = read(), missing = slugs.filter(function (slug) {
    return !(done[slug] || done['chapitres/' + slug]);
  });
  if (!missing.length) return;
  var content = document.querySelector('.evaluation-content');
  if (content) content.hidden = true;
  var box = document.createElement('section');
  box.className = 'callout gate';
  box.setAttribute('role', 'status');
  var link = document.createElement('a');
  link.className = 'btn btn-primary';
  link.href = 'chapitres/' + missing[0] + '.html';
  link.textContent = 'Reprendre le chapitre à valider →';
  var title = document.createElement('h2');
  title.textContent = 'Évaluation finale verrouillée';
  var p = document.createElement('p');
  p.textContent = 'Validez d’abord les dix chapitres du parcours. Il reste ' + missing.length + ' chapitre' + (missing.length > 1 ? 's' : '') + ' à terminer.';
  box.appendChild(title);
  box.appendChild(p);
  box.appendChild(link);
  var container = document.querySelector('.section-container');
  if (container) container.appendChild(box);
})();