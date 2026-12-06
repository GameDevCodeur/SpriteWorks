/* Tests d'entrée de module : score, réussite mémorisée, points à revoir avec liens. */
(function () {
  'use strict';
  var m = location.pathname.match(/\/cours\/([^\/]+)\//), KEY = 'spriteworks-tests:' + (m ? m[1] : 'cours');
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

  document.querySelectorAll('.mt').forEach(function (mt) {
    var id = mt.getAttribute('data-test-id'), need = +mt.getAttribute('data-pass');
    var nextHref = mt.getAttribute('data-next-href'), nextLabel = mt.getAttribute('data-next-label'), fallback = mt.getAttribute('data-fallback') || '';
    var quiz = mt.querySelector('.qz'), score = quiz.querySelector('.qz-score'), out = mt.querySelector('.mt-result');
    function nextBtn() { return ' <a class="btn btn-primary mt-next" href="' + nextHref + '">' + esc(nextLabel) + ' &rarr;</a>'; }

    var before = load()[id];
    if (before && before.pass) {
      var retryButton = quiz.querySelector('.qz-retry');
      if (retryButton) retryButton.hidden = true;
      out.innerHTML = '<strong>✔ Test déjà réussi</strong> (meilleur score : ' + before.s + ' / ' + before.t + '). L\'accès est débloqué.' + nextBtn();
      out.hidden = false;
    }
    function show() {
      var mm = score.textContent.match(/(\d+)\s*\/\s*(\d+)/);
      if (score.hidden || !mm) { var b = load()[id]; if (!(b && b.pass)) out.hidden = true; return; }
      var s = +mm[1], t = +mm[2], passed = s >= need, d = load(), prev = d[id] || {};
      d[id] = { s: Math.max(prev.s || 0, s), t: t, pass: !!(prev.pass || passed) };
      save(d);
      if (passed) {
        var retryButton = quiz.querySelector('.qz-retry');
        if (retryButton) retryButton.hidden = true;
        out.innerHTML = '<strong>✔ Test réussi : ' + s + ' / ' + t + '.</strong> L\'accès est débloqué.' + nextBtn();
      } else {
        var wrong = [];
        quiz.querySelectorAll('.qz-q').forEach(function (q) {
          if (q.querySelector('.qz-wrong')) {
            var h = q.getAttribute('data-href'), tp = esc(q.getAttribute('data-topic'));
            wrong.push(h ? '<a href="' + h + '">' + tp + '</a>' : tp);
          }
        });
        out.innerHTML = '<strong>Pas encore : ' + s + ' / ' + t + '</strong> (il faut au moins ' + need + '). À revoir : ' + wrong.join(', ') + '. ' + fallback +
          ' Utilisez « Recommencer le quiz » quand vous êtes prêt.' + (d[id].pass ? nextBtn() : '');
      }
      out.hidden = false;
    }
    new MutationObserver(show).observe(score, { childList: true, subtree: true, characterData: true, attributes: true });
  });
})();
