/* Progression CSS : chapitres et scores locaux, en complément de la synchronisation Supabase V2.3.
   Un chapitre est validé automatiquement quand ses exercices sont réussis et son quiz à au moins 75 % ;
   le chapitre suivant reste verrouillé jusque-là (voir gate.js). Pas de validation manuelle. */
(function () {
  'use strict';
  window.SW_AUTO_VALIDATION = true;
  var m = location.pathname.match(/\/cours\/([^\/]+)\//), COURSE = m ? m[1] : 'cours';
  var KEY = 'spriteworks-progress:' + COURSE, RKEY = 'spriteworks-results:' + COURSE;
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function save(k, d) { try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} }
  var slugMatch = location.pathname.match(/\/chapitres\/([^\/]+?)(?:\.html)?$/);
  var PASS = 0.75;                                   // part de bonnes réponses au quiz pour valider le chapitre
  function isDone(d, slug) { return !!(d[slug] || d['chapitres/' + slug]); }   // clés écrites par progress.js ou par la V2.3

  function summary(r) {                              // texte court : « exercice ✔ · quiz 3/4 »
    if (!r) return '';
    var parts = [];
    if (r.nExo) { var d = Object.keys(r.exo || {}).length; parts.push((r.nExo > 1 ? 'exercices ' : 'exercice ') + (d >= r.nExo ? '✔' : d + '/' + r.nExo)); }
    if (r.nQuiz) parts.push(r.quiz ? 'quiz ' + r.quiz.s + '/' + r.quiz.t : 'quiz à faire');
    var nb = Object.keys(r.bonus || {}).length;
    if (nb) parts.push('bonus ' + nb + '/' + (r.nBonus || nb));
    return parts.join(' · ');
  }
  function complete(r) {
    if (!r) return false;
    var exoOk = !r.nExo || Object.keys(r.exo || {}).length >= r.nExo;
    var quizOk = !r.nQuiz || (r.quiz && r.quiz.s / r.quiz.t >= PASS);
    return !!(exoOk && quizOk && (r.nExo || r.nQuiz));
  }

  if (slugMatch) {                                   // page de chapitre
    var slug = slugMatch[1], nav = document.querySelector('.lesson-nav');
    if (!nav) return;
    var exos = document.querySelectorAll('.exo:not(.exo-bonus)'), bonus = document.querySelectorAll('.exo.exo-bonus'), quiz = document.querySelector('.qz');
    var wrap = document.createElement('div'); wrap.className = 'pr-wrap';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-outline pr-btn';
    btn.disabled = true; btn.setAttribute('data-auto', '1');
    var next = nav.querySelector('a.btn-primary'), nextHtml = next ? next.innerHTML : '';
    var nextIsChapter = next && /^\d\d-[^\/]+\.html$/.test(next.getAttribute('href') || '');
    var justDone = false;
    var info = document.createElement('p'); info.className = 'pr-info'; info.setAttribute('role', 'status');
    wrap.appendChild(btn); wrap.appendChild(info); nav.parentNode.insertBefore(wrap, nav);

    function rec() { var all = load(RKEY); var r = all[slug] || {}; r.nExo = exos.length; r.nQuiz = quiz ? 1 : 0; r.nBonus = bonus.length; return { all: all, r: r }; }
    function paint() {
      var done = isDone(load(KEY), slug), r = load(RKEY)[slug];
      btn.textContent = done ? '✔ Chapitre validé' : '🔒 Chapitre pas encore validé';
      btn.classList.toggle('pr-done', done);
      var s = summary(r || { nExo: exos.length, nQuiz: quiz ? 1 : 0, exo: {} });
      var nq = quiz ? quiz.getAttribute('data-draw') || quiz.querySelectorAll('.qz-q').length : 0, need = Math.ceil(PASS * nq);
      var rule = 'Pour valider ce chapitre' + (nextIsChapter ? ' et ouvrir le suivant' : '') + ' : réussissez ' +
        (exos.length > 1 ? 'les exercices' : 'l\'exercice') + (quiz ? ' et obtenez au moins ' + need + '/' + nq + ' au quiz.' : '.');
      info.textContent = (s ? 'Vos résultats : ' + s + '. ' : '') +
        (done ? (justDone ? 'Bravo, chapitre validé' + (nextIsChapter ? ' : le chapitre suivant est débloqué.' : '.') : '') : rule);
      if (nextIsChapter) {
        next.classList.toggle('pr-next-locked', !done);
        next.innerHTML = done ? nextHtml : '🔒 ' + nextHtml;
        if (done) { next.removeAttribute('title'); next.removeAttribute('aria-disabled'); }
        else { next.title = 'Validez d\'abord ce chapitre'; next.setAttribute('aria-disabled', 'true'); }
      }
    }
    window.SWProgressPaint = paint;
    if (next && nextIsChapter) next.addEventListener('click', function (e) {
      if (!isDone(load(KEY), slug)) { e.preventDefault(); info.scrollIntoView({ block: 'center' }); info.classList.add('pr-flash'); setTimeout(function () { info.classList.remove('pr-flash'); }, 1600); }
    });
    function commit(o) {
      o.all[slug] = o.r; save(RKEY, o.all);
      if (complete(o.r)) {
        var d = load(KEY);
        if (!isDone(d, slug)) {
          d[slug] = Date.now(); save(KEY, d); justDone = true;
          try { window.dispatchEvent(new CustomEvent('sw:chapter-complete', { detail: { slug: slug } })); } catch (e) {}
        }
      }
      paint();
    }

    exos.forEach(function (ex, i) {                  // un exercice est réussi quand tous ses tests affichent ✔
      var out = ex.querySelector('.pg-out'); if (!out) return;
      var timer = null;
      function check() {                             // évalué après 0,6 s sans changement : la sortie est complète
        var t = out.textContent;
        if (t.indexOf('✔') !== -1 && t.indexOf('✘') === -1 && !/erreur|error/i.test(t)) {
          var o = rec(); o.r.exo = o.r.exo || {};
          if (!o.r.exo[i]) {
            o.r.exo[i] = Date.now(); commit(o);
            var code = Array.prototype.map.call(ex.querySelectorAll('textarea'), function (ta) { return ta.value; }).join('\n\n/* ---- */\n\n');
            try { window.dispatchEvent(new CustomEvent('sw:exercise-passed', { detail: { exerciseId: 'chapitres/' + slug + '#' + (i + 1), code: code } })); } catch (e) {}
          }
        }
      }
      new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(check, 600); })
        .observe(out, { childList: true, subtree: true, characterData: true });
    });
    bonus.forEach(function (ex, i) {                 // exercices bonus : enregistrés, sans effet sur la validation
      var out = ex.querySelector('.pg-out'); if (!out) return;
      var timer = null;
      function check() {
        var t = out.textContent;
        if (t.indexOf('✔') !== -1 && t.indexOf('✘') === -1 && !/erreur|error/i.test(t)) {
          var o = rec(); o.r.bonus = o.r.bonus || {};
          if (!o.r.bonus[i]) {
            o.r.bonus[i] = Date.now(); commit(o);
            var code = Array.prototype.map.call(ex.querySelectorAll('textarea'), function (ta) { return ta.value; }).join('\n\n/* ---- */\n\n');
            try { window.dispatchEvent(new CustomEvent('sw:exercise-passed', { detail: { exerciseId: 'chapitres/' + slug + '#bonus-' + (i + 1), code: code } })); } catch (e) {}
          }
        }
      }
      new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(check, 600); })
        .observe(out, { childList: true, subtree: true, characterData: true });
    });
    if (quiz) {                                      // meilleur score au quiz
      var score = quiz.querySelector('.qz-score');
      new MutationObserver(function () {
        var mm = score.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (mm && !score.hidden) {
          var o = rec(), s = +mm[1], t = +mm[2];
          if (!o.r.quiz || s / t > o.r.quiz.s / o.r.quiz.t) { o.r.quiz = { s: s, t: t }; commit(o); }
        }
      }).observe(score, { childList: true, subtree: true, characterData: true, attributes: true });
    }
    paint();
  } else {                                           // sommaire du cours
    var links = document.querySelectorAll('.chapter-list a[href^="chapitres/"]');
    if (!links.length) return;
    var d = load(KEY), R = load(RKEY), done = 0;
    var TKEY = 'spriteworks-tests:' + COURSE, TESTS = load(TKEY);
    function reqOf(n) { return n === 1 ? 'test-entree' : 'm' + n; }
    // Les liens du sommaire utilisent « test-module-N », tandis que modtest.js
    // enregistre la réussite sous « mN » (data-test-id). On normalise les deux formats.
    function testKey(id) { return /^test-module-\\d+$/.test(id) ? 'm' + id.replace('test-module-', '') : id; }
    function passed(id) { id = testKey(id); return !!(TESTS[id] && TESTS[id].pass); }
    document.querySelectorAll('.chapter-list a[data-test]').forEach(function (a) {      // lignes de tests : résultat
      var t = TESTS[testKey(a.getAttribute('data-test'))], c = a.querySelector('.chap-time'), sp = document.createElement('span');
      sp.className = 'pr-detail'; sp.textContent = t ? (t.pass ? '✔ réussi ' : 'à réussir ') + t.s + '/' + t.t : 'à réussir';
      c.insertAdjacentElement('beforebegin', sp);
    });
    var prevSlug = null, prevNum = 0;
    document.querySelectorAll('.chapter-list a[data-module]').forEach(function (a) {   // chapitres verrouillés
      var n = +a.getAttribute('data-module'), s = a.getAttribute('href').replace(/^chapitres\//, '').replace(/\.html$/, ''), why = '';
      if (!passed(reqOf(n))) why = 'Réussissez d\'abord le test d\'entrée du module ' + n;
      else if (prevSlug && !isDone(d, prevSlug)) why = 'Validez d\'abord le chapitre ' + prevNum + ' (exercice et quiz)';
      if (why) { a.classList.add('pr-locked'); a.setAttribute('title', why); a.insertAdjacentHTML('afterbegin', '<span class="pr-lock" aria-label="verrouillé">🔒</span>'); }
      prevSlug = s; prevNum = parseInt(s, 10);
    });
    links.forEach(function (a) {
      var s = a.getAttribute('href').replace(/^chapitres\//, '').replace(/\.html$/, '');
      var sum = summary(R[s]);
      if (sum) { var sp = document.createElement('span'); sp.className = 'pr-detail'; sp.textContent = sum; a.querySelector('.chap-time').insertAdjacentElement('beforebegin', sp); }
      if (isDone(d, s)) { done++; a.classList.add('pr-chap-done'); a.insertAdjacentHTML('afterbegin', '<span class="pr-check" aria-label="terminé">✔</span>'); }
    });
    // Bouton « Commencer / Reprendre » en haut du sommaire : première étape non faite, dans l'ordre du programme
    // (test d'entrée de module ou chapitre). Les étapes précédentes étant faites, elle est forcément accessible.
    (function resumeButton() {
      var meta = document.querySelector('.course-meta');
      if (!meta || document.querySelector('.pr-resume')) return;
      var rows = document.querySelectorAll('.chapter-list a[data-test], .chapter-list a[data-module]');
      var target = null, started = false;
      Array.prototype.forEach.call(rows, function (a) {
        var test = a.getAttribute('data-test'), ok;
        if (test) ok = passed(test);
        else ok = isDone(d, a.getAttribute('href').replace(/^chapitres\//, '').replace(/\.html$/, ''));
        if (ok) started = true;
        else if (!target) target = a;
      });
      var wrap = document.createElement('div'); wrap.className = 'pr-resume';
      var link = document.createElement('a'); link.className = 'btn btn-primary';
      var note = document.createElement('p'); note.className = 'pr-resume-note';
      var title = function (a) { var t = a.querySelector('.chap-title'); return t ? t.textContent.trim() : a.textContent.trim(); };
      if (!target) {
        link.href = 'fiches-memo.html'; link.textContent = 'Revoir les fiches mémo';
        note.textContent = 'Bravo, tout le cours est validé. Vous pouvez passer l\'examen de certification ou réviser avec les fiches mémo.';
      } else {
        link.href = target.getAttribute('href');
        var num = target.getAttribute('data-module') ? 'Chapitre ' + parseInt(link.getAttribute('href').replace(/^chapitres\//, ''), 10) + ' · ' : '';
        link.textContent = (started ? 'Reprendre : ' : 'Commencer : ') + num + title(target) + ' →';
        note.textContent = started ? 'Prochaine étape non terminée du programme (' + done + ' chapitre' + (done > 1 ? 's' : '') + ' validé' + (done > 1 ? 's' : '') + ' sur ' + links.length + ').'
          : 'Le cours commence par un court test d\'entrée de 5 questions.';
      }
      wrap.appendChild(link); wrap.appendChild(note);
      meta.insertAdjacentElement('afterend', wrap);
    })();
    var box = document.getElementById('progression');
    if (box) {
      var pct = Math.round(100 * done / links.length);
      box.innerHTML = '<div class="pr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + links.length +
        '" aria-valuenow="' + done + '"><span style="width:' + pct + '%"></span></div><p>' + done + ' chapitre' + (done > 1 ? 's' : '') +
        ' terminé' + (done > 1 ? 's' : '') + ' sur ' + links.length + ' <small>(enregistré dans ce navigateur uniquement)</small></p>';
    }
  }
})();
