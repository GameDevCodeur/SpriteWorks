/* Fiches mémo : imprimer une fiche seule ou toutes les fiches. */
(function () {
  'use strict';
  function cleanup() {
    document.body.classList.remove('print-one');
    Array.prototype.forEach.call(document.querySelectorAll('.fiche.print-target'), function (f) { f.classList.remove('print-target'); });
  }
  window.addEventListener('afterprint', cleanup);
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('.fiche-print');
    if (!btn) return;
    cleanup();
    var id = btn.getAttribute('data-fiche');
    if (id && id !== 'toutes') {
      var fiche = document.getElementById(id);
      if (fiche) { fiche.classList.add('print-target'); document.body.classList.add('print-one'); }
    }
    window.print();
  });
})();
