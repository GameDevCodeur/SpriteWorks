/* SpriteWorks — affichage et vérification publique d'un certificat (certificat.html?code=…).
   Accessible sans compte : la fonction sw_verify_certificate ne renvoie que le nom affiché,
   la formation et les dates, jamais l'adresse e-mail. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var df = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });
  function clean(code) { return String(code || '').trim().replace(/^SW-?/i, '').replace(/[^0-9a-f]/gi, '').toUpperCase(); }
  function pretty(code) { return 'SW-' + code.match(/.{1,4}/g).join('-'); }
  function say(text, error) { var s = $('certStatus'); s.textContent = text || ''; s.dataset.error = error ? 'true' : 'false'; }

  function showResult(kind, code, data) {
    $('certSheetWrap').hidden = kind === 'unknown';
    var badge = $('certBadge');
    badge.dataset.state = kind;
    badge.textContent = kind === 'valid' ? 'Certificat authentique' : kind === 'revoked' ? 'Certificat révoqué' : 'Code inconnu';
    $('certBadgeText').textContent = kind === 'valid'
      ? 'Ce certificat a bien été délivré par SpriteWorks Academy.'
      : kind === 'revoked' ? 'Ce certificat a été délivré puis révoqué le ' + df.format(new Date(data.revoked_at)) + '. Il n’est plus valable.'
        : 'Aucun certificat ne correspond à ce code. Vérifiez qu’il a été recopié sans erreur.';
    $('certVerdict').hidden = false;
    if (kind === 'unknown') return;

    $('certHolder').textContent = data.holder_name;
    $('certCourse').textContent = data.course_title;
    $('certDate').textContent = df.format(new Date(data.issued_at));
    $('certCode').textContent = pretty(code);
    $('certUrl').textContent = new URL('certificat.html', location.href).href.replace(/^https?:\/\//, '');
    $('certSheet').dataset.revoked = kind === 'revoked' ? 'true' : 'false';
    $('certPrint').hidden = kind !== 'valid';
    document.title = 'Certificat de ' + data.holder_name + ' — SpriteWorks';
    if (params.get('nouveau') === '1' && kind === 'valid') $('certNew').hidden = false;
  }

  async function verify(raw) {
    var code = clean(raw);
    $('certVerdict').hidden = true; $('certSheetWrap').hidden = true; $('certNew').hidden = true;
    if (code.length !== 16) { say('Un code de certificat compte 16 caractères (chiffres et lettres de A à F), par exemple SW-1A2B-3C4D-5E6F-7A8B.', true); return; }
    say('Vérification…');
    var db;
    try { db = await window.SpriteWorksDB.getClient(); }
    catch (e) { return say('Le service est momentanément indisponible : ' + (e.message || e), true); }
    var r = await db.rpc('sw_verify_certificate', { p_code: code });
    if (r.error) return say('Vérification impossible : ' + r.error.message, true);
    say('');
    var d = r.data || {};
    showResult(d.not_found ? 'unknown' : d.valid ? 'valid' : 'revoked', code, d);
    if (history.replaceState && clean(params.get('code')) !== code) history.replaceState(null, '', 'certificat.html?code=' + code);
  }

  $('certForm').addEventListener('submit', function (e) { e.preventDefault(); verify($('certInput').value); });
  $('certPrint').addEventListener('click', function () { window.print(); });
  if (params.get('code')) { var c0 = clean(params.get('code')); $('certInput').value = c0.length === 16 ? pretty(c0) : params.get('code'); verify(params.get('code')); }
})();
