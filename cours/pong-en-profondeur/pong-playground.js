// Bacs à sable interactifs pour le cours Pong.
// Protection multicouche :
// 1. Exécution dans un <iframe sandbox="allow-scripts"> sans accès au DOM parent ni au stockage.
// 2. Watchdog parent (heartbeat toutes les 250 ms) : détruit l'iframe en cas de boucle infinie (> 1.5s).
// 3. Limitation du débit de logs pour éviter le gel par saturation DOM.
(function () {
  'use strict';

  const FREEZE_TIMEOUT_MS = 1500;
  const MAX_LOGS = 30;

  document.querySelectorAll('.pg-game').forEach(initGameSandbox);

  function initGameSandbox(pg) {
    const textarea = pg.querySelector('.pg-code');
    const stage = pg.querySelector('.pg-stage');
    const output = pg.querySelector('.pg-out');
    const runBtn = pg.querySelector('.pg-run');
    const stopBtn = pg.querySelector('.pg-stop');
    const resetBtn = pg.querySelector('.pg-reset');
    const initialCode = textarea.value;
    const sandboxId = 'pg_' + Math.random().toString(36).slice(2, 10);

    let currentIframe = null;
    let watchdogTimer = null;
    let lastHeartbeat = 0;
    let logCount = 0;

    function logMsg(type, text) {
      if (logCount >= MAX_LOGS) return;
      logCount++;
      const div = document.createElement('div');
      div.className = 'pg-' + type;
      div.textContent = (logCount === MAX_LOGS)
        ? '… (journal limité à ' + MAX_LOGS + ' messages)'
        : '› ' + text;
      output.appendChild(div);
    }

    function destroyIframe() {
      clearInterval(watchdogTimer);
      watchdogTimer = null;
      if (currentIframe) {
        currentIframe.remove();
        currentIframe = null;
      }
    }

    function buildSrcdoc(userJs) {
      const safeJs = userJs.replace(/<\/script>/gi, '<\\/script>');
      return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%; height: 100%; background: #090d10;
      display: flex; align-items: center; justify-content: center;
      overflow: hidden; font-family: system-ui, sans-serif; color: #fff;
    }
    canvas {
      background: #0f161c;
      border: 1px solid #2a3945;
      max-width: 100%;
      max-height: 100%;
      display: block;
      outline: none;
    }
    canvas:focus { border-color: #2aa379; }
  </style>
</head>
<body>
  <canvas id="pong" width="600" height="320" tabindex="0"></canvas>
  <script>
    (function() {
      const ID = ${JSON.stringify(sandboxId)};
      function relay(type, text) {
        parent.postMessage({ source: ID, type: type, text: String(text) }, '*');
      }
      setInterval(() => relay('heartbeat', ''), 250);

      window.onerror = function(msg, url, line) {
        relay('error', 'Ligne ' + line + ' : ' + msg);
        return true;
      };
      const origLog = console.log;
      console.log = function(...args) {
        relay('log', args.join(' '));
        origLog.apply(console, args);
      };
      const c = document.getElementById('pong');
      c.addEventListener('click', () => c.focus());
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      }, { passive: false });
    })();
  <\/script>
  <script>
    ${safeJs}
  <\/script>
</body>
</html>`;
    }

    function run() {
      destroyIframe();
      output.textContent = '';
      logCount = 0;

      const iframe = document.createElement('iframe');
      iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.setAttribute('title', 'Aperçu exécutable du jeu Pong');
      iframe.srcdoc = buildSrcdoc(textarea.value);
      stage.appendChild(iframe);
      currentIframe = iframe;

      lastHeartbeat = Date.now();
      watchdogTimer = setInterval(() => {
        if (Date.now() - lastHeartbeat > FREEZE_TIMEOUT_MS) {
          destroyIframe();
          logMsg('system', 'Protection déclenchée : boucle infinie ou gel détecté (> 1,5 s). Exécution interrompue.');
        }
      }, 400);
    }

    window.addEventListener('message', (event) => {
      if (!currentIframe || event.source !== currentIframe.contentWindow) return;
      const data = event.data;
      if (!data || data.source !== sandboxId) return;

      if (data.type === 'heartbeat') {
        lastHeartbeat = Date.now();
      } else {
        logMsg(data.type, data.text);
      }
    });

    runBtn.addEventListener('click', run);
    stopBtn.addEventListener('click', () => {
      destroyIframe();
      logMsg('system', 'Exécution arrêtée manuellement.');
    });
    resetBtn.addEventListener('click', () => {
      textarea.value = initialCode;
      run();
    });

    textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        run();
      } else if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        const s = textarea.selectionStart;
        textarea.setRangeText('  ', s, textarea.selectionEnd, 'end');
      }
    });

    run();
  }
})();
