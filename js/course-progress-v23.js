/* SpriteWorks Academy V2.3 — suivi pédagogique par chapitre et reprise multi-appareil. */
(function () {
  'use strict';
  var match = location.pathname.match(/\/cours\/([^/]+)\//);
  if (!match) return;
  var courseId = decodeURIComponent(match[1]);
  var baseMatch = location.pathname.match(/^(.*?\/cours\/[^/]+)/);
  var courseBase = baseMatch ? baseMatch[1] : '';
  var chapterMatch = location.pathname.match(/\/chapitres\/([^/]+)\.html$/);
  var lessonId = chapterMatch ? 'chapitres/' + decodeURIComponent(chapterMatch[1]) : null;
  var localKey = 'spriteworks-progress:' + courseId;
  var lastKey = 'spriteworks-last:' + courseId;
  var state = { user: null, db: null, lessons: [], completed: {}, busy: false };
  var esc = function (s) { return String(s || '').replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); };
  function readLocal() { try { return JSON.parse(localStorage.getItem(localKey)) || {}; } catch (_) { return {}; } }
  function writeLocal(data) { try { localStorage.setItem(localKey, JSON.stringify(data)); } catch (_) {} }
  // Clé locale → identifiant de chapitre (« chapitres/… »). Deux formats coexistent :
  // « chapitres/01-x » (ce script) et « 01-x » (progress.js de Tetris et HTML5).
  function localId(k) { var b = k.replace(/\.html$/, ''); if (b.indexOf('chapitres/') === 0) return b; return state.lessons.indexOf('chapitres/' + b) !== -1 ? 'chapitres/' + b : null; }
  // { id: horodatage de la validation locale } (0 si l'ancienne valeur n'est pas une date).
  function localEntries() { var d = readLocal(); return Object.keys(d).reduce(function (o, k) { var id = localId(k); if (id) o[id] = Math.max(o[id] || 0, typeof d[k] === 'number' ? d[k] : 0); return o; }, {}); }
  function localCompleted() { var e = localEntries(); return Object.keys(e).reduce(function (o, id) { o[id] = true; return o; }, {}); }
  // Retire un chapitre de la progression locale, quel que soit le format de sa clé.
  function dropLocal(id) { var d = readLocal(); Object.keys(d).forEach(function (k) { if (localId(k) === id) delete d[k]; }); writeLocal(d); }
  function lessonUrl(id) { return courseBase + '/' + id + '.html'; }
  function style() {
    if (document.getElementById('sw-v23-style')) return;
    var s = document.createElement('style'); s.id = 'sw-v23-style';
    s.textContent = '.sw-v23{margin:1.25rem 0;padding:1rem;border:1px solid var(--border,#34443b);border-radius:12px;background:var(--surface,#111a15);color:inherit}.sw-v23-top{display:flex;gap:.8rem;align-items:center;justify-content:space-between;flex-wrap:wrap}.sw-v23-title{font-weight:700}.sw-v23-muted{opacity:.78;font-size:.92rem}.sw-v23-track{height:9px;background:rgba(128,150,135,.22);border-radius:99px;overflow:hidden;margin:.7rem 0}.sw-v23-track span{display:block;height:100%;background:var(--accent,#55c69a);width:0;transition:width .2s}.sw-v23-actions{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.8rem}.sw-v23 button,.sw-v23 a{cursor:pointer}.sw-v23 button{border:1px solid currentColor;border-radius:8px;padding:.6rem .9rem;background:transparent;color:inherit;font:inherit}.sw-v23 button.primary{background:var(--accent,#258b66);border-color:var(--accent,#258b66);color:#fff}.sw-v23-status{min-height:1.2em;font-size:.9rem;margin:.5rem 0 0}.sw-v23-done{color:#4cbd8c;font-weight:700}.sw-v23-resume{display:inline-block;margin-top:.5rem}';
    document.head.appendChild(s);
  }
  function ensureSupabase() {
    // La configuration (supabase.js) peut déjà être présente sans la bibliothèque : on vérifie les deux.
    var hasLib = function () { return !!(window.supabase && window.supabase.createClient); };
    if (window.SpriteWorksDB && hasLib()) return Promise.resolve();
    if (window.__swSupabaseLoading) return window.__swSupabaseLoading;   // chargement partagé avec activity-sync.js
    var prefix = location.pathname.split('/cours/')[0];
    return window.__swSupabaseLoading = new Promise(function (resolve, reject) {
      function loadConfig() { if (window.SpriteWorksDB) return resolve(); var c = document.createElement('script'); c.src = prefix + '/js/supabase.js'; c.onload = resolve; c.onerror = reject; document.head.appendChild(c); }
      if (window.supabase && window.supabase.createClient) return loadConfig();
      var cdn = document.createElement('script'); cdn.src = prefix + '/js/vendor/supabase.min.js'; cdn.onload = loadConfig; cdn.onerror = reject; document.head.appendChild(cdn);
    });
  }
  function getLessons() {
    if (lessonId) {
      return fetch(courseBase + '/index.html').then(function (r) { if (!r.ok) throw new Error('Sommaire introuvable'); return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        state.lessons = Array.from(new Set(Array.from(doc.querySelectorAll('.chapter-list a[href]')).map(function (a) { return a.getAttribute('href'); }).filter(function (href) { return /^chapitres\/[^?#]+\.html$/.test(href) && !/^chapitres\/00-/.test(href); }).map(function (href) { return href.replace(/\.html$/, ''); })));
      }).catch(function () { state.lessons = [lessonId]; });
    }
    state.lessons = Array.from(new Set(Array.from(document.querySelectorAll('.chapter-list a[href]')).map(function (a) { return a.getAttribute('href'); }).filter(function (href) { return /^chapitres\/[^?#]+\.html$/.test(href) && !/^chapitres\/00-/.test(href); }).map(function (href) { return href.replace(/\.html$/, ''); })));
    return Promise.resolve();
  }
  function percent() { var total = state.lessons.length; if (!total) return 0; return Math.round(Object.keys(state.completed).filter(function (id) { return state.completed[id] && state.lessons.indexOf(id) !== -1; }).length * 100 / total); }
  function paint(box, statusText) {
    var done = Object.keys(state.completed).filter(function (id) { return state.completed[id] && state.lessons.indexOf(id) !== -1; }).length;
    var pct = percent();
    var fill = box.querySelector('.sw-v23-track span'); if (fill) fill.style.width = pct + '%';
    var bar = box.querySelector('.sw-v23-track'); if (bar) bar.setAttribute('aria-valuenow', String(pct));
    var resumeLink = box.querySelector('.sw-v23-resume'); if (resumeLink && !lessonId) { var lastLesson = localStorage.getItem(lastKey); resumeLink.href = lastLesson ? lessonUrl(lastLesson) : (state.lessons[0] ? lessonUrl(state.lessons[0]) : '#'); }
    var label = box.querySelector('[data-sw-count]'); if (label) label.textContent = done + ' / ' + state.lessons.length + ' chapitres terminés · ' + pct + ' %';
    var btn = box.querySelector('[data-sw-complete]'); if (btn && !btn.dataset.legacy) { btn.textContent = state.completed[lessonId] ? '✓ Chapitre terminé (annuler)' : 'Marquer ce chapitre comme terminé'; btn.classList.toggle('primary', !state.completed[lessonId]); }
    var status = box.querySelector('.sw-v23-status'); if (status && statusText) status.textContent = statusText;
    // Cours à 0 % : rien à afficher. Sur la page du cours, la boîte est masquée ;
    // sur un chapitre, seul le bouton « Marquer ce chapitre comme terminé » reste visible.
    if (lessonId) box.classList.toggle('is-empty', pct === 0);
    else box.hidden = pct === 0;
  }
  function makeBox() {
    style();
    var box = document.createElement('section'); box.className = 'sw-v23'; box.setAttribute('aria-label', 'Progression de la formation');
    box.innerHTML = '<div class="sw-v23-top"><span class="sw-v23-title">Votre progression</span><span class="sw-v23-muted" data-sw-count></span></div><div class="sw-v23-track" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></div><div class="sw-v23-actions"></div><p class="sw-v23-status" role="status" aria-live="polite"></p>';
    return box;
  }
  // Écritures via les fonctions serveur (migration V3) : le pourcentage est calculé par Supabase.
  async function rpc(name, args) {
    var r = await state.db.rpc(name, args);
    if (r.error) throw r.error;
    return r.data;
  }
  // Après un clic sur « terminé » / « annuler » dans un chapitre.
  async function syncCurrent() {
    if (!state.user || !state.db || !lessonId) return;
    await rpc('sw_set_lesson_completed', { p_course: courseId, p_lesson: lessonId, p_completed: !!state.completed[lessonId] });
  }
  // Au chargement : ajoute la progression locale au compte (sans rien retirer) et note la dernière page ouverte.
  async function syncAll() {
    if (!state.user || !state.db) return;
    var done = Object.keys(state.completed).filter(function (id) { return state.completed[id] && state.lessons.indexOf(id) !== -1; });
    if (done.length) await rpc('sw_merge_completed_lessons', { p_course: courseId, p_lessons: done });
    await rpc('sw_touch_course', { p_course: courseId, p_last_lesson: lessonId });
  }
  async function setComplete(value, box) {
    if (!lessonId || state.busy) return;
    state.busy = true;
    if (value) state.completed[lessonId] = true; else delete state.completed[lessonId];
    var local = readLocal(); if (value) local[lessonId] = Date.now(); else delete local[lessonId]; writeLocal(local);
    paint(box, 'Enregistrement de votre progression…');
    try { await syncCurrent(); paint(box, state.user ? 'Progression synchronisée avec votre compte.' : 'Progression enregistrée sur cet appareil. Connectez-vous pour la synchroniser.'); }
    catch (e) { paint(box, 'Sauvegarde distante impossible : ' + (e.message || e)); }
    state.busy = false;
  }
  async function loadCloud(user) {
    state.user = user;
    if (!user) { state.completed = localCompleted(); return; }
    state.db = await window.SpriteWorksDB.getClient();
    var courseResult = await state.db.from('user_course_progress').select('last_lesson_id').eq('user_id', user.id).eq('course_id', courseId).maybeSingle();
    if (courseResult.error) throw courseResult.error;
    if (!lessonId && courseResult.data && courseResult.data.last_lesson_id) localStorage.setItem(lastKey, courseResult.data.last_lesson_id);
    var result = await state.db.from('user_lesson_progress').select('lesson_id,completed_at,updated_at').eq('user_id', user.id).eq('course_id', courseId);
    if (result.error) throw result.error;
    state.completed = {};
    var unchecked = {};
    (result.data || []).forEach(function (r) {
      if (r.completed_at) state.completed[r.lesson_id] = true;
      else unchecked[r.lesson_id] = Date.parse(r.updated_at) || 0;   // chapitre démarqué sur le compte, et quand
    });
    // Import de la progression locale vers le compte, sauf pour un chapitre démarqué
    // sur le compte APRÈS sa validation locale (annulation faite sur un autre appareil) :
    // dans ce cas, c'est l'annulation qui l'emporte et la copie locale est effacée.
    var local = localEntries();
    Object.keys(local).forEach(function (id) {
      if (state.completed[id]) return;
      if (unchecked[id] && unchecked[id] > local[id]) { dropLocal(id); return; }
      state.completed[id] = true;
    });
    syncLegacyButton();
    if (window.SW_AUTO_VALIDATION) {
      var have = localCompleted(), added = 0, dl = readLocal();
      Object.keys(state.completed).forEach(function (id) {
        if (state.completed[id] && !have[id] && state.lessons.indexOf(id) !== -1) { dl[id.replace(/^chapitres\//, '')] = Date.now(); added++; }
      });
      if (added) {
        writeLocal(dl);
        // Page verrouillée ou sommaire : recharger une fois pour appliquer la progression du compte.
        var once = 'sw-progress-reload:' + location.pathname, already = false;
        try { already = sessionStorage.getItem(once) === '1'; sessionStorage.setItem(once, '1'); } catch (_) { already = true; }
        if (!already && (!lessonId || document.querySelector('.lesson .callout.gate'))) location.reload();
      }
    }
  }
  // Bouton « Marquer comme terminé » de progress.js : il a été dessiné avant le chargement du compte.
  function syncLegacyButton() {
    var legacy = lessonId && document.querySelector('.pr-btn');
    if (!legacy) return;
    var done = !!state.completed[lessonId];
    if (legacy.hasAttribute('data-auto')) {      // validation automatique (cours HTML5) : progress.js gère l'affichage
      if (done && !localCompleted()[lessonId]) { var dd = readLocal(); dd[lessonId.replace(/^chapitres\//, '')] = Date.now(); writeLocal(dd); }
      if (window.SWProgressPaint) window.SWProgressPaint();
      return;
    }
    legacy.textContent = done ? '✔ Chapitre terminé (annuler)' : 'Marquer comme terminé';
    legacy.setAttribute('aria-pressed', done ? 'true' : 'false');
    legacy.classList.toggle('pr-done', done);
    // Garde progress.js cohérent au prochain clic (il lit l'état dans le stockage local).
    if (done && !localCompleted()[lessonId]) { var d = readLocal(); d[lessonId.replace(/^chapitres\//, '')] = Date.now(); writeLocal(d); }
  }
  // Chapitre 0 (prologue, fichier « chapitres/00-… ») : facultatif. Pas de boîte « Votre progression »,
  // et il est exclu du décompte (filtre dans getLessons), comme côté serveur (course_lessons).
  // La boîte est créée sans être insérée, pour que le reste du script fonctionne à l'identique.
  var isPrologue = !!lessonId && /^chapitres\/00-/.test(lessonId);
  function render() {
    var box;
    if (lessonId) {
      var legacy = document.querySelector('.pr-btn');
      box = makeBox();
      var actions = box.querySelector('.sw-v23-actions');
      if (legacy) {
        legacy.dataset.legacy = 'true';
        actions.appendChild(legacy);
        legacy.addEventListener('click', function () { setTimeout(function () { state.completed[lessonId] = legacy.classList.contains('pr-done') || /terminé/.test(legacy.textContent); if (!state.completed[lessonId]) delete state.completed[lessonId]; syncCurrent().then(function () { paint(box, 'Progression synchronisée.'); }).catch(function (e) { paint(box, 'Erreur de synchronisation : ' + e.message); }); paint(box); }, 50); });
      } else {
        var btn = document.createElement('button'); btn.type = 'button'; btn.dataset.swComplete = 'true'; btn.addEventListener('click', function () { setComplete(!state.completed[lessonId], box); }); actions.appendChild(btn);
      }
      window.addEventListener('sw:chapter-complete', function () {
        state.completed[lessonId] = true;
        syncCurrent().then(function () { paint(box, state.user ? 'Chapitre validé et enregistré sur votre compte.' : 'Chapitre validé sur cet appareil. Connectez-vous pour le retrouver ailleurs.'); })
          .catch(function (e) { paint(box, 'Sauvegarde distante impossible : ' + (e.message || e)); });
        paint(box);
      });
      var host = document.querySelector('.lesson-nav') || document.querySelector('.section-container') || document.querySelector('main');
      // Module verrouillé (écran « 🔒 Module N verrouillé » de gate.js) : pas de boîte non plus.
      var isLocked = !!document.querySelector('.lesson .callout.gate');
      if (host && !isPrologue && !isLocked) host.parentNode.insertBefore(box, host.classList.contains('lesson-nav') ? host : host.querySelector('.lesson-nav') || null);
    } else {
      box = makeBox();
      var actions2 = box.querySelector('.sw-v23-actions');
      var last = localStorage.getItem(lastKey);
      var resume = document.createElement('a'); resume.className = 'btn btn-primary sw-v23-resume'; resume.href = last ? lessonUrl(last) : (state.lessons[0] ? lessonUrl(state.lessons[0]) : '#'); resume.textContent = 'Reprendre mon cours'; actions2.appendChild(resume);
      var target = document.querySelector('.course-meta') || document.querySelector('.section-header');
      if (target) target.insertAdjacentElement('afterend', box);
      document.querySelectorAll('.chapter-list a[href]').forEach(function (a) { if (/^chapitres\/[^?#]+\.html$/.test(a.getAttribute('href') || '')) a.addEventListener('click', function () { localStorage.setItem(lastKey, a.getAttribute('href').replace(/\.html$/, '')); }); });
    }
    paint(box);
    return box;
  }
  Promise.resolve().then(getLessons).then(function () {
    if (!lessonId && !state.lessons.length) return;
    if (!lessonId) { var first = state.lessons[0]; if (first && !localStorage.getItem(lastKey)) localStorage.setItem(lastKey, first); }
    if (lessonId) localStorage.setItem(lastKey, lessonId);
    state.completed = localCompleted();
    var box = render();
    return ensureSupabase().then(function () { return window.SpriteWorksDB.getClient(); }).then(function (db) {
      state.db = db;
      return db.auth.getSession().then(function (r) { return loadCloud(r.data && r.data.session && r.data.session.user); });
    }).then(function () { if (state.user) return syncAll(); }).then(function () { 
        paint(box, state.user ? 'Progression chargée et synchronisée avec votre compte.' : 'Progression locale. Connectez-vous pour la retrouver sur vos autres appareils.'); })
      .catch(function (e) { 
        paint(box, 'Mode local : ' + (e.message || 'service distant indisponible')); });
  });
})();
