/* Quiz de compréhension : tirage au hasard, réponses mélangées, correction immédiate, explication, score final.
   <div class="qz" data-draw="5"> : 5 questions tirées parmi toutes celles du bloc, en privilégiant celles
   qui n'ont pas été posées au dernier essai. Sans data-draw, toutes les questions sont posées. */
(function () {
  'use strict';
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(sessionStorage.getItem(key)) || [];
      sessionStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return []; }
  }

  function init(quiz, qi) {
    var all = Array.prototype.slice.call(quiz.querySelectorAll('.qz-q'));
    var score = quiz.querySelector('.qz-score'), retry = quiz.querySelector('.qz-retry');
    var draw = Math.min(parseInt(quiz.getAttribute('data-draw'), 10) || all.length, all.length);
    var key = 'sw-quiz-vus:' + location.pathname + ':' + qi;
    // Identifiant envoyé au compte : chemin dans le cours, sans .html (« chapitres/03-listes-et-liens », « test-module-2 »).
    var rel = (location.pathname.match(/\/cours\/[^\/]+\/(.+?)(?:\.html)?$/) || [])[1] || 'quiz';
    var quizId = quiz.getAttribute('data-quiz-id') || (qi ? rel + '#' + (qi + 1) : rel);
    var active = [], answered = 0, good = 0;

    all.forEach(function (q, i) {
      q.setAttribute('data-i', i);
      var lg = q.querySelector('legend');
      q.setAttribute('data-text', lg.textContent.replace(/^\s*\d+\.\s*/, ''));
      q.querySelectorAll('.qz-opt').forEach(function (b) {
        b.addEventListener('click', function () { answer(q, b); });
      });
    });

    function reset(q) {
      q.classList.remove('done');
      q.querySelector('.qz-exp').hidden = true;
      q.querySelectorAll('.qz-opt').forEach(function (o) { o.disabled = false; o.classList.remove('qz-right', 'qz-wrong'); });
    }

    function pick() {
      answered = 0; good = 0; score.hidden = true; score.textContent = ''; retry.hidden = true;
      var seen = store(key);
      var fresh = shuffle(all.filter(function (q) { return seen.indexOf(+q.getAttribute('data-i')) < 0; }));
      var old = shuffle(all.filter(function (q) { return seen.indexOf(+q.getAttribute('data-i')) >= 0; }));
      active = fresh.concat(old).slice(0, draw);
      store(key, active.map(function (q) { return +q.getAttribute('data-i'); }));
      all.forEach(function (q) { reset(q); q.hidden = true; q.classList.add('qz-off'); });
      active.forEach(function (q, n) {
        q.hidden = false; q.classList.remove('qz-off');
        q.querySelector('legend').textContent = (n + 1) + '. ' + q.getAttribute('data-text');
        var exp = q.querySelector('.qz-exp');
        shuffle(Array.prototype.slice.call(q.querySelectorAll('.qz-opt'))).forEach(function (o) { q.insertBefore(o, exp); });
        quiz.insertBefore(q, score);
      });
    }

    function answer(q, b) {
      if (q.classList.contains('done') || q.hidden) return;
      q.classList.add('done');
      var ok = b.dataset.ok === '1', buttons = q.querySelectorAll('.qz-opt'), exp = q.querySelector('.qz-exp');
      buttons.forEach(function (o) {
        o.disabled = true;
        if (o.dataset.ok === '1') o.classList.add('qz-right');
      });
      if (!ok) b.classList.add('qz-wrong');
      exp.hidden = false;
      exp.querySelector('.qz-verdict').textContent = ok ? 'Bonne réponse. ' : 'Pas tout à fait. ';
      answered++; if (ok) good++;
      if (answered === active.length) {
        var other = all.length > draw ? ' Le bouton ci-dessous propose d\'autres questions.' : '';
        score.textContent = 'Score : ' + good + ' / ' + active.length +
          (good === active.length ? ' — parfait !' + other : ' — relisez les explications puis recommencez avec le bouton ci-dessous.');
        score.hidden = false;
        retry.hidden = false;
        try {
          window.dispatchEvent(new CustomEvent('sw:quiz-finished', { detail: { quizId: quizId, good: good, total: active.length } }));
        } catch (e) {}
      }
    }

    retry.addEventListener('click', function () {
      pick();
      var first = active[0] && active[0].querySelector('.qz-opt');
      if (first) first.focus();
    });
    pick();
  }
  document.querySelectorAll('.qz').forEach(init);
})();
