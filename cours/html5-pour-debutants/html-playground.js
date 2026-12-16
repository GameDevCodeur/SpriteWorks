/* Atelier HTML/CSS V2.5.2 : aperçu isolé, diagnostics, accessibilité et sauvegarde locale. */
(function () {
  'use strict';
  var COURSE_KEY = 'spriteworks-html5-atelier-v252:';
  document.querySelectorAll('.hp').forEach(init);

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function init(lab, index) {
    var htmlArea = lab.querySelector('.pg-code');
    var frame = lab.querySelector('iframe');
    var out = lab.querySelector('.pg-out');
    var run = lab.querySelector('.pg-run');
    var reset = lab.querySelector('.pg-reset');
    if (!htmlArea || !frame || !out || !run || !reset) return;

    var initialHTML = htmlArea.value;
    var checks = [];
    var sourceChecks = [];
    try { checks = JSON.parse(lab.getAttribute('data-checks') || '[]'); } catch (e) { checks = []; }
    try { sourceChecks = JSON.parse(lab.getAttribute('data-source-checks') || '[]'); } catch (e) { sourceChecks = []; }
    // data-draft-version : à incrémenter quand le code de départ change, pour ne pas restaurer un ancien brouillon.
    var draftVersion = lab.getAttribute('data-draft-version');
    var storageKey = COURSE_KEY + location.pathname + ':' + index + (draftVersion ? ':v' + draftVersion : '');
    var initialCSS = '/* Personnalisez l’apparence de votre page */\nbody {\n  font-family: Arial, sans-serif;\n  line-height: 1.5;\n  margin: 1.5rem;\n  color: #243142;\n}\nh1 {\n  color: #2457a7;\n}\n';
    var cssArea = make('textarea', 'pg-code pg-css-code');
    cssArea.setAttribute('spellcheck', 'false');
    cssArea.setAttribute('autocomplete', 'off');
    cssArea.setAttribute('autocapitalize', 'off');
    cssArea.setAttribute('aria-label', 'Code CSS modifiable');
    cssArea.value = initialCSS;

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (e) {}
    if (saved && typeof saved.html === 'string') htmlArea.value = saved.html;
    if (saved && typeof saved.css === 'string') cssArea.value = saved.css;

    var oldParent = htmlArea.parentNode;
    var note = make('p', 'hp-editor-note', 'Atelier : écrivez votre HTML, passez dans l’onglet CSS pour le mettre en forme, puis lancez les tests. Votre brouillon est sauvegardé dans ce navigateur.');
    oldParent.insertBefore(note, htmlArea);
    var tabs = make('div', 'hp-editor-tabs');
    var htmlTab = make('button', 'hp-tab is-active', 'HTML');
    var cssTab = make('button', 'hp-tab', 'CSS');
    htmlTab.type = cssTab.type = 'button';
    htmlTab.setAttribute('aria-pressed', 'true');
    cssTab.setAttribute('aria-pressed', 'false');
    tabs.append(htmlTab, cssTab);
    var htmlPanel = make('div', 'hp-editor-panel is-active');
    var cssPanel = make('div', 'hp-editor-panel');
    oldParent.insertBefore(tabs, htmlArea);
    htmlPanel.appendChild(htmlArea);
    cssPanel.appendChild(cssArea);
    oldParent.insertBefore(htmlPanel, tabs.nextSibling);
    oldParent.insertBefore(cssPanel, htmlPanel.nextSibling);

    var previewTools = make('div', 'hp-preview-tools');
    previewTools.appendChild(make('span', '', 'Format aperçu :'));
    var wide = make('button', 'hp-size is-active', 'Ordinateur');
    var narrow = make('button', 'hp-size', 'Mobile');
    wide.type = narrow.type = 'button';
    previewTools.append(wide, narrow);
    var preview = frame.closest('.hp-preview');
    if (preview) preview.insertBefore(previewTools, frame);

    function setTab(which) {
      var isHTML = which === 'html';
      htmlPanel.classList.toggle('is-active', isHTML);
      cssPanel.classList.toggle('is-active', !isHTML);
      htmlTab.classList.toggle('is-active', isHTML);
      cssTab.classList.toggle('is-active', !isHTML);
      htmlTab.setAttribute('aria-pressed', String(isHTML));
      cssTab.setAttribute('aria-pressed', String(!isHTML));
      (isHTML ? htmlArea : cssArea).focus();
    }
    htmlTab.addEventListener('click', function () { setTab('html'); });
    cssTab.addEventListener('click', function () { setTab('css'); });
    wide.addEventListener('click', function () { frame.classList.remove('is-mobile'); wide.classList.add('is-active'); narrow.classList.remove('is-active'); });
    narrow.addEventListener('click', function () { frame.classList.add('is-mobile'); narrow.classList.add('is-active'); wide.classList.remove('is-active'); });

    function line(type, message) {
      var el = make('div', 'pg-line pg-' + type, message);
      out.appendChild(el);
    }
    function diagnostic(parsed) {
      var warnings = [];
      if (!parsed.documentElement.hasAttribute('lang') || !parsed.documentElement.getAttribute('lang').trim()) warnings.push(['warn', 'Accessibilité : ajoutez lang="fr" sur html.']);
      if (!parsed.querySelector('title')) warnings.push(['warn', 'Structure : ajoutez un élément title dans head.']);
      if (!parsed.querySelector('meta[name="viewport"]')) warnings.push(['warn', 'Responsive : ajoutez la balise meta viewport.']);
      var ids = Array.prototype.map.call(parsed.querySelectorAll('[id]'), function (el) { return el.id; });
      if (ids.some(function (id, i) { return ids.indexOf(id) !== i; })) warnings.push(['error', 'HTML : un identifiant id est utilisé plusieurs fois.']);
      parsed.querySelectorAll('img').forEach(function (img) { if (!img.hasAttribute('alt')) warnings.push(['warn', 'Accessibilité : une image ne possède pas d’attribut alt.']); });
      parsed.querySelectorAll('a').forEach(function (a) { if (!a.textContent.trim() && !a.querySelector('img[alt]:not([alt=""])')) warnings.push(['warn', 'Accessibilité : un lien ne possède pas de texte explicite.']); });
      parsed.querySelectorAll('input,select,textarea').forEach(function (field) {
        if (field.type === 'hidden' || field.type === 'submit' || field.type === 'button') return;
        var id = field.id;
        var linked = id && parsed.querySelector('label[for="' + CSS.escape(id) + '"]');
        if (!linked && !field.closest('label') && !field.hasAttribute('aria-label')) warnings.push(['warn', 'Accessibilité : un champ de formulaire n’a pas de label associé.']);
      });
      var h1 = parsed.querySelectorAll('h1');
      if (h1.length > 1) warnings.push(['warn', 'Structure : plusieurs titres h1 ont été détectés.']);
      warnings.forEach(function (item) { line(item[0], (item[0] === 'error' ? '✘ ' : '⚠ ') + item[1]); });
      if (!warnings.length) line('info', 'Diagnostic : aucun problème courant détecté.');
    }
    // Le navigateur ne signale pas les erreurs de syntaxe CSS (replaceSync les ignore) :
    // on vérifie ce qui peut l'être de façon fiable, sans annoncer que le CSS est « valide ».
    function cssProblem(css) {
      var depth = 0, i = 0, c, q;
      while (i < css.length) {
        c = css[i];
        if (c === '/' && css[i + 1] === '*') {
          var end = css.indexOf('*/', i + 2);
          if (end < 0) return 'un commentaire /* n’est pas fermé par */';
          i = end + 2; continue;
        }
        if (c === '\\') { i += 2; continue; }
        if (c === '"' || c === "'") {
          q = c; i++;
          while (i < css.length && css[i] !== q && css[i] !== '\n') i += css[i] === '\\' ? 2 : 1;
          i++; continue;
        }
        if (c === '{') depth++;
        else if (c === '}' && --depth < 0) return 'une accolade } est en trop';
        i++;
      }
      return depth ? 'une accolade { n’est pas fermée' : '';
    }
    function validateCSS(css) {
      var problem = cssProblem(css);
      if (problem) line('error', '✘ CSS : ' + problem + '.');
      return !problem;
    }
    function save() {
      try { localStorage.setItem(storageKey, JSON.stringify({ html: htmlArea.value, css: cssArea.value })); }
      catch (e) { line('warn', 'Sauvegarde locale indisponible dans ce navigateur.'); }
    }
    function execute() {
      out.textContent = '';
      var html = htmlArea.value;
      var css = cssArea.value;
      var parsed = new DOMParser().parseFromString(html, 'text/html');
      var passed = 0;
      var cssOK = validateCSS(css);
      try {
        var safeCSS = css.replace(/<\/style/gi, '<\\/style');
        var previewHTML = html;
        if (/<head(?:\s[^>]*)?>/i.test(previewHTML)) {
          previewHTML = previewHTML.replace(/<\/head\s*>/i, '<style>' + safeCSS + '</style></head>');
        } else {
          previewHTML = '<!doctype html><html><head><meta charset="utf-8"><style>' + safeCSS + '</style></head><body>' + (parsed.body ? parsed.body.innerHTML : html) + '</body></html>';
        }
        frame.srcdoc = previewHTML;
      } catch (e) { line('error', 'Impossible de générer l’aperçu : ' + e.message); }
      checks.forEach(function (test) {
        var ok = false;
        try { ok = !!parsed.querySelector(test.selector); } catch (e) {}
        if (ok) passed++;
        line(ok ? 'info' : 'error', (ok ? '✔ ' : '✘ ') + test.label);
      });
      sourceChecks.forEach(function (test) {
        var ok = false;
        try { ok = new RegExp(test.pattern, test.flags || 'i').test(html); } catch (e) {}
        if (ok) passed++;
        line(ok ? 'info' : 'error', (ok ? '✔ ' : '✘ ') + test.label);
      });
      var totalChecks = checks.length + sourceChecks.length;
      line(passed === totalChecks && cssOK ? 'info' : 'system', passed + '/' + totalChecks + ' tests HTML réussis' + (cssOK ? '.' : ' · corrigez le CSS.'));
      diagnostic(parsed);
      save();
      lab.dispatchEvent(new CustomEvent('spriteworks:exercise-run', { bubbles: true, detail: { passed: passed, total: totalChecks, success: passed === totalChecks && cssOK } }));
    }
    run.addEventListener('click', execute);
    reset.addEventListener('click', function () {
      htmlArea.value = initialHTML;
      cssArea.value = initialCSS;
      try { localStorage.removeItem(storageKey); } catch (e) {}
      execute();
    });
    [htmlArea, cssArea].forEach(function (area) {
      area.addEventListener('input', function () { area.rows = Math.max(8, area.value.split('\n').length + 1); save(); });
      area.addEventListener('keydown', function (event) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); execute(); }
        if (event.key === 'Tab' && !event.shiftKey) { event.preventDefault(); area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end'); }
      });
    });
    htmlArea.rows = Math.max(8, htmlArea.value.split('\n').length + 1);
    cssArea.rows = Math.max(8, cssArea.value.split('\n').length + 1);
    execute();
  }
})();
