/* SpriteWorks — passer l'examen de certification d'une formation (examen.html?cours=slug).
   Tout se décide côté Supabase : tirage des questions, chronomètre, correction et émission du
   certificat (fonctions sw_certificate_status, sw_start_exam, sw_submit_exam, sw_issue_certificate).
   Le navigateur ne reçoit jamais les bonnes réponses. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var course = (params.get('cours') || '').trim();
  var db, attempt = null, timer = null, submitting = false;

  var MESSAGES = {
    AUTH_REQUIRED: 'Connectez-vous pour passer l’examen.',
    EXAM_UNAVAILABLE: 'L’examen de cette formation n’est pas encore ouvert.',
    EXAM_NOT_READY: 'L’examen est en préparation : revenez bientôt.',
    ALREADY_CERTIFIED: 'Vous possédez déjà le certificat de cette formation.',
    TOO_MANY_ATTEMPTS: 'Vous avez utilisé toutes vos tentatives des dernières 24 heures. Révisez les chapitres, puis réessayez plus tard.',
    ATTEMPT_UNKNOWN: 'Cette tentative est introuvable. Rechargez la page.',
    ALREADY_SUBMITTED: 'Cette tentative a déjà été rendue.',
    ANSWERS_INVALID: 'Les réponses envoyées ne correspondent pas aux questions. Rechargez la page.',
    EXAM_NOT_PASSED: 'Réussissez d’abord l’examen pour obtenir le certificat.',
    NAME_REQUIRED: 'Le certificat porte votre nom affiché, qui n’est pas encore renseigné.',
    COURSE_NOT_COMPLETED: 'Terminez d’abord la formation : l’examen s’ouvre quand tous les chapitres sont validés.'
  };
  function errorText(e) {
    var msg = (e && e.message) || String(e);
    var code = Object.keys(MESSAGES).find(function (k) { return msg.indexOf(k) !== -1; });
    return code ? MESSAGES[code] : 'Erreur : ' + msg;
  }
  function errorCode(e) { var m = (e && e.message) || ''; return Object.keys(MESSAGES).find(function (k) { return m.indexOf(k) !== -1; }); }
  function say(text, error) { var s = $('examStatus'); s.textContent = text || ''; s.dataset.error = error ? 'true' : 'false'; }
  function show(id) { ['examDenied', 'examIntro', 'examRun', 'examResult'].forEach(function (x) { $(x).hidden = x !== id; }); }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }
  function store(key, value) { try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function certLink(code) { return 'certificat.html?code=' + encodeURIComponent(code); }

  function deny(text, login) {
    say(''); show('examDenied');
    $('examDeniedText').textContent = text;
    $('examLoginLink').hidden = !login;
    if (login) $('examLoginLink').href = 'connexion.html?retour=' + encodeURIComponent('examen.html?cours=' + course);
  }

  // ---- Introduction : règles, tentatives, certificat ----
  function renderIntro(st) {
    show('examIntro');
    var facts = $('examFacts'); facts.textContent = '';
    [['Questions', st.question_count], ['Pour réussir', st.pass_percent + ' %'], ['Durée', st.duration_minutes + ' min'],
     ['Tentatives restantes (24 h)', Math.max(0, st.max_attempts_per_day - st.attempts_last_24h) + ' sur ' + st.max_attempts_per_day]]
      .forEach(function (f) { var li = el('li'); li.appendChild(el('span', f[0], 'muted-note')); li.appendChild(el('strong', String(f[1]))); facts.appendChild(li); });
    $('examBest').textContent = st.best_score != null ? 'Votre meilleur score : ' + st.best_score + ' %.' : '';

    // Avancement dans la formation (condition pour commencer l'examen).
    var done = Number(st.lessons_done || 0), total = Number(st.lessons_total || 0);
    var showProgress = !st.certificate_code && !st.passed;
    $('examCourseProgress').hidden = !showProgress;
    if (showProgress) {
      $('examCourseProgressText').textContent = st.course_completed
        ? 'Formation terminée : ' + plural(total, 'chapitre validé', 'chapitres validés') + ' sur ' + total + '.'
        : plural(done, 'chapitre validé', 'chapitres validés') + ' sur ' + total + ' : encore ' + plural(total - done, 'chapitre', 'chapitres') + ' avant l’examen.';
      $('examCourseProgressBar').style.width = (total ? Math.round(done * 100 / total) : 0) + '%';
      $('examCourseProgress').dataset.done = st.course_completed ? 'true' : 'false';
    }
    $('examCatalogLink').textContent = st.course_completed || st.passed ? 'Revoir la formation' : 'Continuer la formation';
    $('examCatalogLink').className = 'btn ' + (st.course_completed || st.passed || st.certificate_code ? 'btn-outline' : 'btn-primary');

    var start = $('examStart'), issue = $('examIssue'), view = $('examViewCert');
    start.hidden = issue.hidden = view.hidden = true;
    if (st.certificate_code) {
      $('examIntroText').textContent = 'Félicitations : vous avez réussi cet examen et obtenu le certificat.';
      view.href = certLink(st.certificate_code); view.hidden = false;
    } else if (st.passed) {
      $('examIntroText').textContent = 'Vous avez réussi l’examen. Il ne reste plus qu’à générer votre certificat.';
      issue.hidden = false;
    } else if (!st.course_completed) {
      $('examIntroText').textContent = 'L’examen s’ouvre quand vous avez terminé la formation : validez chaque chapitre avec le bouton « Marquer comme terminé », en bas de page.';
    } else if (st.attempts_last_24h >= st.max_attempts_per_day) {
      $('examIntroText').textContent = MESSAGES.TOO_MANY_ATTEMPTS;
    } else {
      $('examIntroText').textContent = 'Les questions sont tirées au sort à chaque tentative. Le chronomètre démarre dès que vous commencez, et l’examen est rendu automatiquement à la fin du temps. Vous pouvez recharger la page : vos réponses sont conservées sur cet appareil.';
      start.hidden = false;
    }
  }

  async function refreshStatus() {
    var r = await db.rpc('sw_certificate_status', { p_course: course });
    if (r.error) throw r.error;
    if (!r.data || !r.data.exam_available) { deny(MESSAGES.EXAM_UNAVAILABLE, false); return null; }
    renderIntro(r.data); say('');
    return r.data;
  }

  // ---- Déroulement de l'examen ----
  function answersKey() { return 'sw-exam-' + attempt.attempt_id; }
  function currentAnswers() {
    return attempt.questions.map(function (q, i) {
      var c = document.querySelector('input[name="q' + i + '"]:checked');
      return c ? Number(c.value) : -1;
    });
  }
  function updateProgress() {
    var a = currentAnswers(), done = a.filter(function (x) { return x >= 0; }).length;
    $('examProgress').textContent = done + ' / ' + a.length + ' répondues';
    $('examProgressBar').style.width = Math.round(done * 100 / a.length) + '%';
    store(answersKey(), a);
  }
  function tick() {
    var left = Math.max(0, Math.round((new Date(attempt.expires_at).getTime() - Date.now()) / 1000));
    var m = Math.floor(left / 60), s = left % 60;
    var t = $('examTimer');
    t.textContent = m + ':' + String(s).padStart(2, '0');
    t.dataset.low = left <= 120 ? 'true' : 'false';
    if (left === 0) { clearInterval(timer); submit(true); }
  }

  function renderExam(data) {
    attempt = data; show('examRun'); say('');
    var saved = load(answersKey()) || [];
    var form = $('examForm'); form.textContent = '';
    data.questions.forEach(function (q, i) {
      var fs = el('fieldset', null, 'exam-question');
      var lg = el('legend'); lg.appendChild(el('span', 'Question ' + (i + 1), 'exam-qnum')); lg.appendChild(el('span', q.prompt, 'exam-prompt'));
      fs.appendChild(lg);
      (q.options || []).forEach(function (opt, j) {
        var id = 'q' + i + 'o' + j;
        var label = el('label', null, 'exam-option'); label.htmlFor = id;
        var input = el('input'); input.type = 'radio'; input.name = 'q' + i; input.id = id; input.value = j;
        if (saved[i] === j) input.checked = true;
        label.appendChild(input); label.appendChild(el('span', opt));
        fs.appendChild(label);
      });
      form.appendChild(fs);
    });
    form.onchange = updateProgress;
    updateProgress();
    clearInterval(timer); timer = setInterval(tick, 1000); tick();
    window.addEventListener('beforeunload', guard);
    form.querySelector('input') && form.querySelector('input').focus({ preventScroll: true });
  }
  function guard(e) { if (attempt && !submitting) { e.preventDefault(); e.returnValue = ''; } }

  async function start() {
    var b = $('examStart'); b.disabled = true; say('Préparation de votre examen…');
    try {
      var r = await db.rpc('sw_start_exam', { p_course: course });
      if (r.error) throw r.error;
      renderExam(r.data);
      window.scrollTo(0, $('examRun').offsetTop - 80);
    } catch (e) {
      say(errorText(e), true);
      if (errorCode(e) === 'ALREADY_CERTIFIED' || errorCode(e) === 'COURSE_NOT_COMPLETED') refreshStatus().then(function () { say(errorText(e), true); }).catch(function () {});
    } finally { b.disabled = false; }
  }

  async function submit(auto) {
    if (submitting || !attempt) return;
    var answers = currentAnswers();
    var blank = answers.filter(function (x) { return x < 0; }).length;
    if (!auto && blank && !confirm(plural(blank, 'question est restée', 'questions sont restées') + ' sans réponse. Rendre l’examen quand même ?')) return;
    submitting = true; clearInterval(timer);
    var b = $('examSubmit'); b.disabled = true; b.textContent = 'Correction…';
    say(auto ? 'Temps écoulé : votre examen est rendu automatiquement…' : 'Correction en cours…');
    try {
      var r = await db.rpc('sw_submit_exam', { p_attempt: attempt.attempt_id, p_answers: answers });
      if (r.error) throw r.error;
      store(answersKey(), null);
      window.removeEventListener('beforeunload', guard);
      renderResult(r.data);
    } catch (e) {
      submitting = false; b.disabled = false; b.textContent = 'Rendre l’examen';
      if (!auto) timer = setInterval(tick, 1000);
      say('L’envoi a échoué : ' + errorText(e) + ' Vos réponses sont conservées : réessayez.', true);
    }
  }

  function renderResult(res) {
    show('examResult'); say('');
    attempt = null; submitting = false;
    $('examSubmit').disabled = false; $('examSubmit').textContent = 'Rendre l’examen';
    var box = $('examResult');
    box.dataset.passed = res.passed ? 'true' : 'false';
    $('examScore').textContent = res.score + ' %';
    $('examScoreDetail').textContent = plural(res.correct, 'bonne réponse', 'bonnes réponses') + ' sur ' + res.total + ' · seuil de réussite : ' + res.pass_percent + ' %';
    $('examResultTitle').textContent = res.status === 'expired' ? 'Temps dépassé' : (res.passed ? 'Examen réussi !' : 'Examen non réussi');
    $('examResultText').textContent = res.status === 'expired'
      ? 'L’examen a été rendu après la fin du temps imparti : la tentative compte pour 0 %.'
      : res.passed ? 'Bravo ! Générez maintenant votre certificat : il porte votre nom affiché et un code de vérification.'
        : 'Pas de panique : relisez les chapitres où vous avez hésité, puis retentez votre chance.';
    $('examIssue2').hidden = !res.passed;
    $('examRetry').hidden = !!res.passed;
    $('examResultTitle').focus();
  }

  async function issue(button) {
    button.disabled = true; say('Création de votre certificat…');
    try {
      var r = await db.rpc('sw_issue_certificate', { p_course: course });
      if (r.error) throw r.error;
      location.href = certLink(r.data.code) + '&nouveau=1';
    } catch (e) {
      button.disabled = false;
      if (errorCode(e) === 'NAME_REQUIRED') {
        say('');
        $('examNameLink').href = 'connexion.html?retour=' + encodeURIComponent('examen.html?cours=' + course);
        $('examNameNeeded').hidden = false;
        $('examNameNeeded').scrollIntoView({ block: 'center' });
      } else say(errorText(e), true);
    }
  }

  async function init() {
    if (!/^[a-z0-9-]{2,80}$/.test(course)) return deny('Aucune formation indiquée. Choisissez un examen depuis la page « Mes certificats ».', false);
    $('examCatalogLink').href = 'cours/' + course + '/index.html';
    try { db = await window.SpriteWorksDB.getClient(); }
    catch (e) { return deny('Le service est momentanément indisponible : ' + (e.message || e), false); }

    var c = await db.from('courses').select('title').eq('id', course).maybeSingle();
    if (c.data && c.data.title) { $('examTitle').textContent = c.data.title; document.title = 'Examen ' + c.data.title + ' — SpriteWorks'; }

    var session = (await db.auth.getSession()).data.session;
    if (!session) return deny('Connectez-vous (ou créez un compte gratuit) pour passer l’examen et obtenir votre certificat.', true);

    $('examStart').addEventListener('click', start);
    $('examSubmit').addEventListener('click', function () { submit(false); });
    $('examIssue').addEventListener('click', function () { issue(this); });
    $('examIssue2').addEventListener('click', function () { issue(this); });
    $('examRetry').addEventListener('click', function () { say('Chargement…'); refreshStatus().catch(function (e) { say(errorText(e), true); }); });

    try {
      var st = await refreshStatus();
      if (!st || st.certificate_code || st.passed) return;
      // Une tentative est en cours (page rechargée) : on la reprend directement.
      var pending = await db.from('exam_attempts').select('id').eq('course_id', course).is('submitted_at', null)
        .gt('expires_at', new Date().toISOString()).limit(1);
      if (pending.data && pending.data.length) { say('Reprise de votre examen en cours…'); await start(); }
    } catch (e) {
      if (/sw_certificate_status/.test(e.message || '')) deny('Les certificats ne sont pas encore installés sur la base.', false);
      else say(errorText(e), true);
    }
  }

  init();
})();
