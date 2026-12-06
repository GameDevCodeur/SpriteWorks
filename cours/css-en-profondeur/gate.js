/* Verrous des chapitres :
   1. module : accès après réussite du test d'entrée correspondant ;
   2. chapitre : accès quand le chapitre précédent est validé (exercice réussi et quiz à 75 %, voir progress.js). */
(function () {
  'use strict';
  var N = window.SW_MODULE; if (!N) return;
  var m = location.pathname.match(/\/cours\/([^/]+)\//), COURSE = m ? m[1] : 'cours';
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var box = document.querySelector('.lesson .section-container'); if (!box) return;
  function lock(html) {
    Array.prototype.slice.call(box.children).forEach(function (c) { c.hidden = true; c.style.display = 'none'; });
    var g = document.createElement('div'); g.className = 'callout gate'; g.setAttribute('role', 'alert');
    g.innerHTML = html; box.appendChild(g);
  }

  var id = N === 1 ? 'test-entree' : 'm' + N, href = N === 1 ? '../test-entree.html' : '../test-module-' + N + '.html';
  var t = load('spriteworks-tests:' + COURSE)[id];
  if (!(t && t.pass)) {
    lock('<h2>🔒 Module ' + N + ' verrouillé</h2><p>Ce chapitre appartient au module ' + N + ' « ' + (window.SW_MODULE_TITLE || '') + ' ».</p><p>Pour continuer, réussissez le test d’entrée du module. Vous pourrez le recommencer autant de fois que nécessaire.</p><p><a class="btn btn-primary" href="' + href + '">Passer le test d’entrée &rarr;</a> <a class="btn btn-outline" href="../index.html">&larr; Sommaire</a></p>');
    return;
  }

  var prev = document.querySelector('.lesson-nav a.btn-outline'), ph = prev ? prev.getAttribute('href') || '' : '';
  if (!/^\d\d-[^\/]+\.html$/.test(ph)) return;                         // premier chapitre : rien à vérifier
  var ps = ph.replace(/\.html$/, ''), num = parseInt(ps, 10), d = load('spriteworks-progress:' + COURSE);
  if (d[ps] || d['chapitres/' + ps]) return;
  var r = load('spriteworks-results:' + COURSE)[ps] || {};
  var exo = r.nExo ? (Object.keys(r.exo || {}).length >= r.nExo ? '✔ réussi' : 'à réussir') : 'à réussir';
  var qz = r.quiz ? 'meilleur score ' + r.quiz.s + '/' + r.quiz.t : 'pas encore fait';
  lock('<h2>🔒 Chapitre verrouillé</h2><p>Pour ouvrir ce chapitre, validez d’abord le <strong>chapitre ' + num + '</strong> : réussissez son exercice et obtenez au moins 4/5 à son quiz.</p>' +
    '<ul class="plain"><li>Exercice : ' + exo + '</li><li>Quiz : ' + qz + '</li></ul>' +
    '<p><a class="btn btn-primary" href="' + ph + '">&larr; Retourner au chapitre ' + num + '</a> <a class="btn btn-outline" href="../index.html">Sommaire</a></p>');
})();
