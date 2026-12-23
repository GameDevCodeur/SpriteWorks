/* Ateliers HTML/CSS/JavaScript du prologue Tetris. Chaque aperçu est créé à la demande dans un iframe sandboxé. */
(function () {
  'use strict';
  document.querySelectorAll('.tetris-code-lab').forEach(function (lab, index) { init(lab, index); });

  function init(lab, index) {
    var editors = {};
    lab.querySelectorAll('[data-editor]').forEach(function (area) {
      editors[area.getAttribute('data-editor')] = area;
    });
    var frame = lab.querySelector('iframe');
    var output = lab.querySelector('.tetris-lab-output');
    var tabs = Array.prototype.slice.call(lab.querySelectorAll('.tetris-lab-tab'));
    var panels = Array.prototype.slice.call(lab.querySelectorAll('.tetris-lab-panel'));
    var initial = { html: editors.html.value, css: editors.css.value, js: editors.js.value };
    var storageKey = 'spriteworks-tetris-basics-lab:' + location.pathname + ':' + (lab.getAttribute('data-draft-version') || '1') + ':lab:' + (lab.getAttribute('data-lab-id') || index);
    var hasExecuted = false;
    var labId = 'tetris-lab-' + index;

    /* Relier explicitement chaque onglet à son panneau pour les technologies d'assistance. */
    tabs.forEach(function (tab) {
      var name = tab.getAttribute('data-tab');
      var panel = panels.filter(function (item) {
        return item.querySelector('[data-editor]').getAttribute('data-editor') === name;
      })[0];
      tab.id = labId + '-tab-' + name;
      tab.setAttribute('aria-controls', labId + '-panel-' + name);
      tab.setAttribute('tabindex', tab.classList.contains('is-active') ? '0' : '-1');
      if (panel) {
        panel.id = labId + '-panel-' + name;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        panel.setAttribute('tabindex', '0');
      }
    });

    try {
      var saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved) Object.keys(editors).forEach(function (key) {
        if (typeof saved[key] === 'string') editors[key].value = saved[key];
      });
    } catch (error) {}

    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          html: editors.html.value, css: editors.css.value, js: editors.js.value
        }));
      } catch (error) {}
    }

    function selectTab(name, focusTab) {
      tabs.forEach(function (tab) {
        var active = tab.getAttribute('data-tab') === name;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.setAttribute('tabindex', active ? '0' : '-1');
      });
      panels.forEach(function (panel) {
        var active = panel.querySelector('[data-editor]').getAttribute('data-editor') === name;
        panel.classList.toggle('is-active', active);
      });
      if (focusTab) {
        var selected = tabs.filter(function (tab) { return tab.getAttribute('data-tab') === name; })[0];
        if (selected) selected.focus();
      } else {
        editors[name].focus();
      }
    }

    tabs.forEach(function (tab, tabIndex) {
      tab.addEventListener('click', function () { selectTab(tab.getAttribute('data-tab'), false); });
      tab.addEventListener('keydown', function (event) {
        var next = tabIndex;
        if (event.key === 'ArrowRight') next = (tabIndex + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (tabIndex - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(tabs[next].getAttribute('data-tab'), true);
      });
    });

    function execute() {
      var token = 'tetris-' + Math.random().toString(36).slice(2);
      /* La console est transmise au panneau extérieur : elle ne modifie jamais la page de l'apprenant. */
      var bridge = '<script>(function(){' +
        'var token=' + JSON.stringify(token) + ';' +
        'function send(kind,args){var text=Array.prototype.map.call(args,function(v){try{return typeof v==="string"?v:JSON.stringify(v)}catch(e){return String(v)}}).join(" ");' +
        'parent.postMessage({token:token,kind:kind,text:text},"*");}' +
        '["log","info","warn","error"].forEach(function(k){console[k]=function(){send(k,arguments);};});' +
        'window.addEventListener("error",function(e){send("error",[e.message]);});' +
        '})();</' + 'script>';
      var isGridChallenge = lab.getAttribute('data-challenge') === 'grid-bounds';
      var executionScript = '<script>try{' +
        (isGridChallenge
          ? 'var buildChallenge = new Function(' + JSON.stringify(editors.js.value + '\n;return typeof estDansLaGrille === "function" ? estDansLaGrille : null;') + ');' +
            'var checkGrid = buildChallenge();' +
            'var challengePassed = typeof checkGrid === "function" && checkGrid(4, 7) === true && checkGrid(0, 0) === true && checkGrid(9, 19) === true && checkGrid(10, 7) === false && checkGrid(4, 20) === false && checkGrid(-1, 7) === false && checkGrid(4, -1) === false;' +
            'console.log(challengePassed ? "Défi réussi : tous les tests de limites sont corrects." : "Défi non validé : vérifiez votre fonction et les limites 0 à 9 / 0 à 19.");' +
            'parent.postMessage({token:' + JSON.stringify(token) + ',kind:"challenge",passed:challengePassed},"*");'
          : '(new Function(' + JSON.stringify(editors.js.value) + '))();') +
        '}catch(error){console.error(error.name + ": " + error.message);' +
        (isGridChallenge ? 'parent.postMessage({token:' + JSON.stringify(token) + ',kind:"challenge",passed:false},"*");' : '') +
        '}</' + 'script>';
      var documentHTML = '<!doctype html><html lang="fr"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<style>' + editors.css.value + '</style></head><body>' +
        editors.html.value + bridge + executionScript + '</body></html>';

      output.textContent = 'Exécution…';
      var listener = function (event) {
        if (event.source !== frame.contentWindow || !event.data || event.data.token !== token) return;
        if (event.data.kind === 'challenge') {
          window.dispatchEvent(new CustomEvent('sw:tetris-grid-challenge', { detail: { passed: !!event.data.passed } }));
          return;
        }
        var line = document.createElement('div');
        line.className = event.data.kind === 'error' ? 'is-error' : '';
        line.textContent = (event.data.kind === 'error' ? 'Erreur : ' : event.data.kind === 'warn' ? 'Avertissement : ' : '') + event.data.text;
        if (output.textContent === 'Exécution…') output.textContent = '';
        output.appendChild(line);
      };
      window.addEventListener('message', listener);
      frame.onload = function () {
        window.setTimeout(function () { window.removeEventListener('message', listener); }, 5000);
      };
      frame.srcdoc = documentHTML;
      hasExecuted = true;
      save();
      window.setTimeout(function () {
        if (output.textContent === 'Exécution…') output.textContent = 'Exécution terminée. Aucun message console.';
      }, 800);
    }

    lab.querySelector('.tetris-lab-run').addEventListener('click', execute);
    lab.querySelector('.tetris-lab-reset').addEventListener('click', function () {
      Object.keys(editors).forEach(function (key) { editors[key].value = initial[key]; });
      try { localStorage.removeItem(storageKey); } catch (error) {}
      execute();
    });

    Object.keys(editors).forEach(function (key) {
      var area = editors[key];
      area.addEventListener('input', function () {
        area.rows = Math.max(8, area.value.split('\n').length + 1);
        save();
        if (lab.getAttribute('data-challenge') === 'grid-bounds') {
          window.dispatchEvent(new CustomEvent('sw:tetris-lab-edited'));
        }
        if (hasExecuted) output.textContent = 'Code modifié : cliquez sur « Exécuter » pour actualiser l’aperçu.';
      });
      area.addEventListener('keydown', function (event) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          execute();
        } else if (event.key === 'Tab' && !event.shiftKey) {
          event.preventDefault();
          area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end');
          save();
        }
      });
    });

    /* Aucun iframe n'est chargé tant que l'apprenant ne lance pas un atelier. */
    output.textContent = 'Modifiez le code, puis cliquez sur « Exécuter ».';
  }
})();
