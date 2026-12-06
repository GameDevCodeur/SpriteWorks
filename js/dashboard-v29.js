/* SpriteWorks Academy V2.9 — tableau de bord apprenant enrichi.
   Lecture des données personnelles sous RLS existante. Aucune migration SQL requise. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const status = $('dashboard-status');
  const say = (text, error = false) => {
    if (!status) return;
    status.textContent = text;
    status.dataset.state = error ? 'error' : 'info';
  };
  const pct = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const dateText = (value) => {
    if (!value) return 'Date inconnue';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date inconnue' : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date);
  };
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined && text !== null) el.textContent = String(text);
    if (className) el.className = className;
    return el;
  };
  const safeCourseHref = (id) => `cours/${encodeURIComponent(String(id))}/index.html`;
  // learning-activities-v24.js enregistre le score des quiz en pourcentage (0-100),
  // et total_questions = nombre de questions posées.
  const quizPercent = (q) => {
    const score = Number(q && q.score);
    return Number.isFinite(score) ? pct(score) : null;
  };
  // « chapitres/03-listes-et-liens » → « Chapitre 3 · Listes et liens »
  const lessonLabel = (id) => {
    const raw = String(id || '').split('/').pop().replace(/\.html$/, '');
    const m = raw.match(/^(\d+)-(.+)$/);
    if (!m) return raw || 'Chapitre';
    const words = m[2].replace(/-/g, ' ');
    return `Chapitre ${Number(m[1])} · ${words.charAt(0).toUpperCase()}${words.slice(1)}`;
  };
  // Identifiants de quiz et d'exercices : « quiz-general », « test-entree », « test-module-2 »,
  // « chapitres/03-listes-et-liens » (quiz du chapitre), « chapitres/03-listes-et-liens#1 » (exercice 1).
  const activityLabel = (id, kind) => {
    const raw = String(id || '');
    if (raw === 'quiz-general') return 'Quiz général';
    if (raw === 'test-entree') return 'Test d’entrée du cours';
    const mod = raw.match(/^test-module-(\d+)$/);
    if (mod) return `Test d’entrée du module ${Number(mod[1])}`;
    if (raw.startsWith('chapitres/')) {
      const [path, num] = raw.split('#');
      const base = lessonLabel(path);
      if (kind === 'exercise') {
        if (num && num.startsWith('bonus-')) return `${base} · exercice bonus ${num.slice(6)}`;
        return num && num !== '1' ? `${base} · exercice ${num}` : base;
      }
      return `Quiz · ${base}`;
    }
    return raw || (kind === 'exercise' ? 'Exercice' : 'Quiz');
  };

  function renderAchievements(rows) {
    const target = $('achievement-list');
    if (!target) return;
    target.replaceChildren();
    if (!rows || !rows.length) {
      target.textContent = 'Aucun badge débloqué pour le moment. Continue tes cours !';
      return;
    }
    rows.forEach((badge) => {
      const item = node('article', null, 'sw-achievement');
      item.append(node('span', badge.icon || '🏅', 'sw-achievement-icon'));
      const content = node('div');
      content.append(node('strong', badge.title || badge.code || 'Badge'));
      content.append(node('p', badge.description || ''));
      if (badge.unlocked_at) content.append(node('small', `Débloqué le ${dateText(badge.unlocked_at)}`, 'muted-note'));
      item.append(content);
      target.append(item);
    });
  }

  function renderStats(rows, quizzes, exercises, lessons) {
    const total = rows.length;
    const completed = rows.filter(r => pct(r.progress_percent) >= 100 || Boolean(r.completed_at)).length;
    const average = total ? Math.round(rows.reduce((sum, r) => sum + pct(r.progress_percent), 0) / total) : 0;
    const scored = (quizzes || []).map(quizPercent).filter(v => v !== null);
    const quizAverage = scored.length ? Math.round(scored.reduce((sum, v) => sum + v, 0) / scored.length) : null;
    if ($('stat-started')) $('stat-started').textContent = String(total);
    if ($('stat-completed')) $('stat-completed').textContent = String(completed);
    if ($('stat-average')) $('stat-average').textContent = `${average}%`;
    if ($('stat-quiz-average')) $('stat-quiz-average').textContent = quizAverage === null ? '—' : `${quizAverage}%`;
    const bar = $('overall-progress');
    if (bar) {
      bar.style.width = `${average}%`;
      const track = bar.closest('[role="progressbar"]');
      if (track) track.setAttribute('aria-valuenow', String(average));
    }
    // Exercices réussis : identifiants distincts (une réussite répétée ne compte qu'une fois).
    const exerciseCount = $('stat-exercises');
    if (exerciseCount) exerciseCount.textContent = String(new Set((exercises || []).map(ex => `${ex.course_id}/${ex.exercise_id}`)).size);
    if ($('stat-lessons')) $('stat-lessons').textContent = String((lessons || []).filter(item => Boolean(item.completed_at)).length);
  }

  function renderCourses(rows, titles) {
    const target = $('dashboard-courses');
    if (!target) return;
    target.replaceChildren();
    if (!rows.length) { target.textContent = 'Tu n’as pas encore commencé de formation. Découvre le catalogue pour choisir ton premier cours.'; return; }
    rows.slice().sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0)).forEach((course) => {
      const progress = pct(course.progress_percent);
      const card = node('article', null, 'dashboard-course');
      const head = node('div', null, 'dashboard-course-head');
      head.append(node('h3', titles[course.course_id] || course.course_id));
      head.append(node('strong', `${progress}%`));
      card.append(head);
      const track = node('div', null, 'dashboard-course-track');
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-label', `Progression ${titles[course.course_id] || course.course_id}`);
      track.setAttribute('aria-valuemin', '0'); track.setAttribute('aria-valuemax', '100'); track.setAttribute('aria-valuenow', String(progress));
      const fill = node('span'); fill.style.width = `${progress}%`; track.append(fill); card.append(track);
      const foot = node('div', null, 'dashboard-course-foot');
      foot.append(node('span', progress >= 100 ? 'Formation terminée' : `Mis à jour : ${dateText(course.updated_at || course.created_at)}`));
      const link = node('a', progress >= 100 ? 'Revoir le cours' : 'Continuer');
      link.href = safeCourseHref(course.course_id); link.className = 'btn btn-outline btn-sm'; foot.append(link);
      card.append(foot); target.append(card);
    });
  }

  function renderLessonHistory(rows, titles) {
    const target = $('dashboard-lessons'); if (!target) return;
    target.replaceChildren();
    const completed = rows.filter(item => Boolean(item.completed_at))
      .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));
    if (!completed.length) { target.textContent = 'Aucun chapitre validé pour le moment.'; return; }
    const list = node('ul', null, 'dashboard-history-list');
    completed.slice(0, 8).forEach(item => {
      const li = node('li'); const details = node('div');
      details.append(node('strong', titles[item.course_id] || item.course_id));
      details.append(node('span', `${lessonLabel(item.lesson_id)} · ${dateText(item.completed_at)}`));
      li.append(details, node('strong', 'Validé', 'is-success')); list.append(li);
    });
    target.append(list);
  }

  function renderQuizHistory(rows, titles) {
    const target = $('dashboard-quizzes'); if (!target) return;
    target.replaceChildren();
    const generalRows = rows.filter(q => !String(q.quiz_id || '').startsWith('chapitres/'));
    if (!generalRows.length) { target.textContent = 'Aucun quiz général ou test de module enregistré pour le moment. Les quiz des chapitres sont regroupés dans « Mes exercices ». '; return; }
    const list = node('ul', null, 'dashboard-history-list');
    generalRows.slice(0, 8).forEach(q => {
      const total = Number(q.total_questions) || 0;
      const percent = quizPercent(q);
      let label = 'Résultat indisponible';
      if (percent !== null) {
        label = total > 0 ? `${Math.round(percent * total / 100)} / ${total} (${percent} %)` : `${percent} %`;
      }
      const li = node('li');
      const details = node('div');
      details.append(node('strong', titles[q.course_id] || q.course_id));
      details.append(node('span', `${activityLabel(q.quiz_id, 'quiz')} · ${dateText(q.created_at)}`));
      li.append(details, node('strong', label)); list.append(li);
    });
    target.append(list);
  }

  function renderExerciseHistory(rows, quizzes, titles, passedExercises) {
    const target = $('dashboard-exercises'); if (!target) return;
    target.replaceChildren();
    // Dès qu'un exercice est réussi, masquer toutes ses anciennes tentatives « À retravailler ».
    const passedKeys = new Set((passedExercises || []).map(ex => `${ex.course_id}/${ex.exercise_id}`));
    const visibleExercises = (rows || []).filter(ex => ex.passed || !passedKeys.has(`${ex.course_id}/${ex.exercise_id}`));
    const chapterQuizzes = (quizzes || []).filter(q => String(q.quiz_id || '').startsWith('chapitres/'));
    const chapterExercises = visibleExercises.filter(ex => String(ex.exercise_id || '').startsWith('chapitres/'));
    const otherExercises = visibleExercises.filter(ex => !String(ex.exercise_id || '').startsWith('chapitres/'));

    function appendGroup(title, entries, kind) {
      const section = node('section', null, 'dashboard-activity-group');
      section.append(node('h3', title));
      if (!entries.length) {
        section.append(node('p', kind === 'quiz' ? 'Aucun quiz de chapitre enregistré.' : 'Aucun exercice de chapitre enregistré.'));
      } else {
        const list = node('ul', null, 'dashboard-history-list');
        entries.slice(0, 8).forEach(item => {
          const isQuiz = kind === 'quiz';
          const id = isQuiz ? item.quiz_id : item.exercise_id;
          const li = node('li');
          const details = node('div');
          details.append(node('strong', titles[item.course_id] || item.course_id));
          details.append(node('span', activityLabel(id, isQuiz ? 'quiz' : 'exercise') + ' · ' + dateText(item.created_at)));
          const percent = isQuiz ? quizPercent(item) : null;
          const result = isQuiz ? (percent === null ? 'Résultat indisponible' : percent + ' %') : (item.passed ? 'Réussi' : 'À retravailler');
          const resultClass = !isQuiz && item.passed ? 'is-success' : (!isQuiz && !item.passed ? 'is-pending' : '');
          li.append(details, node('strong', result, resultClass));
          list.append(li);
        });
        section.append(list);
      }
      target.append(section);
    }
    appendGroup('Quiz des chapitres', chapterQuizzes, 'quiz');
    appendGroup('Exercices des chapitres', chapterExercises, 'exercise');
    if (otherExercises.length) appendGroup('Autres exercices', otherExercises, 'exercise');
  }

  function renderCertificates(rows, titles) {
    const target = $('dashboard-certificates'); if (!target) return;
    target.replaceChildren();
    if (!rows.length) { target.textContent = 'Aucun certificat obtenu pour le moment. Termine une formation éligible puis passe son examen.'; return; }
    rows.forEach(cert => {
      const item = node('article', null, 'dashboard-certificate');
      item.append(node('strong', titles[cert.course_id] || cert.course_id));
      item.append(node('span', cert.revoked_at ? 'Certificat révoqué' : `Obtenu le ${dateText(cert.issued_at)} · ${cert.score}%`));
      if (!cert.revoked_at && cert.code) {
        const link = node('a', 'Voir le certificat'); link.href = `certificat.html?code=${encodeURIComponent(cert.code)}`; item.append(link);
      }
      target.append(item);
    });
  }

  async function optionalQuery(promise, label, warnings) {
    try {
      const result = await promise;
      if (result.error) { warnings.push(`${label} : ${result.error.message}`); return []; }
      return result.data || [];
    } catch (error) { warnings.push(`${label} : ${error.message || error}`); return []; }
  }

  async function init() {
    say('Initialisation de ton espace personnel…');
    if (!window.SpriteWorksDB || typeof window.SpriteWorksDB.getClient !== 'function') return say('Initialisation Supabase introuvable. Vérifie js/supabase.js.', true);
    let client;
    try { client = await window.SpriteWorksDB.getClient(); }
    catch (error) { return say(`Erreur Supabase : ${error.message}`, true); }
    if (!client || !client.auth || !client.from || !client.rpc) return say('Le client Supabase est incomplet.', true);
    let authData;
    try {
      const auth = await client.auth.getUser();
      if (auth.error || !auth.data || !auth.data.user) {
        say('Connecte-toi pour accéder à ton tableau de bord.', true);
        if (status) {
          const login = node('a', 'Se connecter', 'btn btn-primary btn-sm');
          login.href = 'connexion.html';
          status.append(' ', login);
        }
        ['dashboard-courses', 'dashboard-lessons', 'dashboard-quizzes', 'dashboard-exercises', 'dashboard-certificates', 'achievement-list']
          .forEach(id => { if ($(id)) $(id).textContent = 'Disponible une fois connecté.'; });
        return;
      }
      authData = auth.data;
    } catch (error) { return say(`Vérification de la connexion impossible : ${error.message}`, true); }

    say('Chargement de tes données…');
    const userId = authData.user.id;
    const warnings = [];
    const core = await client.from('user_course_progress').select('course_id,progress_percent,completed_at,last_lesson_id,created_at,updated_at').eq('user_id', userId);
    if (core.error) return say(`Impossible de charger la progression : ${core.error.message}`, true);
    const rows = core.data || [];
    const [lessons, quizzes, exercises, passedExercises, certificates, courses] = await Promise.all([
      optionalQuery(client.from('user_lesson_progress').select('course_id,lesson_id,completed_at,updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1000), 'Chapitres validés', warnings),
      optionalQuery(client.from('user_quiz_attempts').select('course_id,quiz_id,score,total_questions,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(30), 'Historique des quiz', warnings),
      optionalQuery(client.from('user_exercise_submissions').select('course_id,exercise_id,passed,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(30), 'Historique des exercices', warnings),
      optionalQuery(client.from('user_exercise_submissions').select('course_id,exercise_id').eq('user_id', userId).eq('passed', true).limit(1000), 'Exercices réussis', warnings),
      optionalQuery(client.from('certificates').select('code,course_id,score,issued_at,revoked_at').eq('user_id', userId).order('issued_at', { ascending: false }).limit(12), 'Certificats', warnings),
      optionalQuery(client.from('courses').select('id,title'), 'Catalogue des formations', warnings)
    ]);
    const titles = {}; courses.forEach(course => { titles[course.id] = course.title; });
    renderStats(rows, quizzes, passedExercises, lessons);
    renderCourses(rows, titles);
    renderLessonHistory(lessons, titles);
    renderQuizHistory(quizzes, titles);
    renderExerciseHistory(exercises, quizzes, titles, passedExercises);
    renderCertificates(certificates, titles);

    say('Synchronisation des récompenses…');
    try {
      const result = await client.rpc('sw_v25_sync_achievements');
      if (result.error) warnings.push(`Badges : ${result.error.message}`);
      else renderAchievements(result.data || []);
    } catch (error) { warnings.push(`Badges : ${error.message || error}`); renderAchievements([]); }
    say(warnings.length ? `Tableau de bord chargé avec certaines données indisponibles : ${warnings.join(' ; ')}` : 'Ton tableau de bord est à jour.', warnings.length > 0);
  }
  document.addEventListener('DOMContentLoaded', init);
})();
