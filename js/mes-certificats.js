/* SpriteWorks — « Mes certificats » : certificats obtenus et examens ouverts.
   Lecture seule : les règles RLS de Supabase ne renvoient que les certificats du membre connecté. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var df = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function link(href, text, cls) { var a = el('a', text, cls); a.href = href; return a; }
  function prettyCode(code) { return 'SW-' + String(code).match(/.{1,4}/g).join('-'); }
  function verifyUrl(code) { return new URL('certificat.html?code=' + encodeURIComponent(code), location.href).href; }
  function say(text, error) { var s = $('certStatus'); s.textContent = text || ''; s.dataset.error = error ? 'true' : 'false'; }

  function renderCertificates(certs, titles) {
    var list = $('certList'); list.textContent = '';
    $('certCount').textContent = certs.length;
    if (!certs.length) {
      list.appendChild(el('p', 'Vous n’avez pas encore de certificat. Choisissez un examen ci-dessous : il est gratuit.', 'empty-learning'));
      return;
    }
    certs.forEach(function (c) {
      var card = el('article', null, 'academy-panel cert-card' + (c.revoked_at ? ' is-revoked' : ''));
      card.appendChild(el('span', c.revoked_at ? 'Certificat révoqué' : 'Certificat obtenu', 'cert-kicker'));
      card.appendChild(el('h3', titles[c.course_id] || c.course_id));
      card.appendChild(el('p', 'Délivré le ' + df.format(new Date(c.issued_at)) + ' · score ' + c.score + ' %', 'muted-note'));
      card.appendChild(el('p', prettyCode(c.code), 'cert-code'));
      var actions = el('div', null, 'cert-actions');
      actions.appendChild(link('certificat.html?code=' + encodeURIComponent(c.code), 'Voir et imprimer', 'btn btn-primary btn-sm'));
      var copy = el('button', 'Copier le lien de vérification', 'btn btn-outline btn-sm'); copy.type = 'button';
      copy.addEventListener('click', function () {
        var url = verifyUrl(c.code);
        var done = function () { copy.textContent = 'Lien copié'; setTimeout(function () { copy.textContent = 'Copier le lien de vérification'; }, 2500); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Lien de vérification :', url); });
        else prompt('Lien de vérification :', url);
      });
      actions.appendChild(copy);
      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  function renderExams(exams, titles, owned, statuses) {
    statuses = statuses || {};
    var list = $('examList'); list.textContent = '';
    var open = exams.filter(function (e) { return !owned[e.course_id]; });
    if (!open.length) {
      list.appendChild(el('p', exams.length ? 'Vous avez obtenu tous les certificats disponibles. D’autres examens arriveront avec les prochaines formations.'
        : 'Aucun examen n’est encore ouvert. Les premiers arrivent très bientôt.', 'empty-learning'));
      return;
    }
    open.forEach(function (e) {
      var card = el('article', null, 'academy-panel cert-card');
      card.appendChild(el('span', 'Examen gratuit', 'cert-kicker'));
      card.appendChild(el('h3', titles[e.course_id] || e.title));
      card.appendChild(el('p', e.question_count + ' questions · ' + e.duration_minutes + ' min · ' + e.pass_percent + ' % pour réussir', 'muted-note'));
      var st = statuses[e.course_id];
      var ready = !st || st.course_completed || st.passed;
      if (st && !st.passed) {
        var done = Number(st.lessons_done || 0), total = Number(st.lessons_total || 0);
        card.appendChild(el('p', st.course_completed ? 'Formation terminée : l’examen est ouvert.'
          : 'Formation : ' + done + ' / ' + total + ' chapitres validés. L’examen s’ouvre à la fin.', 'cert-progress' + (st.course_completed ? ' is-done' : '')));
      }
      var actions = el('div', null, 'cert-actions');
      if (ready) {
        actions.appendChild(link('examen.html?cours=' + encodeURIComponent(e.course_id), st && st.passed ? 'Obtenir mon certificat' : 'Passer l’examen', 'btn btn-primary btn-sm'));
        actions.appendChild(link('cours/' + e.course_id + '/index.html', 'Revoir la formation', 'btn btn-outline btn-sm'));
      } else {
        actions.appendChild(link('cours/' + e.course_id + '/index.html', 'Continuer la formation', 'btn btn-primary btn-sm'));
        actions.appendChild(link('examen.html?cours=' + encodeURIComponent(e.course_id), 'Voir l’examen', 'btn btn-outline btn-sm'));
      }
      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  async function init() {
    var db;
    try { db = await window.SpriteWorksDB.getClient(); }
    catch (e) { return say('Le service est momentanément indisponible : ' + (e.message || e), true); }

    var session = (await db.auth.getSession()).data.session;
    var results = await Promise.all([
      db.from('exams').select('course_id,title,question_count,pass_percent,duration_minutes').eq('published', true),
      db.from('courses').select('id,title'),
      session ? db.from('certificates').select('code,course_id,score,issued_at,revoked_at').order('issued_at', { ascending: false })
              : Promise.resolve({ data: [] })
    ]);
    // Un échec sur les certificats n'empêche pas d'afficher les examens ouverts (et inversement).
    var certError = results[2].error, examError = results[0].error || results[1].error;

    var titles = {}; (results[1].data || []).forEach(function (c) { titles[c.id] = c.title; });
    var certs = results[2].data || [];
    var owned = {}; certs.forEach(function (c) { if (!c.revoked_at) owned[c.course_id] = true; });

    $('certMine').hidden = !session || !!certError;
    $('certLogin').hidden = !!session;
    if (session && !certError) renderCertificates(certs, titles);
    // Avancement de chaque formation dont l'examen est ouvert (membres connectés).
    var statuses = {};
    if (session && !examError) {
      var open = (results[0].data || []).filter(function (e) { return !owned[e.course_id]; });
      var st = await Promise.all(open.map(function (e) { return db.rpc('sw_certificate_status', { p_course: e.course_id }); }));
      st.forEach(function (r, i) { if (!r.error && r.data) statuses[open[i].course_id] = r.data; });
    }
    renderExams(results[0].data || [], titles, owned, statuses);
    var problems = [];
    if (certError) problems.push('vos certificats n’ont pas pu être chargés (' + certError.message + ')');
    if (examError) problems.push('la liste des examens n’a pas pu être chargée (' + examError.message + ')');
    say(problems.length ? 'Désolé : ' + problems.join(' ; ') + '. Réessayez dans un instant.' : '', problems.length > 0);
  }

  init();
})();
