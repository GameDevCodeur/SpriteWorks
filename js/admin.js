/* SpriteWorks — tableau de bord admin : vue d'ensemble et sauvegarde de la base.
   L'accès est contrôlé par Supabase (fonctions sw_is_admin, sw_admin_overview, sw_admin_export) :
   cette page n'affiche rien d'autre que ce que la base accepte de renvoyer. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var status = $('adminStatus');
  var nf = new Intl.NumberFormat('fr-FR');
  var df = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
  var urls = [];
  var db;
  var currentAdminUserId = null;

  function say(text, error) { status.textContent = text; status.dataset.error = error ? 'true' : 'false'; status.hidden = !text; }
  function deny(text, showLogin) {
    say('');
    $('adminDenied').hidden = false; $('adminApp').hidden = true;
    $('adminDeniedText').textContent = text;
    $('adminLoginLink').hidden = !showLogin;
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function plural(n, one, many) { return nf.format(n) + ' ' + (Number(n) > 1 ? many : one); }
  function sizeText(bytes) { return bytes < 1024 * 1024 ? nf.format(Math.round(bytes / 1024)) + ' Ko' : nf.format(Math.round(bytes / 1024 / 102.4) / 10) + ' Mo'; }
  function stamp(d) { var p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + 'h' + p(d.getMinutes()); }
  function fileUrl(text, type) { var u = URL.createObjectURL(new Blob([text], { type: type })); urls.push(u); return u; }

  function activateAdminTab(tab) {
    document.querySelectorAll('[data-admin-panel]').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-admin-panel') !== tab;
    });
    document.querySelectorAll('[data-admin-tab]').forEach(function (button) {
      var active = button.getAttribute('data-admin-tab') === tab;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  function renderOverview(o) {
    var rows = (o.tables || []).reduce(function (s, t) { return s + Number(t.rows || 0); }, 0);
    $('statSize').textContent = o.database_bytes ? sizeText(Number(o.database_bytes)) : (o.database_size || '—');
    $('statTables').textContent = nf.format((o.tables || []).length);
    $('statRows').textContent = nf.format(rows);
    $('statUsers').textContent = nf.format(o.user_count || 0);

    var body = $('tableList'); body.textContent = '';
    (o.tables || []).slice().sort(function (a, b) { return b.rows - a.rows || a.name.localeCompare(b.name); }).forEach(function (t) {
      var tr = el('tr'); var th = el('th'); th.scope = 'row'; th.appendChild(el('code', t.name));
      tr.appendChild(th); tr.appendChild(el('td', nf.format(t.rows), 'num'));
      if (!Number(t.rows)) tr.className = 'is-empty';
      body.appendChild(tr);
    });

    var log = $('backupLog'); log.textContent = '';
    if (!o.backups || !o.backups.length) { log.appendChild(el('li', 'Aucune sauvegarde pour l’instant.', 'muted-note')); return; }
    o.backups.forEach(function (b) {
      var li = el('li');
      li.appendChild(el('strong', df.format(new Date(b.created_at))));
      li.appendChild(el('span', plural(b.row_count, 'ligne', 'lignes') + ' · ' + plural(b.table_count, 'table', 'tables') + ' · ' + plural(b.user_count, 'compte', 'comptes') + (b.user_email ? ' · par ' + b.user_email : ''), 'muted-note'));
      log.appendChild(li);
    });
  }

  async function loadOverview() {
    var r = await db.rpc('sw_admin_overview');
    if (r.error) throw r.error;
    renderOverview(r.data);
  }

  function renderCourses(courses) {
    var body = $('courseList');
    body.textContent = '';
    if (!courses || !courses.length) {
      var empty = el('tr');
      var cell = el('td', 'Aucune formation enregistrée.');
      cell.colSpan = 4;
      empty.appendChild(cell);
      body.appendChild(empty);
      return;
    }
    courses.forEach(function (course) {
      var tr = el('tr');
      var name = el('th');
      name.scope = 'row';
      name.appendChild(el('strong', course.title || course.id));
      name.appendChild(el('small', course.slug || course.id, 'admin-exam-id'));
      var chapters = el('td', nf.format(Number(course.lesson_count || 0)));
      var state = el('td');
      state.appendChild(el('span', course.published ? 'Publiée' : 'Non publiée',
        'admin-exam-state ' + (course.published ? 'is-published' : 'is-unpublished')));
      var action = el('td');
      var button = el('button', null, 'admin-course-switch');
      button.type = 'button';
      button.setAttribute('role', 'switch');
      button.setAttribute('aria-checked', course.published ? 'true' : 'false');
      button.setAttribute('aria-label', (course.published ? 'Désactiver ' : 'Activer ') + (course.title || course.id));
      button.title = course.published ? 'Formation activée — cliquer pour désactiver' : 'Formation désactivée — cliquer pour activer';
      button.appendChild(el('span', null, 'admin-course-switch-track'));
      button.appendChild(el('span', course.published ? 'Activée' : 'Désactivée', 'admin-course-switch-label'));
      button.addEventListener('click', function () { toggleCourse(course, button); });
      action.appendChild(button);
      tr.appendChild(name); tr.appendChild(chapters); tr.appendChild(state); tr.appendChild(action);
      body.appendChild(tr);
    });
  }

  async function loadCourses() {
    var statusNode = $('courseManagementStatus');
    statusNode.textContent = 'Chargement des formations…';
    var r = await db.rpc('sw_admin_list_courses');
    if (r.error) throw r.error;
    var courses = (r.data || []).map(function (course) {
      course.lesson_count = 0;
      return course;
    });
    // Le nombre de chapitres est une information complémentaire ; son indisponibilité
    // ne doit pas empêcher la gestion de la publication.
    var counts = await db.from('course_lessons').select('course_id');
    if (!counts.error && counts.data) {
      var byCourse = {};
      counts.data.forEach(function (row) { byCourse[row.course_id] = (byCourse[row.course_id] || 0) + 1; });
      courses.forEach(function (course) { course.lesson_count = byCourse[course.id] || 0; });
    }
    renderCourses(courses);
    statusNode.textContent = courses.length + ' formation(s) chargée(s).';
  }

  async function toggleCourse(course, button) {
    var next = !course.published;
    var action = next ? 'publier' : 'dépublier';
    var warning = next
      ? 'La formation « ' + course.title + ' » apparaîtra dans le catalogue public.'
      : 'La formation « ' + course.title + ' » disparaîtra du catalogue. Ses chapitres et les progressions existantes seront conservés.';
    if (!window.confirm('Confirmer : ' + action + ' cette formation ?\\n\\n' + warning)) return;
    button.disabled = true;
    $('courseManagementStatus').textContent = 'Mise à jour de la publication…';
    try {
      var r = await db.rpc('sw_admin_set_course_published', {
        p_course_id: course.id,
        p_published: next
      });
      if (r.error) throw r.error;
      await loadCourses();
      say('Formation « ' + course.title + ' » ' + (next ? 'publiée.' : 'dépubliée.') );
    } catch (e) {
      $('courseManagementStatus').textContent = 'Modification impossible.';
      say('Impossible de ' + action + ' la formation : ' + (e.message || e), true);
      button.disabled = false;
    }
  }

  function renderExams(exams) {
    var body = $('examList');
    body.textContent = '';
    if (!exams || !exams.length) {
      var empty = el('tr');
      var cell = el('td', 'Aucun examen configuré.');
      cell.colSpan = 3;
      empty.appendChild(cell);
      body.appendChild(empty);
      return;
    }
    exams.forEach(function (exam) {
      var tr = el('tr');
      var name = el('th');
      name.scope = 'row';
      name.appendChild(el('strong', exam.title || exam.course_id));
      name.appendChild(el('small', exam.course_id, 'admin-exam-id'));
      var state = el('td');
      var badge = el('span', exam.published ? 'Activé' : 'Désactivé', 'admin-exam-state ' + (exam.published ? 'is-published' : 'is-unpublished'));
      state.appendChild(badge);
      var action = el('td');
      var button = el('button', exam.published ? 'Désactiver' : 'Activer', 'btn ' + (exam.published ? 'btn-outline' : 'btn-primary') + ' btn-sm');
      button.type = 'button';
      button.setAttribute('aria-label', (exam.published ? 'Désactiver ' : 'Activer ') + (exam.title || exam.course_id));
      button.addEventListener('click', function () { toggleExam(exam, button); });
      action.appendChild(button);
      var preview = el('a', 'Aperçu admin', 'btn btn-outline btn-sm');
      preview.href = 'examen.html?cours=' + encodeURIComponent(exam.course_id) + '&preview=admin';
      preview.style.marginLeft = '0.35rem';
      action.appendChild(preview);
      tr.appendChild(name); tr.appendChild(state); tr.appendChild(action);
      body.appendChild(tr);
    });
  }

  async function loadExams() {
    var statusNode = $('examManagementStatus');
    statusNode.textContent = 'Chargement des examens…';
    var r = await db.rpc('sw_admin_list_exams');
    if (r.error) throw r.error;
    renderExams(r.data || []);
    statusNode.textContent = (r.data || []).length + ' examen(s) chargé(s).';
  }

  async function toggleExam(exam, button) {
    var next = !exam.published;
    var action = next ? 'activer' : 'désactiver';
    var warning = next
      ? 'L’examen « ' + exam.title + ' » deviendra accessible aux apprenants.'
      : 'Les nouvelles tentatives de « ' + exam.title + ' » seront bloquées. Les copies, notes et certificats existants seront conservés.';
    if (!window.confirm('Confirmer : ' + action + ' cet examen ?\\n\\n' + warning)) return;
    button.disabled = true;
    $('examManagementStatus').textContent = 'Mise à jour de l’examen…';
    try {
      var r = await db.rpc('sw_admin_set_exam_published', {
        p_course_id: exam.course_id,
        p_published: next
      });
      if (r.error) throw r.error;
      await loadExams();
      say('Examen « ' + exam.title + ' » ' + (next ? 'activé.' : 'désactivé.') );
    } catch (e) {
      $('examManagementStatus').textContent = 'Modification impossible.';
      say('Impossible de ' + action + ' l’examen : ' + (e.message || e), true);
      button.disabled = false;
    }
  }

  function renderLearners(learners) {
    var body = $('learnerList');
    body.textContent = '';
    if (!learners || !learners.length) {
      var empty = el('tr');
      var cell = el('td', 'Aucun apprenant trouvé.');
      cell.colSpan = 4;
      empty.appendChild(cell);
      body.appendChild(empty);
      return;
    }
    learners.forEach(function (learner) {
      var tr = el('tr');
      var identity = el('th');
      identity.scope = 'row';
      identity.appendChild(el('strong', learner.display_name || learner.email || learner.user_id));
      identity.appendChild(el('small', learner.email || '', 'admin-exam-id'));
      var attempts = el('td', nf.format(Number(learner.exam_count || 0)));
      var certificates = el('td', nf.format(Number(learner.certificate_count || 0)));
      var action = el('td');
      var protectedTarget = learner.is_admin === true || learner.user_id === currentAdminUserId;
      var resultsButton = el('button', 'Effacer les résultats', 'btn sw-btn-danger btn-sm');
      resultsButton.type = 'button';
      resultsButton.disabled = protectedTarget;
      if (protectedTarget) resultsButton.textContent = learner.user_id === currentAdminUserId ? 'Votre compte protégé' : 'Administrateur protégé';
      resultsButton.setAttribute('aria-label', protectedTarget ? 'Suppression interdite pour ce compte' : 'Effacer les résultats de ' + (learner.display_name || learner.email));
      resultsButton.addEventListener('click', function () { deleteLearnerExamData(learner, resultsButton); });
      action.appendChild(resultsButton);

      var certificatesButton = el('button', 'Supprimer les certificats', 'btn btn-outline btn-sm');
      certificatesButton.type = 'button';
      certificatesButton.disabled = protectedTarget || Number(learner.certificate_count || 0) === 0;
      certificatesButton.style.marginTop = '0.35rem';
      certificatesButton.setAttribute('aria-label', protectedTarget ? 'Suppression interdite pour ce compte' : 'Supprimer les certificats de ' + (learner.display_name || learner.email));
      certificatesButton.addEventListener('click', function () { deleteLearnerCertificates(learner, certificatesButton); });
      action.appendChild(certificatesButton);
      tr.appendChild(identity);
      tr.appendChild(attempts);
      tr.appendChild(certificates);
      tr.appendChild(action);
      body.appendChild(tr);
    });
  }

  async function loadDefaultLearners() {
    var statusNode = $('learnerManagementStatus');
    statusNode.textContent = 'Chargement des 20 premiers apprenants…';
    $('learnerSearchButton').disabled = true;
    try {
      // Liste globale via le RPC sécurisé, limitée à 20 résultats pour l'affichage initial.
      var r = await db.rpc('sw_admin_search_exam_learners', { p_query: '%%' });
      if (r.error) throw r.error;
      var learners = (r.data || []).slice(0, 20);
      renderLearners(learners);
      statusNode.textContent = learners.length + ' premier(s) apprenant(s) affiché(s) (20 maximum).';
    } catch (e) {
      statusNode.textContent = 'Chargement des apprenants impossible : ' + (e.message || e);
    } finally {
      $('learnerSearchButton').disabled = false;
    }
  }

  async function searchLearners() {
    var query = $('learnerSearchInput').value.trim();
    var statusNode = $('learnerManagementStatus');
    if (query.length < 2) {
      statusNode.textContent = 'Saisissez au moins deux caractères.';
      return;
    }
    $('learnerSearchButton').disabled = true;
    statusNode.textContent = 'Recherche des apprenants…';
    try {
      var r = await db.rpc('sw_admin_search_exam_learners', { p_query: query });
      if (r.error) throw r.error;
      renderLearners(r.data || []);
      statusNode.textContent = (r.data || []).length + ' apprenant(s) trouvé(s).';
    } catch (e) {
      statusNode.textContent = 'Recherche impossible : ' + (e.message || e);
    } finally {
      $('learnerSearchButton').disabled = false;
    }
  }

  async function deleteLearnerExamData(learner, button) {
    var displayName = learner.display_name || learner.email || 'cet apprenant';
    var attempts = Number(learner.exam_count || 0);
    var certificates = Number(learner.certificate_count || 0);
    var warning = 'Suppression définitive des résultats uniquement pour ' + displayName + ' (' + learner.email + ').\\n\\n' +
      attempts + ' copie(s) / note(s), ainsi que ses résultats de quiz et ses rendus d’exercices, seront effacés.\\n' +
      'Ses certificats seront conservés. Le compte, le profil, les badges et la progression des formations seront également conservés. Cette action est irréversible.';
    if (!window.confirm(warning)) return;

    var confirmation = window.prompt('Pour confirmer, saisissez exactement l’adresse e-mail de cet apprenant :', '');
    if (confirmation === null) return;
    if (confirmation.trim().toLowerCase() !== String(learner.email || '').trim().toLowerCase()) {
      window.alert('L’adresse e-mail ne correspond pas. Aucune donnée n’a été supprimée.');
      return;
    }

    button.disabled = true;
    $('learnerManagementStatus').textContent = 'Suppression des copies, notes et résultats…';
    try {
      var r = await db.rpc('sw_admin_delete_learner_exam_data', {
        p_user_id: learner.user_id,
        p_confirm_email: confirmation.trim()
      });
      if (r.error) throw r.error;
      var result = r.data || {};
      $('learnerManagementStatus').textContent =
        nf.format(Number(result.deleted_attempts || 0)) + ' copie(s) / note(s), ' +
        nf.format(Number(result.deleted_quiz_attempts || 0)) + ' résultat(s) de quiz et ' +
        nf.format(Number(result.deleted_exercise_submissions || 0)) + ' rendu(s) d’exercice supprimé(s). Compte, profil et progression conservés.';
      await refreshLearnersAfterAction();
      $('learnerManagementStatus').textContent =
        nf.format(Number(result.deleted_attempts || 0)) + ' copie(s) / note(s), ' +
        nf.format(Number(result.deleted_quiz_attempts || 0)) + ' résultat(s) de quiz et ' +
        nf.format(Number(result.deleted_exercise_submissions || 0)) + ' rendu(s) d’exercice supprimé(s). Compte, profil et progression conservés.';
      say('Données d’examen supprimées pour ' + displayName + '.');
    } catch (e) {
      $('learnerManagementStatus').textContent = 'Suppression impossible : ' + (e.message || e);
      button.disabled = false;
    }
  }

  async function deleteLearnerCertificates(learner, button) {
    var displayName = learner.display_name || learner.email || 'cet apprenant';
    var certificates = Number(learner.certificate_count || 0);
    if (certificates < 1) return;

    var warning = 'Suppression définitive des ' + certificates + ' certificat(s) de ' + displayName +
      ' (' + learner.email + ').\\n\\nLes copies, réponses, notes, résultats de quiz, rendus d’exercices, compte, profil, badges et progression seront conservés.\\n' +
      'Cette action est irréversible.';
    if (!window.confirm(warning)) return;

    var confirmation = window.prompt('Pour confirmer, saisissez exactement l’adresse e-mail de cet apprenant :', '');
    if (confirmation === null) return;
    if (confirmation.trim().toLowerCase() !== String(learner.email || '').trim().toLowerCase()) {
      window.alert('L’adresse e-mail ne correspond pas. Aucun certificat n’a été supprimé.');
      return;
    }

    button.disabled = true;
    $('learnerManagementStatus').textContent = 'Suppression des certificats…';
    try {
      var r = await db.rpc('sw_admin_delete_learner_certificates', {
        p_user_id: learner.user_id,
        p_confirm_email: confirmation.trim()
      });
      if (r.error) throw r.error;
      var result = r.data || {};
      var deleted = Number(result.deleted_certificates || 0);
      await refreshLearnersAfterAction();
      $('learnerManagementStatus').textContent = nf.format(deleted) +
        ' certificat(s) supprimé(s). Les copies, notes, compte, profil et progression sont conservés.';
      say('Certificats supprimés pour ' + displayName + '.');
    } catch (e) {
      $('learnerManagementStatus').textContent = 'Suppression des certificats impossible : ' + (e.message || e);
      button.disabled = false;
    }
  }

  async function refreshLearnersAfterAction() {
    var query = $('learnerSearchInput').value.trim();
    if (query.length >= 2) await searchLearners();
    else await loadDefaultLearners();
  }

  async function backup() {
    var button = $('backupButton');
    button.disabled = true; button.textContent = 'Préparation…';
    say('Préparation de la sauvegarde par Supabase…');
    try {
      var r = await db.rpc('sw_admin_export');
      if (r.error) throw r.error;
      var data = r.data;
      if (!data || data.format !== 'spriteworks-backup') throw new Error('réponse inattendue de la base.');
      urls.forEach(URL.revokeObjectURL); urls = [];
      var name = 'spriteworks-sauvegarde-' + stamp(new Date(data.generated_at));
      var json = JSON.stringify(data, null, 2);
      var sql = window.SWBackupSql.toSql(data);
      var aJson = $('downloadJson'), aSql = $('downloadSql');
      aJson.href = fileUrl(json, 'application/json'); aJson.download = name + '.json';
      aJson.textContent = 'Télécharger la sauvegarde (.json, ' + sizeText(new Blob([json]).size) + ')';
      aSql.href = fileUrl(sql, 'application/sql'); aSql.download = name + '-restauration.sql';
      aSql.textContent = 'Télécharger le script de restauration (.sql, ' + sizeText(new Blob([sql]).size) + ')';
      $('backupSummary').textContent = 'Sauvegarde prête : ' + plural(data.row_count, 'ligne', 'lignes') + ' dans ' + plural(data.tables.length, 'table', 'tables') +
        ', ' + plural((data.auth_users || []).length, 'compte', 'comptes') + ' (' + df.format(new Date(data.generated_at)) + ').';
      $('backupResult').hidden = false;
      aJson.click();   // téléchargement immédiat du fichier principal
      say('Sauvegarde créée. Le fichier .json est en cours de téléchargement.');
      loadOverview().catch(function () {});
    } catch (e) {
      say('La sauvegarde a échoué : ' + (e.message || e), true);
    } finally {
      button.disabled = false; button.textContent = 'Créer une nouvelle sauvegarde';
    }
  }


  function renderCssSubmissions(rows) {
    var root = $('cssSubmissionList'); root.textContent = '';
    if (!rows || !rows.length) { root.appendChild(el('p','Aucune copie CSS rendue.','muted-note')); return; }
    rows.forEach(function (item) {
      // Chaque copie est repliée par défaut : son résumé reste lisible même avec
      // un grand nombre de candidats. Le composant natif details/summary est accessible au clavier.
      var card = el('details', null, 'admin-css-submission');
      card.dataset.attemptId = item.attempt_id;
      var summary = el('summary', null, 'admin-css-submission-summary');
      var summaryMain = el('span', null, 'admin-css-submission-main');
      summaryMain.appendChild(el('strong','Copie · '+(item.learner_name || 'Membre')));
      summaryMain.appendChild(el('span',
        (item.submitted_at ? df.format(new Date(item.submitted_at)) : 'Date inconnue') +
        ' · QCM : '+(item.qcm_correct_count == null ? '—' : item.qcm_correct_count+'/20'),
        'admin-css-submission-meta'));
      var summaryAction = el('span','Ouvrir la copie','admin-css-submission-action');
      summary.appendChild(summaryMain); summary.appendChild(summaryAction);
      card.appendChild(summary);

      var content = el('div', null, 'admin-css-submission-content');
      if (item.user_id) content.appendChild(el('p','Identifiant : '+item.user_id,'muted-note'));
      var analysis = el('div'); analysis.appendChild(el('h5','Réponses d’analyse'));
      (item.analysis_answers || []).forEach(function(answer,i){
        analysis.appendChild(el('p','Question '+(i+1)+': '+String(answer || '—')));
      });
      content.appendChild(analysis);
      var pre = el('pre', item.css_submission || 'Aucun CSS transmis.');
      pre.style.whiteSpace='pre-wrap'; pre.style.maxHeight='22rem'; pre.style.overflow='auto';
      content.appendChild(el('h5','Réalisation CSS')); content.appendChild(pre);
      content.appendChild(el('p','Barème : analyse /10 · pratique /20 · total /50. Réussite : au moins 16/20 au QCM et 40/50 au total.'));
      var form=el('form'); form.className='admin-css-grade-form';
      var analysisLabel=el('label','Note analyse (0 à 10)'); var analysisInput=el('input'); analysisInput.type='number'; analysisInput.min='0'; analysisInput.max='10'; analysisInput.required=true; analysisInput.value=item.analysis_score == null ? '' : item.analysis_score; analysisLabel.appendChild(analysisInput);
      var practiceLabel=el('label','Note pratique (0 à 20)'); var practiceInput=el('input'); practiceInput.type='number'; practiceInput.min='0'; practiceInput.max='20'; practiceInput.required=true; practiceInput.value=item.practice_score == null ? '' : item.practice_score; practiceLabel.appendChild(practiceInput);
      var notesLabel=el('label','Commentaires de correction'); var notes=el('textarea'); notes.rows=3; notes.maxLength=5000; notes.value=item.grading_notes || ''; notesLabel.appendChild(notes);
      var submit=el('button','Enregistrer la correction','btn btn-primary btn-sm'); submit.type='submit';
      var actionRow=el('div',null,'admin-css-grade-actions');
      var feedback=el('span',null,'admin-css-grade-feedback'); feedback.setAttribute('role','status'); feedback.setAttribute('aria-live','polite');
      actionRow.appendChild(submit); actionRow.appendChild(feedback);
      form.appendChild(analysisLabel); form.appendChild(practiceLabel); form.appendChild(notesLabel); form.appendChild(actionRow);
      form.addEventListener('submit',async function(ev){
        ev.preventDefault();
        var a=Number(analysisInput.value),p=Number(practiceInput.value);
        if(!Number.isInteger(a)||a<0||a>10||!Number.isInteger(p)||p<0||p>20){
          feedback.textContent='Notes invalides : analyse 0–10, pratique 0–20.';
          return;
        }
        submit.disabled=true;
        feedback.textContent='Enregistrement de la correction…';
        var result;
        try{
          result=await db.rpc('sw_grade_css_exam',{p_attempt:item.attempt_id,p_analysis_score:a,p_practice_score:p,p_notes:notes.value});
          if(result.error) throw result.error;
        }catch(e){
          feedback.textContent='Correction impossible : '+(e.message||e);
          submit.disabled=false;
          return;
        }
        var confirmation='Correction enregistrée : '+result.data.total_points+'/50 — '+(result.data.passed?'réussite':'non réussi')+'.';
        try{
          await loadCssSubmissions({preserveStatus:true});
          var refreshedCard=Array.from($('cssSubmissionList').querySelectorAll('[data-attempt-id]')).find(function(node){return node.dataset.attemptId===item.attempt_id;});
          var refreshedFeedback=refreshedCard && refreshedCard.querySelector('.admin-css-grade-feedback');
          if(refreshedFeedback) refreshedFeedback.textContent=confirmation+' Les notes enregistrées sont affichées dans la copie.';
        }catch(e){
          feedback.textContent=confirmation+' La liste n’a pas pu être actualisée : '+(e.message||e);
        }
      });
      content.appendChild(form);
      card.appendChild(content);
      root.appendChild(card);
    });
  }

  async function loadCssSubmissions(options){
    var preserveStatus=options && options.preserveStatus;
    if(!preserveStatus) $('cssGradingStatus').textContent='Chargement des copies CSS…';
    var r=await db.rpc('sw_list_css_exam_submissions');
    if(r.error) throw r.error;
    var rows=typeof r.data==='string'?JSON.parse(r.data):r.data;
    renderCssSubmissions(rows || []);
    if(!preserveStatus) $('cssGradingStatus').textContent=(rows||[]).length+' copie(s) CSS chargée(s).';
  }

  async function init() {
    try {
      db = await window.SpriteWorksDB.getClient();
    } catch (e) { return deny('Le service de base de données est indisponible : ' + (e.message || e), false); }
    var session = (await db.auth.getSession()).data.session;
    if (!session) return deny('Connectez-vous avec un compte administrateur pour accéder à cette page.', true);
    currentAdminUserId = session.user.id;
    var check = await db.rpc('sw_is_admin');
    if (check.error) {
      return deny(/sw_is_admin/.test(check.error.message || '')
        ? 'La fonction d’administration est absente : exécutez le script 20261129010000_admin_sauvegarde.sql dans Supabase.'
        : 'Vérification impossible : ' + check.error.message, false);
    }
    if (check.data !== true) return deny('Votre compte (' + (session.user.email || '') + ') n’est pas administrateur.', false);

    $('adminApp').hidden = false; say('Chargement…');
    document.querySelectorAll('[data-admin-tab]').forEach(function (button) {
      button.addEventListener('click', function () { activateAdminTab(button.getAttribute('data-admin-tab')); });
    });
    activateAdminTab('courses');
    $('backupButton').addEventListener('click', backup);
    $('refreshButton').addEventListener('click', function () { loadOverview().then(function () { say(''); }).catch(function (e) { say('Actualisation impossible : ' + e.message, true); }); });
    $('refreshExamsButton').addEventListener('click', function () { loadExams().catch(function (e) { $('examManagementStatus').textContent = 'Actualisation impossible : ' + e.message; }); });
    $('refreshCssSubmissionsButton').addEventListener('click', function () { loadCssSubmissions().catch(function(e){ $('cssGradingStatus').textContent='Chargement impossible : '+e.message; }); });
    $('refreshCoursesButton').addEventListener('click', function () { loadCourses().catch(function (e) { $('courseManagementStatus').textContent = 'Actualisation impossible : ' + e.message; }); });
    $('learnerSearchForm').addEventListener('submit', function (event) { event.preventDefault(); searchLearners(); });
    loadDefaultLearners();
    try { await Promise.all([loadOverview(), loadExams(), loadCourses(), loadCssSubmissions()]); say(''); }
    catch (e) { say('Impossible de charger les données administratives : ' + (e.message || e), true); }
  }

  init();
})();
