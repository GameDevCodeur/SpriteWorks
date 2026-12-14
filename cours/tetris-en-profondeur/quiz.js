/* Quiz de compréhension : correction immédiate, explication, score final. */
(function () {
  'use strict';
  function init(quiz) {
    var questions = quiz.querySelectorAll('.qz-q');
    var score = quiz.querySelector('.qz-score');
    var answered = 0, good = 0;
    questions.forEach(function (q) {
      var buttons = q.querySelectorAll('.qz-opt');
      var exp = q.querySelector('.qz-exp');
      buttons.forEach(function (b) {
        b.addEventListener('click', function () {
          if (q.classList.contains('done')) return;
          q.classList.add('done');
          var ok = b.dataset.ok === '1';
          buttons.forEach(function (o) {
            o.disabled = true;
            if (o.dataset.ok === '1') o.classList.add('qz-right');
          });
          if (!ok) b.classList.add('qz-wrong');
          exp.hidden = false;
          exp.querySelector('.qz-verdict').textContent = ok ? 'Bonne réponse. ' : 'Pas tout à fait. ';
          answered++; if (ok) good++;
          if (answered === questions.length) {
            score.hidden = false;
            score.textContent = 'Score : ' + good + ' / ' + questions.length +
              (good === questions.length ? ' — parfait !' : ' — relisez les explications puis recommencez avec le bouton ci-dessous.');
            quiz.querySelector('.qz-retry').hidden = false;
          }
        });
      });
    });
    quiz.querySelector('.qz-retry').addEventListener('click', function () {
      answered = 0; good = 0; score.hidden = true; this.hidden = true;
      questions.forEach(function (q) {
        q.classList.remove('done');
        q.querySelector('.qz-exp').hidden = true;
        q.querySelectorAll('.qz-opt').forEach(function (o) { o.disabled = false; o.classList.remove('qz-right', 'qz-wrong'); });
      });
    });
  }
  document.querySelectorAll('.qz').forEach(init);
})();
