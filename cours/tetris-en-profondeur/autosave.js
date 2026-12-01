/* Sauvegarde automatique du code des éditeurs (localStorage) : on retrouve son travail au rechargement. */
(function () {
  'use strict';
  var m = location.pathname.match(/\/cours\/([^\/]+)\//);
  var COURSE = m ? m[1] : 'cours', PREFIX = 'spriteworks-code:' + COURSE + ':';
  var okStorage = (function () { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } })();
  if (!okStorage) return;

  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); }
  function keys() { var out = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(PREFIX) === 0) out.push(k); } return out; }

  var page = location.pathname.match(/\/chapitres\/([^\/]+?)(?:\.html)?$/);
  if (page) {                                              // page de chapitre
    var areas = document.querySelectorAll('.pg-code, .lv-code');
    areas.forEach(function (ta, i) {
      var key = PREFIX + page[1] + ':' + i, original = ta.value, h = hash(original);
      var root = ta.closest('.pg, .lv');
      var note = document.createElement('p'); note.className = 'as-note'; note.setAttribute('role', 'status');
      root.appendChild(note);
      var isLive = ta.classList.contains('lv-code');
      function idle() { note.textContent = '✎ Vos modifications sont enregistrées dans ce navigateur.'; note.classList.remove('as-restored'); }
      idle();
      try {
        var saved = JSON.parse(localStorage.getItem(key));
        if (saved && saved.h === h && typeof saved.code === 'string' && saved.code !== original) {
          ta.value = saved.code; ta.dispatchEvent(new Event('input', { bubbles: true }));
          note.textContent = '↺ Votre code précédent a été restauré' + (isLive ? ' (appuyez sur Exécuter pour l\'appliquer à l\'aperçu)' : '') + '. « Réinitialiser » revient à l\'original.';
          note.classList.add('as-restored');
        } else if (saved) { localStorage.removeItem(key); }   // l'original a changé : ancien brouillon obsolète
      } catch (e) { /* données illisibles : on ignore */ }

      var timer = null;
      function flush() {
        clearTimeout(timer);
        try {
          if (ta.value === original) localStorage.removeItem(key);
          else localStorage.setItem(key, JSON.stringify({ h: h, code: ta.value, t: Date.now() }));
        } catch (e) { note.textContent = '⚠ Enregistrement impossible (stockage plein ou refusé).'; }
      }
      ta.addEventListener('input', function () { note.classList.remove('as-restored'); idle(); clearTimeout(timer); timer = setTimeout(flush, 400); });
      window.addEventListener('pagehide', flush);
      var reset = root.querySelector('.pg-reset, .lv-reset');
      if (reset) reset.addEventListener('click', function () { clearTimeout(timer); try { localStorage.removeItem(key); } catch (e) {} idle(); });
    });
  } else {                                                 // sommaire : bouton pour effacer les brouillons
    var box = document.getElementById('progression');
    if (!box) return;
    var n = keys().length;
    var p = document.createElement('p'); p.className = 'as-clear';
    p.innerHTML = n ? n + ' éditeur' + (n > 1 ? 's' : '') + ' avec du code enregistré. <button type="button" class="as-btn">Effacer mes brouillons de code</button>'
                    : 'Aucun brouillon de code enregistré.';
    box.appendChild(p);
    var b = p.querySelector('.as-btn');
    if (b) b.addEventListener('click', function () {
      if (!confirm('Effacer tout le code que vous avez modifié dans ce cours ? Cette action est définitive.')) return;
      keys().forEach(function (k) { localStorage.removeItem(k); });
      p.textContent = 'Brouillons effacés.';
    });
  }
})();
