/* SpriteWorks — encart « Certification » sur la page d'une formation.
   <div class="cert-cta" data-course="slug" data-root="../../" hidden></div>
   L'encart n'apparaît que si l'examen de la formation est ouvert (lecture publique de la table exams,
   limitée par RLS aux examens publiés). Pas besoin de la bibliothèque Supabase : un simple fetch suffit. */
(function () {
  'use strict';
  var box = document.querySelector('.cert-cta[data-course]');
  var cfg = window.SpriteWorksDB && window.SpriteWorksDB.config;
  if (!box || !cfg || !window.fetch) return;
  var course = box.dataset.course, root = box.dataset.root || '';
  var url = cfg.url + '/rest/v1/exams?select=question_count,pass_percent,duration_minutes&course_id=eq.' + encodeURIComponent(course);
  fetch(url, { headers: { apikey: cfg.anonKey, Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      var e = rows && rows[0];
      if (!e) return;
      var h = document.createElement('h2'); h.className = 'course-subtitle'; h.textContent = box.dataset.title || 'Certification gratuite';
      var p = document.createElement('p');
      p.textContent = 'Quand vous avez validé tous les chapitres, passez l’examen final : ' + e.question_count + ' questions, ' +
        e.duration_minutes + ' minutes, ' + e.pass_percent + ' % de bonnes réponses pour réussir. Vous obtenez un certificat à votre nom, vérifiable en ligne.';
      var cta = document.createElement('div'); cta.className = 'cta-group';
      var a = document.createElement('a'); a.className = 'btn btn-primary'; a.href = root + 'examen.html?cours=' + encodeURIComponent(course); a.textContent = 'Passer l’examen';
      var b = document.createElement('a'); b.className = 'btn btn-outline'; b.href = root + 'mes-certificats.html'; b.textContent = 'Mes certificats';
      cta.appendChild(a); cta.appendChild(b);
      box.append(h, p, cta);
      box.hidden = false;
    })
    .catch(function () {});
})();
