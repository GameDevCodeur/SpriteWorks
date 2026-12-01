/* SpriteWorks — envoi des résultats d'entraînement au compte (V2.9.2).
   Écoute deux événements émis par les cours :
     sw:quiz-finished     { quizId, good, total }   (quiz.js : quiz de chapitre et tests de module)
     sw:exercise-passed   { exerciseId }            (progress.js : première réussite d'un exercice)
   Si l'élève est connecté, le résultat est ajouté à user_quiz_attempts ou user_exercise_submissions
   (politiques V3 : ajout seulement, chacun ses lignes). Sinon rien n'est envoyé : la progression
   reste dans le navigateur comme avant. En cas d'échec réseau, le résultat est gardé dans une file
   locale et renvoyé au prochain chargement d'une page de cours.
   Ces résultats servent au tableau de bord ; ils ne comptent jamais pour un certificat. */
(function () {
  'use strict';
  var m = location.pathname.match(/\/cours\/([^\/]+)\/(.*)$/);
  if (!m) return;
  var COURSE = m[1];
  var QKEY = 'spriteworks-sync-queue';
  var MAX_QUEUE = 50;

  function readQueue() { try { var q = JSON.parse(localStorage.getItem(QKEY)); return Array.isArray(q) ? q : []; } catch (e) { return []; } }
  function writeQueue(q) { try { if (q.length) localStorage.setItem(QKEY, JSON.stringify(q.slice(-MAX_QUEUE))); else localStorage.removeItem(QKEY); } catch (e) {} }

  // Chargement paresseux et partagé de Supabase (évite un second client si course-progress-v23.js l'a déjà fait).
  function ensureSupabase() {
    var hasLib = function () { return !!(window.supabase && window.supabase.createClient); };
    if (window.SpriteWorksDB && hasLib()) return Promise.resolve();
    if (window.__swSupabaseLoading) return window.__swSupabaseLoading;
    var prefix = location.pathname.split('/cours/')[0];
    window.__swSupabaseLoading = new Promise(function (resolve, reject) {
      function loadConfig() { if (window.SpriteWorksDB) return resolve(); var c = document.createElement('script'); c.src = prefix + '/js/supabase.js'; c.onload = resolve; c.onerror = reject; document.head.appendChild(c); }
      if (hasLib()) return loadConfig();
      var s = document.createElement('script'); s.src = prefix + '/js/vendor/supabase.min.js'; s.onload = loadConfig; s.onerror = reject; document.head.appendChild(s);
    });
    return window.__swSupabaseLoading;
  }

  // Ne contacte Supabase que si une session existe dans ce navigateur (pas de requête pour un visiteur).
  function hasStoredSession() {
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k)) return true; } } catch (e) {}
    return false;
  }

  function getUserAndDb() {
    if (!hasStoredSession()) return Promise.resolve(null);
    return ensureSupabase()
      .then(function () { return window.SpriteWorksDB.getClient(); })
      .then(function (db) {
        return db.auth.getSession().then(function (r) {
          var user = r && r.data && r.data.session && r.data.session.user;
          return user ? { db: db, user: user } : null;
        });
      })
      .catch(function () { return null; });
  }

  function insertRow(ctx, item) {
    var row = Object.assign({ user_id: ctx.user.id }, item.row);
    return ctx.db.from(item.table).insert(row).then(function (r) { if (r && r.error) throw r.error; });
  }

  var busy = false;
  function flush(extra) {
    var queue = readQueue();
    if (extra) queue.push(extra);
    if (!queue.length) return;
    writeQueue(queue);
    if (busy) return;
    busy = true;
    getUserAndDb().then(function (ctx) {
      if (!ctx) return; // session expirée : la file attend la prochaine connexion (50 résultats au plus)
      var pending = readQueue(), kept = [];
      return pending.reduce(function (p, it) {
        return p.then(function () {
          if (it.user && it.user !== ctx.user.id) return; // résultat d'un autre compte sur ce navigateur : ignoré
          return insertRow(ctx, it).catch(function (err) {
            // Erreur définitive (droits, contrainte) : inutile de réessayer indéfiniment.
            var code = err && (err.code || '');
            if (!/^(42501|23|22)/.test(String(code))) kept.push(it);
            try { console.warn('[SpriteWorks] Résultat non synchronisé :', err && err.message || err); } catch (e) {}
          });
        });
      }, Promise.resolve()).then(function () { writeQueue(kept); });
    }).catch(function () {}).then(function () { busy = false; });
  }

  // Identifiant du compte connecté, lu dans la session stockée (sans requête réseau).
  function currentUserTag() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.*-auth-token$/.test(k)) { var v = JSON.parse(localStorage.getItem(k)); return (v && v.user && v.user.id) || ''; }
      }
    } catch (e) {}
    return '';
  }

  window.addEventListener('sw:quiz-finished', function (e) {
    var d = e.detail || {}, total = Number(d.total) || 0, good = Number(d.good) || 0;
    if (!d.quizId || total <= 0) return;
    if (!hasStoredSession()) return; // visiteur : rien à envoyer
    flush({
      table: 'user_quiz_attempts', user: currentUserTag(), at: Date.now(),
      row: {
        course_id: COURSE,
        quiz_id: String(d.quizId).slice(0, 120),
        score: Math.round(100 * good / total),       // même convention que learning-activities-v24.js : pourcentage
        total_questions: total,
        answers: { good: good, total: total }
      }
    });
  });

  window.addEventListener('sw:exercise-passed', function (e) {
    var d = e.detail || {};
    if (!d.exerciseId || !hasStoredSession()) return;
    flush({
      table: 'user_exercise_submissions', user: currentUserTag(), at: Date.now(),
      row: {
        course_id: COURSE,
        exercise_id: String(d.exerciseId).slice(0, 120),
        passed: true,
        code: typeof d.code === 'string' ? d.code.slice(0, 20000) : null,
        feedback: { source: 'chapitre' }
      }
    });
  });

  // Renvoie ce qui n'a pas pu partir lors d'une visite précédente.
  if (readQueue().length) {
    if (document.readyState === 'complete') setTimeout(flush, 1500);
    else window.addEventListener('load', function () { setTimeout(flush, 1500); });
  }
})();
