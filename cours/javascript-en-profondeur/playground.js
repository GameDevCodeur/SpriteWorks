// Bacs à sable JavaScript : chaque bloc « .pg » est un petit éditeur exécutable.
// Le code s'exécute dans un Web Worker (isolé de la page, sans accès au DOM) :
// une boucle infinie est détectée puis interrompue sans bloquer la page.
(function () {
  'use strict';

  const WORKER_SOURCE = `
    function fmt(v, depth) {
      depth = depth || 0;
      if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
      if (typeof v === 'function') return '[Function ' + (v.name || 'anonyme') + ']';
      if (typeof v === 'bigint') return v + 'n';
      if (typeof v === 'symbol') return v.toString();
      if (v === undefined) return 'undefined';
      if (v === null) return 'null';
      if (v instanceof Error) return v.name + ': ' + v.message;
      if (v instanceof Date) return v.toISOString();
      if (Array.isArray(v)) {
        if (depth > 3) return '[Array]';
        return '[' + v.map(function (x) { return fmt(x, depth + 1); }).join(', ') + ']';
      }
      if (v instanceof Map) {
        return 'Map(' + v.size + ') {' + Array.from(v).map(function (p) { return fmt(p[0], 1) + ' => ' + fmt(p[1], 1); }).join(', ') + '}';
      }
      if (v instanceof Set) {
        return 'Set(' + v.size + ') {' + Array.from(v).map(function (x) { return fmt(x, 1); }).join(', ') + '}';
      }
      if (typeof v === 'object') {
        if (depth > 3) return '[Object]';
        var proto = Object.getPrototypeOf(v);
        var name = proto && proto.constructor && proto.constructor.name !== 'Object' ? proto.constructor.name + ' ' : '';
        var keys = Object.keys(v);
        if (!keys.length) return name + '{}';
        return name + '{ ' + keys.map(function (k) { return k + ': ' + fmt(v[k], depth + 1); }).join(', ') + ' }';
      }
      return String(v);
    }
    function send(type, args) {
      postMessage({ type: type, text: args.map(function (a) { return fmt(a, 0); }).join(' ') });
    }
    var shim = {
      log: function () { send('log', Array.prototype.slice.call(arguments)); },
      info: function () { send('info', Array.prototype.slice.call(arguments)); },
      warn: function () { send('warn', Array.prototype.slice.call(arguments)); },
      error: function () { send('error', Array.prototype.slice.call(arguments)); },
      table: function (d) { send('log', [d]); }
    };
    setInterval(function () { postMessage({ type: 'tick' }); }, 200);
    self.addEventListener('unhandledrejection', function (e) {
      send('error', ['Promesse rejetée non gérée : ' + fmt(e.reason, 0)]);
      e.preventDefault();
    });
    self.onmessage = async function (e) {
      var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      try {
        var fn = new AsyncFunction('console', e.data);
        await fn(shim);
      } catch (err) {
        send('error', [err]);
      }
    };
  `;

  let workerUrl = null;
  try {
    workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
  } catch (error) { /* géré plus bas */ }

  const MAX_RUN_MS = 8000;   // arrêt silencieux du worker (laisse le temps aux exemples asynchrones)
  const FREEZE_MS = 1500;    // pas de signe de vie pendant ce délai : boucle infinie probable
  const MAX_LINES = 200;

  document.querySelectorAll('.pg').forEach(init);

  function init(pg) {
    const textarea = pg.querySelector('.pg-code');
    const output = pg.querySelector('.pg-out');
    const runButton = pg.querySelector('.pg-run');
    const resetButton = pg.querySelector('.pg-reset');
    const initialCode = textarea.value;
    let worker = null;
    let watchdog = null;
    let stopTimer = null;
    let lastTick = 0;
    let lines = 0;

    function fitHeight() {
      textarea.rows = Math.max(3, textarea.value.split('\n').length + 1);
    }

    function stop() {
      clearInterval(watchdog);
      clearTimeout(stopTimer);
      if (worker) { worker.terminate(); worker = null; }
    }

    function append(type, text) {
      if (lines >= MAX_LINES) return;
      lines++;
      const line = document.createElement('div');
      line.className = 'pg-line pg-' + type;
      line.textContent = lines === MAX_LINES ? '… (affichage limité à ' + MAX_LINES + ' lignes)' : text;
      output.appendChild(line);
    }

    function run() {
      stop();
      output.textContent = '';
      lines = 0;
      if (!workerUrl || typeof Worker === 'undefined') {
        append('error', 'Votre navigateur ne permet pas d’exécuter ce code ici. Copiez-le dans la console (F12).');
        return;
      }
      try {
        worker = new Worker(workerUrl);
      } catch (error) {
        append('error', 'Exécution impossible dans ce contexte. Copiez le code dans la console (F12).');
        return;
      }
      lastTick = Date.now();
      worker.onmessage = (event) => {
        const message = event.data;
        if (message.type === 'tick') { lastTick = Date.now(); return; }
        append(message.type, message.text);
      };
      worker.onerror = (event) => {
        append('error', event.message || 'Erreur');
        event.preventDefault();
      };
      watchdog = setInterval(() => {
        if (Date.now() - lastTick > FREEZE_MS) {
          stop();
          append('system', '⏹ Exécution interrompue : le code semble tourner indéfiniment (boucle infinie ?).');
        }
      }, 500);
      stopTimer = setTimeout(stop, MAX_RUN_MS);
      worker.postMessage(textarea.value);
      // une exécution sans aucune sortie : on l'indique après un court délai
      setTimeout(() => {
        if (lines === 0 && worker) append('system', '(aucune sortie : utilisez console.log pour afficher une valeur)');
      }, 700);
    }

    runButton.addEventListener('click', run);
    resetButton.addEventListener('click', () => {
      textarea.value = initialCode;
      fitHeight();
      run();
    });
    textarea.addEventListener('input', fitHeight);
    textarea.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        run();
      } else if (event.key === 'Tab' && !event.shiftKey) {
        event.preventDefault();
        const start = textarea.selectionStart;
        textarea.setRangeText('  ', start, textarea.selectionEnd, 'end');
        fitHeight();
      }
    });

    fitHeight();
    if (pg.dataset.autorun !== 'false') run();
  }
})();
