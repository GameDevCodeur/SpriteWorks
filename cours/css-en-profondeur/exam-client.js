/* SpriteWorks — examen final CSS relié à Supabase. */
(function () {
  'use strict';
  var COURSE = 'css-en-profondeur';
  var dbPromise, attempt = null, questions = [], answers = [], expiry = null, timer = null, autosaveTimer = null, saveTimeout = null, admin = false;

  var $ = function (id) { return document.getElementById(id); };
  var status = $('exam-status'), session = $('exam-session'), qcm = $('exam-qcm');
  var startButton = $('exam-start'), saveButton = $('exam-save'), submitButton = $('exam-submit');
  var analysisPart = $('exam-analysis-part'), practicePart = $('exam-practice-part'), resultPart = $('exam-result-part');

  function message(node, text, error) {
    if (!node) return;
    node.textContent = text;
    node.dataset.error = error ? 'true' : 'false';
  }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function getDb() {
    if (!window.SpriteWorksDB) return Promise.reject(new Error('Configuration Supabase absente.'));
    if (!dbPromise) dbPromise = window.SpriteWorksDB.getClient();
    return dbPromise;
  }
  function rpc(db, name, args) {
    return db.rpc(name, args).then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }
  function setSectionsVisible(visible) {
    [analysisPart, practicePart, resultPart].forEach(function (el) {
      if (el) el.hidden = !visible;
    });
  }
  function enableAnswers(enabled) {
    document.querySelectorAll('#exam-analysis-part textarea, #exam-practice-part textarea').forEach(function (el) {
      el.disabled = !enabled;
    });
  }
  function draftPayload() {
    return {
      answers: answers.map(function (v) { return v === null || v === undefined ? -1 : v; }),
      analysis_answers: [1,2,3,4,5].map(function (n) { return $('exam-answer-' + n).value; }),
      css_submission: $('exam-css-answer').value
    };
  }
  function restoreDraft(draft) {
    if (!draft) return;
    if (Array.isArray(draft.answers)) answers = draft.answers.slice(0, questions.length);
    [1,2,3,4,5].forEach(function (n, i) {
      $('exam-answer-' + n).value = (draft.analysis_answers || [])[i] || '';
    });
    $('exam-css-answer').value = draft.css_submission || '';
  }
  function renderQuestions() {
    qcm.textContent = '';
    questions.forEach(function (question, index) {
      var field = document.createElement('fieldset');
      field.className = 'exam-question';
      var legend = document.createElement('legend');
      legend.textContent = (index + 1) + '. ' + question.prompt;
      field.appendChild(legend);
      var choices = shuffle(question.options.map(function (label, originalIndex) {
        return { label: label, originalIndex: originalIndex };
      }));
      choices.forEach(function (choice) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'exam-option';
        button.textContent = choice.label;
        button.dataset.index = String(choice.originalIndex);
        button.setAttribute('aria-pressed', String(answers[index] === choice.originalIndex));
        if (answers[index] === choice.originalIndex) button.classList.add('is-selected');
        button.addEventListener('click', function () {
          if (!attempt || attempt.submitted) return;
          answers[index] = choice.originalIndex;
          field.querySelectorAll('button').forEach(function (b) {
            var selected = b === button;
            b.classList.toggle('is-selected', selected);
            b.setAttribute('aria-pressed', String(selected));
          });
          scheduleDraftSave();
        });
        field.appendChild(button);
      });
      qcm.appendChild(field);
    });
  }
  function updateClock() {
    if (!expiry) return;
    var remaining = expiry.getTime() - Date.now();
    var left = Math.max(0, remaining);
    var mins = Math.floor(left / 60000), secs = Math.floor((left % 60000) / 1000);
    if (remaining > 0) {
      $('exam-clock').textContent = 'Temps restant : ' + mins + ' min ' + String(secs).padStart(2, '0') + ' s';
    } else if (remaining >= -60000) {
      $('exam-clock').textContent = 'Temps écoulé — délai technique de remise : ' + Math.ceil((60000 + remaining) / 1000) + ' s';
      clearInterval(autosaveTimer);
      saveButton.disabled = true;
      message($('exam-save-status'), 'Le temps de rédaction est terminé. Vous pouvez encore remettre votre copie pendant une minute.', true);
    } else {
      clearInterval(timer);
      clearInterval(autosaveTimer);
      message($('exam-save-status'), 'Le délai de remise est dépassé. La tentative est expirée.', true);
      submitButton.disabled = true;
      saveButton.disabled = true;
      enableAnswers(false);
    }
  }
  function showSession(data) {
    attempt = { id: data.attempt_id, submitted: false };
    questions = data.questions || [];
    if (questions.length !== 20) throw new Error('La banque de questions renvoyée est incomplète.');
    answers = Array(questions.length).fill(null);
    restoreDraft(data.draft_payload);
    expiry = new Date(data.expires_at);
    session.hidden = false;
    setSectionsVisible(true);
    enableAnswers(true);
    renderQuestions();
    updateClock();
    clearInterval(timer);
    timer = setInterval(updateClock, 1000);
    clearInterval(autosaveTimer);
    autosaveTimer = setInterval(function () {
      if (attempt && !attempt.submitted && expiry && Date.now() < expiry.getTime()) saveDraft().catch(function () {});
    }, 15000);
    startButton.disabled = true;
    startButton.textContent = 'Examen en cours';
    message(status, 'Tentative enregistrée. Répondez aux 20 questions puis remettez les trois parties.');
    $('exam-access').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function validateDraft() {
    if (answers.length !== 20 || answers.some(function (v) { return !Number.isInteger(v) || v < 0; })) {
      throw new Error('Répondez aux 20 questions du QCM avant la remise.');
    }
    var analysis = [1,2,3,4,5].map(function (n) { return $('exam-answer-' + n).value.trim(); });
    if (analysis.some(function (v) { return !v; })) throw new Error('Complétez les cinq réponses d’analyse.');
    if (!$('exam-css-answer').value.trim()) throw new Error('Votre feuille de style CSS est vide.');
    return { answers: answers.slice(), analysis_answers: analysis, css_submission: $('exam-css-answer').value };
  }
  function scheduleDraftSave() {
    if (!attempt || attempt.submitted) return;
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(function () {
      saveDraft().then(function () { message($('exam-save-status'), 'Brouillon sauvegardé automatiquement.'); })
        .catch(function () {});
    }, 1200);
  }
  function saveDraft() {
    if (!attempt || attempt.submitted) return Promise.reject(new Error('Aucune tentative en cours.'));
    return getDb().then(function (db) {
      return rpc(db, 'sw_save_css_exam_draft', { p_attempt: attempt.id, p_draft: draftPayload() });
    });
  }
  function submitExam() {
    var payload = validateDraft();
    clearTimeout(saveTimeout);
    clearInterval(autosaveTimer);
    submitButton.disabled = true;
    saveButton.disabled = true;
    message($('exam-save-status'), 'Enregistrement et remise en cours…');
    return getDb().then(function (db) {
      return rpc(db, 'sw_submit_css_exam', {
        p_attempt: attempt.id,
        p_answers: payload.answers,
        p_analysis_answers: payload.analysis_answers,
        p_css_submission: payload.css_submission
      });
    }).then(function (r) {
      attempt.submitted = true;
      clearInterval(timer);
      clearInterval(autosaveTimer);
      clearTimeout(saveTimeout);
      enableAnswers(false);
      qcm.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      submitButton.hidden = true;
      saveButton.hidden = true;
      if (r.status === 'expired') {
        message($('exam-save-status'), 'Le délai est dépassé : la tentative a été enregistrée comme expirée.', true);
        $('exam-result').textContent = 'Tentative expirée. Aucun point ne peut être attribué.';
      } else {
        message($('exam-save-status'), 'Copie remise. QCM : ' + r.qcm_correct + '/20. ' +
          (r.qcm_passed ? 'Seuil QCM atteint.' : 'Seuil QCM non atteint (16/20 requis).') +
          ' Les parties 2 et 3 attendent la correction du formateur.');
        $('exam-result').textContent = 'QCM : ' + r.qcm_correct + '/20. Total final en attente de correction des réponses écrites et du CSS.';
      }
      resultPart.hidden = false;
    }).catch(function (err) {
      submitButton.disabled = false;
      saveButton.disabled = false;
      message($('exam-save-status'), err.message || 'La remise a échoué.', true);
    });
  }
  function renderAdminSubmissions(db) {
    var root = $('exam-submissions');
    message(status, 'Accès administrateur détecté. L’examen reste non publié pour les apprenants.');
    $('exam-admin').hidden = false;
    $('exam-refresh-submissions').addEventListener('click', function () {
      loadSubmissions(db).catch(function (e) { message(status, e.message, true); });
    });
    loadSubmissions(db);
  }
  function loadSubmissions(db) {
    var root = $('exam-submissions');
    return rpc(db, 'sw_list_css_exam_submissions', {}).then(function (rows) {
      root.textContent = '';
      if (!rows || !rows.length) {
        var p = document.createElement('p'); p.textContent = 'Aucune copie remise pour le moment.'; root.appendChild(p); return;
      }
      rows.forEach(function (row, index) {
        var card = document.createElement('article'); card.className = 'exam-submission';
        var title = document.createElement('h3');
        title.textContent = 'Copie ' + (index + 1) + ' — ' + (row.submitted_at ? new Date(row.submitted_at).toLocaleString('fr-FR') : 'non datée');
        card.appendChild(title);
        var q = document.createElement('p'); q.textContent = 'Compte : ' + row.user_id + ' · QCM : ' + (row.qcm_correct_count === null ? '—' : row.qcm_correct_count + '/20');
        card.appendChild(q);
        var details = document.createElement('details');
        var summary = document.createElement('summary'); summary.textContent = 'Lire les réponses et le CSS'; details.appendChild(summary);
        var qcmTitle = document.createElement('h4');
        qcmTitle.className = 'exam-qcm-review-title';
        qcmTitle.textContent = 'Correction du QCM — ' + (row.qcm_correct_count == null ? '—' : row.qcm_correct_count + '/20');
        details.appendChild(qcmTitle);
        (row.qcm_responses || []).forEach(function (response, i) {
          var review = document.createElement('section');
          review.className = 'exam-qcm-review ' + (response.is_correct === true ? 'is-correct' : 'is-incorrect');
          review.setAttribute('aria-label', 'Question ' + (i + 1) + ' : ' + (response.is_correct === true ? 'Correct' : 'Incorrect'));
          var heading = document.createElement('h5');
          heading.textContent = (i + 1) + '. ' + (response.prompt || 'Question sans intitulé');
          review.appendChild(heading);
          var statusLine = document.createElement('p');
          statusLine.className = 'exam-qcm-review-status';
          statusLine.textContent = response.is_correct === true ? '✓ Correct' : '✕ Incorrect';
          review.appendChild(statusLine);
          var selected = document.createElement('p');
          var selectedIndex = Number(response.selected_index);
          var options = Array.isArray(response.options) ? response.options : [];
          selected.textContent = 'Réponse de l’apprenant : ' +
            (Number.isInteger(selectedIndex) && selectedIndex >= 0 && selectedIndex < options.length ? options[selectedIndex] : 'Aucune réponse');
          review.appendChild(selected);
          var correct = document.createElement('p');
          var correctIndex = Number(response.correct_index);
          correct.textContent = 'Bonne réponse : ' +
            (Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < options.length ? options[correctIndex] : 'Indisponible');
          review.appendChild(correct);
          if (response.explanation) {
            var explanation = document.createElement('p');
            explanation.className = 'exam-qcm-review-explanation';
            explanation.textContent = 'Explication : ' + response.explanation;
            review.appendChild(explanation);
          }
          details.appendChild(review);
        });
        (row.analysis_answers || []).forEach(function (answer, i) {
          var p = document.createElement('p'); p.textContent = 'Analyse ' + (i + 1) + ' : ' + answer; details.appendChild(p);
        });
        var pre = document.createElement('pre'); pre.className = 'exam-submission-code'; pre.textContent = row.css_submission || ''; details.appendChild(pre);
        card.appendChild(details);
        var form = document.createElement('div'); form.className = 'exam-grade';
        var aLabel = document.createElement('label'); aLabel.textContent = 'Analyse /10';
        var aInput = document.createElement('input'); aInput.type = 'number'; aInput.min = '0'; aInput.max = '10'; aInput.step = '1'; aInput.value = row.analysis_score == null ? '' : row.analysis_score;
        form.appendChild(aLabel); form.appendChild(aInput);

        var rubricTitle = document.createElement('h4'); rubricTitle.className = 'exam-grade-title'; rubricTitle.textContent = 'Grille de correction CSS — 20 points';
        form.appendChild(rubricTitle);
        var rubric = [
          { key: 'theme', label: 'Thème, cascade et modèle de boîte' },
          { key: 'layout', label: 'Carte, espacements et positionnement' },
          { key: 'flex_grid', label: 'Flexbox et Grid' },
          { key: 'responsive', label: 'Responsive et robustesse' },
          { key: 'accessibility', label: 'Accessibilité et finition' }
        ];
        var rubricInputs = [];
        rubric.forEach(function (criterion, i) {
          var label = document.createElement('label');
          label.className = 'exam-rubric-grade-label';
          label.textContent = criterion.label + ' /4';
          var input = document.createElement('input');
          input.type = 'number'; input.min = '0'; input.max = '4'; input.step = '1';
          input.value = Array.isArray(row.practice_rubric) && row.practice_rubric[i] != null ? row.practice_rubric[i] : '';
          input.setAttribute('aria-label', criterion.label + ', note sur 4');
          rubricInputs.push(input);
          form.appendChild(label); form.appendChild(input);
        });
        var totalLabel = document.createElement('p'); totalLabel.className = 'exam-rubric-total';
        function updatePracticeTotal() {
          var sum = rubricInputs.reduce(function (total, input) { return total + (input.value === '' ? 0 : Number(input.value)); }, 0);
          var complete = rubricInputs.every(function (input) { return input.value !== ''; });
          totalLabel.textContent = 'Total CSS : ' + sum + '/20' + (complete ? '' : ' — grille à compléter');
        }
        rubricInputs.forEach(function (input) { input.addEventListener('input', updatePracticeTotal); });
        updatePracticeTotal();
        form.appendChild(totalLabel);

        var nLabel = document.createElement('label'); nLabel.textContent = 'Commentaire de correction';
        var nInput = document.createElement('textarea'); nInput.rows = 3; nInput.maxLength = 5000; nInput.value = row.grading_notes || '';
        var grade = document.createElement('button'); grade.type = 'button'; grade.className = 'btn btn-primary'; grade.textContent = 'Enregistrer la correction';
        var feedback = document.createElement('p'); feedback.setAttribute('role','status');
        grade.addEventListener('click', function () {
          var av = Number(aInput.value);
          var rubricScores = rubricInputs.map(function (input) { return input.value === '' ? NaN : Number(input.value); });
          if (!Number.isInteger(av) || av < 0 || av > 10) {
            feedback.textContent = 'La note d’analyse doit être un entier entre 0 et 10.'; return;
          }
          if (rubricScores.some(function (value) { return !Number.isInteger(value) || value < 0 || value > 4; })) {
            feedback.textContent = 'Attribuez une note entière de 0 à 4 à chacun des cinq critères CSS.'; return;
          }
          var pv = rubricScores.reduce(function (sum, value) { return sum + value; }, 0);
          grade.disabled = true;
          rpc(db, 'sw_grade_css_exam', {
            p_attempt: row.attempt_id, p_analysis_score: av, p_practice_rubric: rubricScores, p_notes: nInput.value
          }).then(function (result) {
            feedback.textContent = 'Correction enregistrée : CSS ' + result.practice_score + '/20 · total ' + result.total_points + '/50 — ' + (result.passed ? 'réussi' : 'non réussi') + '.';
            return loadSubmissions(db);
          }).catch(function (err) {
            feedback.textContent = err.message || 'Erreur pendant la correction.';
            grade.disabled = false;
          });
        });
        form.appendChild(nLabel); form.appendChild(nInput); form.appendChild(grade); form.appendChild(feedback);
        card.appendChild(form);
        root.appendChild(card);
      });
    });
  }

  getDb().then(function (db) {
    return db.auth.getUser().then(function (r) {
      if (r.error) throw r.error;
      if (!r.data.user) {
        message(status, 'Connectez-vous pour commencer l’examen. Vos réponses seront enregistrées dans votre compte.', true);
        startButton.disabled = true;
        startButton.textContent = 'Connexion requise';
        return;
      }
      return rpc(db, 'sw_is_admin', {}).then(function (isAdmin) {
        admin = !!isAdmin;
        if (admin) {
          startButton.disabled = false;
          renderAdminSubmissions(db);
          message(status, 'Accès administrateur. Vous pouvez prévisualiser une tentative sans publier l’examen.');
          return;
        }
        return db.from('exams').select('published').eq('course_id', COURSE).maybeSingle().then(function (examResult) {
          if (examResult.error) throw examResult.error;
          if (examResult.data && examResult.data.published) {
            startButton.disabled = false;
            startButton.textContent = 'Commencer ou reprendre l’examen';
            message(status, 'Compte connecté. Les dix chapitres doivent être validés pour démarrer.');
          } else {
            startButton.disabled = true;
            startButton.textContent = 'Examen non publié';
            message(status, 'L’examen est en préparation. Il ne sera accessible aux apprenants qu’après validation et publication.');
          }
        });
      });
    });
  }).catch(function (err) {
    message(status, 'Service indisponible : ' + (err.message || 'erreur de connexion Supabase'), true);
    startButton.disabled = true;
  });

  startButton.addEventListener('click', function () {
    startButton.disabled = true;
    getDb().then(function (db) {
      return rpc(db, 'sw_start_css_exam', { p_course: COURSE });
    }).then(showSession).catch(function (err) {
      startButton.disabled = false;
      message(status, err.message || 'Impossible de démarrer l’examen.', true);
    });
  });
  document.querySelectorAll('#exam-analysis-part textarea, #exam-practice-part textarea').forEach(function (field) {
    field.addEventListener('input', scheduleDraftSave);
  });
  saveButton.addEventListener('click', function () {
    saveButton.disabled = true;
    saveDraft().then(function () {
      message($('exam-save-status'), 'Brouillon enregistré dans Supabase.');
    }).catch(function (err) {
      message($('exam-save-status'), err.message || 'Impossible d’enregistrer le brouillon.', true);
    }).then(function () { saveButton.disabled = false; });
  });
  submitButton.addEventListener('click', function () {
    if (!window.confirm('Remettre définitivement les trois parties de cet examen ? Vous ne pourrez plus modifier cette copie.')) return;
    try { submitExam(); }
    catch (err) { message($('exam-save-status'), err.message || 'Vérifiez les réponses avant la remise.', true); }
  });
  setSectionsVisible(false);
  enableAnswers(false);
})();
