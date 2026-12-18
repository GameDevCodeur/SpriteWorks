/* SpriteWorks — validation d'un chapitre du cours Assembleur Z80.
   Un chapitre est validé quand tous ses exercices obligatoires sont réussis (z80-playground.js) et que le quiz
   est réussi à 75 % au moins (quiz.js). La progression est écrite comme les autres cours (course-progress-v23.js la synchronise). */
(function () {
  'use strict';
  var m = location.pathname.match(/\/cours\/([^\/]+)\/chapitres\/([^\/]+?)(?:\.html)?$/);
  if (!m) return;
  var COURSE = decodeURIComponent(m[1]), CHAPTER = decodeURIComponent(m[2]);
  var DONE = 'spriteworks-z80-done:' + COURSE, QKEY = 'spriteworks-z80-quiz:' + COURSE + ':' + CHAPTER, PKEY = 'spriteworks-progress:' + COURSE;
  function read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var box, text;
  function required() { return Array.prototype.map.call(document.querySelectorAll('.z80pg[data-required]'), function (e) { return e.getAttribute('data-id'); }); }
  function evaluate(announce) {
    var req = required(), done = read(DONE, {}), q = read(QKEY, { best: 0 });
    var missing = req.filter(function (id) { return !done[id]; });
    var quizOk = q.best >= 75;
    var already = !!read(PKEY, {})[CHAPTER];
    if (!box) { box = document.querySelector('[data-z80-status]'); text = box && box.querySelector('[data-z80-status-text]'); }
    var parts = [];
    parts.push(missing.length ? 'Exercices : ' + (req.length - missing.length) + ' réussi' + (req.length - missing.length > 1 ? 's' : '') + ' sur ' + req.length + '.' : 'Exercices : tous réussis ✔.');
    parts.push(quizOk ? 'Quiz : réussi (' + q.best + ' %) ✔.' : 'Quiz : à réussir avec au moins 75 %' + (q.best ? ' (meilleur score : ' + q.best + ' %)' : '') + '.');
    if (!missing.length && quizOk) {
      parts.push('Chapitre validé.');
      if (!already || announce) {
        var p = read(PKEY, {}); if (!p[CHAPTER]) { p[CHAPTER] = Date.now(); write(PKEY, p); }
        try { window.dispatchEvent(new CustomEvent('sw:chapter-complete', { detail: { chapter: CHAPTER } })); } catch (e) {}
      }
    }
    if (text) text.textContent = parts.join(' ');
    if (box) box.classList.toggle('is-complete', !missing.length && quizOk);
  }
  window.addEventListener('sw:z80-exercise-done', function () { evaluate(true); });
  window.addEventListener('sw:quiz-finished', function (e) {
    var d = e.detail || {}, pct = d.total ? Math.round(d.good * 100 / d.total) : 0, q = read(QKEY, { best: 0 });
    if (pct > q.best) { q.best = pct; write(QKEY, q); }
    evaluate(true);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { evaluate(false); }); else evaluate(false);
})();
