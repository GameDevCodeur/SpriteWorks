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
      var button = el('button', 'Effacer les résultats', 'btn sw-btn-danger btn-sm');
      button.type = 'button';
      button.disabled = Number(learner.exam_count || 0) === 0 && Number(learner.certificate_count || 0) === 0;
      button.setAttribute('aria-label', 'Effacer les résultats de ' + (learner.display_name || learner.email));
      button.addEventListener('click', function () { deleteLearnerExamData(learner, button); });
      action.appendChild(button);
      tr.appendChild(identity);
      tr.appendChild(attempts);
      tr.appendChild(certificates);
      tr.appendChild(action);
      body.appendChild(tr);
    });
  }

  async function loadDefaultLearners() {\n    var statusNode = $('learnerManagementStatus');\n    statusNode.textContent = 'Chargement des 20 premiers apprenants…';\n    $('learnerSearchButton').disabled = true;\n    try {\n      // Les jokers SQL permettent de demander la liste globale via le RPC sécurisé.\n      var r = await db.rpc('sw_admin_search_exam_learners', { p_query: '%%' });\n      if (r.error) throw r.error;\n      var learners = (r.data || []).slice(0, 20);\n      renderLearners(learners);\n      statusNode.textContent = learners.length + ' premier(s) apprenant(s) affiché(s) (20 maximum).';\n    } catch (e) {\n      statusNode.textContent = 'Chargement des apprenants impossible : ' + (e.message || e);\n    } finally {\n      $('learnerSearchButton').disabled = false;\n    }\n  }\n\n  async function searchLearners() {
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
    var warning = 'Suppression définitive pour ' + displayName + ' (' + learner.email + ').\\n\\n' +
      attempts + ' copie(s) / note(s) et ' + certificates + ' certificat(s) seront effacés.\\n' +
      'Le compte et la progression des formations seront conservés. Cette action est irréversible.';
    if (!window.confirm(warning)) return;

    var confirmation = window.prompt('Pour confirmer, saisissez exactement l’adresse e-mail de cet apprenant :', '');
    if (confirmation === null) return;
    if (confirmation.trim().toLowerCase() !== String(learner.email || '').trim().toLowerCase()) {
      window.alert('L’adresse e-mail ne correspond pas. Aucune donnée n’a été supprimée.');
      return;
    }

    button.disabled = true;
    $('learnerManagementStatus').textContent = 'Suppression des copies, notes et certificats…';
    try {
      var r = await db.rpc('sw_admin_delete_learner_exam_data', {
        p_user_id: learner.user_id,
        p_confirm_email: confirmation.trim()
      });
      if (r.error) throw r.error;
      var result = r.data || {};
      $('learnerManagementStatus').textContent =
        nf.format(Number(result.deleted_attempts || 0)) + ' copie(s) et note(s), ' +
        nf.format(Number(result.deleted_certificates || 0)) + ' certificat(s) supprimé(s). Compte et progression conservés.';
      await searchLearners();
      $('learnerManagementStatus').textContent =
        nf.format(Number(result.deleted_attempts || 0)) + ' copie(s) et note(s), ' +
        nf.format(Number(result.deleted_certificates || 0)) + ' certificat(s) supprimé(s). Compte et progression conservés.';
      say('Données d’examen supprimées pour ' + displayName + '.');
    } catch (e) {
      $('learnerManagementStatus').textContent = 'Suppression impossible : ' + (e.message || e);
      button.disabled = false;
    }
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

  async function init() {
    try {
      db = await window.SpriteWorksDB.getClient();
    } catch (e) { return deny('Le service de base de données est indisponible : ' + (e.message || e), false); }
    var session = (await db.auth.getSession()).data.session;
    if (!session) return deny('Connectez-vous avec un compte administrateur pour accéder à cette page.', true);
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
    activateAdminTab('overview');
    $('backupButton').addEventListener('click', backup);
    $('refreshButton').addEventListener('click', function () { loadOverview().then(function () { say(''); }).catch(function (e) { say('Actualisation impossible : ' + e.message, true); }); });
    $('refreshExamsButton').addEventListener('click', function () { loadExams().catch(function (e) { $('examManagementStatus').textContent = 'Actualisation impossible : ' + e.message; }); });
    $('learnerSearchForm').addEventListener('submit', function (event) { event.preventDefault(); searchLearners(); });\n    loadDefaultLearners();
    try { await Promise.all([loadOverview(), loadExams()]); say(''); }
    catch (e) { say('Impossible de charger les données administratives : ' + (e.message || e), true); }
  }

  init();
})();
