// Bacs à sable POO interactifs avec protection multicouche :
// 1. Isolation dans <iframe sandbox="allow-scripts"> (pas d'accès au DOM parent ni au stockage).
// 2. Watchdog parent (heartbeat toutes les 250 ms) : détruit l'iframe si un gel > 1,5 s survient.
// 3. Bouton Arrêter + limite du nombre de messages dans le journal.
(function () {
  'use strict';

  const FREEZE_TIMEOUT_MS = 1500;
  const MAX_LOGS = 35;

  document.querySelectorAll('.pg-poo').forEach(initPooSandbox);

  function initPooSandbox(pg) {
    const textarea = pg.querySelector('.pg-code');
    const stage = pg.querySelector('.pg-stage');
    const output = pg.querySelector('.pg-out');
    const runBtn = pg.querySelector('.pg-run');
    const stopBtn = pg.querySelector('.pg-stop');
    const resetBtn = pg.querySelector('.pg-reset');
    const initialCode = textarea.value;
    const sandboxId = 'poo_' + Math.random().toString(36).slice(2, 10);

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
        ? '… (journal limité à ' + MAX_LOGS + ' entrées)'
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
      width: 100%; height: 100%; background: #0d1318;
      color: #e6edf3; font-family: system-ui, -apple-system, sans-serif;
      padding: 0.75rem; overflow: auto; font-size: 0.85rem;
    }
    #app { display: flex; flex-direction: column; gap: 0.6rem; }
    .card {
      background: #151e26; border: 1px solid #273644; border-radius: 6px;
      padding: 0.65rem 0.8rem;
    }
    .card h4 { margin: 0 0 0.35rem; color: #2aa379; font-size: 0.9rem; }
    .row { display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center; }
    button {
      background: #1f2d3a; color: #e6edf3; border: 1px solid #35495c;
      border-radius: 4px; padding: 0.3rem 0.65rem; font: inherit; font-size: 0.78rem;
      cursor: pointer;
    }
    button:hover { border-color: #2aa379; }
    .badge {
      display: inline-block; padding: 0.12rem 0.45rem; border-radius: 99px;
      font-size: 0.72rem; background: #1e3a32; color: #6fd3e0;
    }
    .muted { color: #94a3b8; font-size: 0.78rem; }
  </style>
</head>
<body>
  <div id="app"></div>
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
        const formatted = args.map(a => {
          if (typeof a === 'object' && a !== null) {
            try { return JSON.stringify(a); } catch (_) { return String(a); }
          }
          return String(a);
        }).join(' ');
        relay('log', formatted);
        origLog.apply(console, args);
      };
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
      iframe.setAttribute('title', 'Aperçu exécutable POO');
      iframe.srcdoc = buildSrcdoc(textarea.value);
      stage.appendChild(iframe);
      currentIframe = iframe;

      lastHeartbeat = Date.now();
      watchdogTimer = setInterval(() => {
        if (Date.now() - lastHeartbeat > FREEZE_TIMEOUT_MS) {
          destroyIframe();
          logMsg('system', 'Protection déclenchée : boucle infinie ou gel détecté (> 1,5 s). Exécution stoppée.');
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
