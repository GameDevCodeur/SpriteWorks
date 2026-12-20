/* SpriteWorks — bac à sable Z80 : éditeur, assembleur, exécution dans un Worker, registres, mémoire, exercices vérifiés.
   Usage dans une page de cours :
     <div class="z80pg" data-id="ex1" data-title="Mon premier programme" data-rows="10" data-required>
       <script type="text/plain" class="z80pg-code"> ... code de départ ... (balise fermante script)
       <script type="application/json" class="z80pg-exercise"> { "cases": [ { "checks": [ ... ] } ] } (balise fermante script)
     </div>
   Sans bloc « z80pg-exercise », c'est un simple bac à sable (« à essayer »). */
(function () {
  'use strict';
  var Z = window.SWZ80;
  if (!Z || !Z.assemble) { console.warn('[SpriteWorks] z80-asm.js doit être chargé avant z80-playground.js'); return; }
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  var BASE = SCRIPT_SRC.replace(/[^\/]*$/, '');
  var COURSE = ((location.pathname.match(/\/cours\/([^\/]+)\//) || [])[1]) || 'z80';
  var CHAPTER = ((location.pathname.match(/\/chapitres\/([^\/]+?)(?:\.html)?$/) || [])[1]) || null;
  var uid = 0;

  // Routines du firmware simulées par le worker : à ces adresses la mémoire est vide, il n'y a pas d'instruction à désassembler.
  var FIRMWARE = {
    0xbb06: 'KM WAIT CHAR : attend une touche et la renvoie dans A',
    0xbb09: 'KM READ CHAR : lit une touche sans attendre (retenue C = 1 si une touche est disponible)',
    0xbb18: 'KM WAIT KEY : attend une touche, renvoie son code dans A et met C à 1',
    0xbb5a: 'TXT OUTPUT : affiche le caractère dont le code est dans A',
    0xbc0e: 'SCR SET MODE : choisit le mode d’écran (A = 0, 1 ou 2) et efface l’écran',
    0xbc14: 'SCR CLEAR : efface le texte et l’écran',
    0xbc32: 'SCR SET INK : affecte l’encre B au stylo A',
    0xbc38: 'SCR SET BORDER : choisit l’encre B pour la bordure'
  };
  // Les 27 couleurs du Gate Array, dans l'ordre des numéros d'encre du firmware (R, G, B de 0 à 2).
  var INKRGB = ['000','002','006','200','202','206','600','602','606','020','022','026','220','222','226','620','622','626','060','062','066','260','262','266','660','662','666'];
  var LEVEL = { 0: 0, 2: 128, 6: 255 };   // chiffre du tableau -> intensité du canal (0, 128 ou 255)
  function inkCss(i) { var c = INKRGB[((i % 27) + 27) % 27]; return [LEVEL[c[0]], LEVEL[c[1]], LEVEL[c[2]]]; }
  // Lit le stylo du pixel (x, y) dans la mémoire vidéo (&C000-&FFFF), selon le mode.
  function penAt(mem, mode, x, y) {
    var ppb = mode === 0 ? 2 : mode === 1 ? 4 : 8, b = mem[0xc000 + (y & 7) * 0x800 + (y >> 3) * 80 + Math.floor(x / ppb)], p = x % ppb;
    if (mode === 2) return (b >> (7 - p)) & 1;
    if (mode === 1) return ((b >> (7 - p)) & 1) | (((b >> (3 - p)) & 1) << 1);
    return p === 0 ? (((b >> 7) & 1) | (((b >> 3) & 1) << 1) | (((b >> 5) & 1) << 2) | (((b >> 1) & 1) << 3))
                   : (((b >> 6) & 1) | (((b >> 2) & 1) << 1) | (((b >> 4) & 1) << 2) | ((b & 1) << 3));
  }
  function h2(v) { return Z.hex(v & 255, 2); }
  function h4(v) { return Z.hex(v & 0xffff, 4); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(key, val) { try { if (val === undefined) { var r = localStorage.getItem(key); return r === null ? null : JSON.parse(r); } if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }

  function Playground(root) {
    var self = this; this.root = root; this.n = ++uid;
    this.id = root.getAttribute('data-id') || ('pg' + this.n);
    this.title = root.getAttribute('data-title') || '';
    var codeEl = root.querySelector('.z80pg-code'), exEl = root.querySelector('.z80pg-exercise');
    this.starter = codeEl ? codeEl.textContent.replace(/^\n/, '').replace(/\s+$/, '') + '\n' : '';
    this.exercise = null;
    if (exEl) { try { this.exercise = JSON.parse(exEl.textContent); } catch (e) { console.warn('Exercice Z80 illisible', e); } }
    this.required = root.hasAttribute('data-required');
    this.rows = parseInt(root.getAttribute('data-rows'), 10) || Math.max(8, Math.min(24, this.starter.split('\n').length + 1));
    this.pending = {}; this.msgId = 0; this.worker = null; this.loadedCode = null; this.prev = null; this.state = null; this.asm = null; this.running = false;
    this.storeKey = 'spriteworks-z80:' + COURSE + ':' + this.id;
    this.doneKey = 'spriteworks-z80-done:' + COURSE;
    this.build();
    this.setCode(store(this.storeKey) || this.starter);
    if (this.exercise && this.isDone()) this.markDone(true);
    // Les blocs d'amorce sont retirés après lecture
    [codeEl, exEl].forEach(function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); });
  }
  var P = Playground.prototype;

  P.build = function () {
    var n = this.n, r = this.root, ex = !!this.exercise;
    r.classList.add('z80-ready');
    r.innerHTML =
      '<div class="z80-head"><span class="z80-title">' + esc(this.title || (ex ? 'Exercice' : 'Éditeur Z80')) + '</span><span class="z80-tag">' + (ex ? 'exercice vérifié' : 'à essayer') + '</span></div>' +
      '<div class="z80-body">' +
      '<div class="z80-edit">' +
        '<label class="sr-only" for="z80-code-' + n + '">Code assembleur Z80</label>' +
        '<textarea id="z80-code-' + n + '" class="z80-code" rows="' + this.rows + '" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea>' +
        '<div class="z80-actions">' +
          '<button type="button" class="btn btn-primary btn-sm z80-run">Assembler et exécuter</button>' +
          '<button type="button" class="btn btn-outline btn-sm z80-step">Pas à pas</button>' +
          '<button type="button" class="btn btn-outline btn-sm z80-stop" hidden>Arrêter</button>' +
          '<button type="button" class="btn btn-outline btn-sm z80-reset">Réinitialiser la machine</button>' +
          (ex ? '<button type="button" class="btn btn-primary btn-sm z80-check">Vérifier mon exercice</button>' : '') +
          '<button type="button" class="btn btn-outline btn-sm z80-restore">Code de départ</button>' +
        '</div>' +
        '<p class="z80-status" role="status" aria-live="polite"></p>' +
        '<ul class="z80-errors" aria-label="Erreurs d’assemblage"></ul>' +
      '</div>' +
      '<div class="z80-side">' +
        '<table class="z80-regs"><caption class="sr-only">Registres du processeur (hexadécimal, puis décimal)</caption><tbody></tbody></table>' +
        '<div class="z80-flags" aria-label="Drapeaux"></div>' +
        '<div class="z80-next" aria-live="off"></div>' +
        (r.hasAttribute('data-screen') ? '<div class="z80-screenwrap"><span class="z80-outlabel" id="z80-scrl-' + n + '">Écran (mémoire vidéo &amp;C000-&amp;FFFF)</span><div class="z80-screenbox"><canvas class="z80-screen" width="320" height="200" role="img" aria-labelledby="z80-scrl-' + n + '"></canvas></div><p class="z80-screeninfo"></p><div class="z80-anim" hidden><button type="button" class="btn btn-outline btn-sm z80-anim-play">▶ Rejouer</button><input type="range" class="z80-anim-range" min="0" max="0" value="0" aria-label="Image de l’animation"><span class="z80-anim-info" aria-live="off"></span></div></div>' : '') +
        '<div class="z80-outwrap"><span class="z80-outlabel" id="z80-outl-' + n + '">Sortie texte (CALL &amp;BB5A)</span><pre class="z80-out" aria-labelledby="z80-outl-' + n + '"></pre></div>' +
      '</div></div>' +
      (ex ? '<div class="z80-results" aria-live="polite"></div>' : '') +
      (r.hasAttribute('data-keys') ? '<div class="z80-keyswrap"><label for="z80-keys-' + n + '">Touches simulées (file d’attente du clavier ; <code>\\r</code> = Entrée)</label> <input id="z80-keys-' + n + '" class="z80-keys" type="text" autocomplete="off" spellcheck="false" value="' + esc(r.getAttribute('data-keys')) + '"></div>' : '') +
      (r.hasAttribute('data-joy') ? '<div class="z80-keyswrap"><label for="z80-joy-' + n + '">Manette simulée (joystick 0, image par image : <code>H</code> haut, <code>B</code> bas, <code>G</code> gauche, <code>D</code> droite, <code>1</code> tir 1, <code>2</code> tir 2, <code>.</code> rien ; <code>Dx10</code> = 10 images ; <code>D+Hx3</code> = deux directions)</label> <input id="z80-joy-' + n + '" class="z80-joy" type="text" autocomplete="off" spellcheck="false" value="' + esc(r.getAttribute('data-joy')) + '"></div>' : '') +
      (r.hasAttribute('data-basic') ? '<details class="z80-basic"><summary>Chargeur BASIC : le même programme, à taper dans l’Amstrad</summary><pre></pre></details>' : '') +
      '<details class="z80-listing"><summary>Listing : adresses et codes machine</summary><pre></pre></details>' +
      '<details class="z80-mem"' + (r.hasAttribute('data-open-mem') ? ' open' : '') + '><summary>Mémoire</summary><div class="z80-memctl"><label for="z80-addr-' + n + '">Adresse de départ</label> <input id="z80-addr-' + n + '" type="text" value="' + esc(r.getAttribute('data-mem') || '&4000') + '" size="8" spellcheck="false" autocomplete="off"></div><pre class="z80-memdump"></pre></details>';
    var q = function (s) { return r.querySelector(s); };
    this.ta = q('.z80-code'); this.statusEl = q('.z80-status'); this.errEl = q('.z80-errors'); this.regsEl = q('.z80-regs tbody');
    this.flagsEl = q('.z80-flags'); this.nextEl = q('.z80-next'); this.outEl = q('.z80-out'); this.resEl = q('.z80-results');
    this.listEl = q('.z80-listing pre'); this.screenEl = q('.z80-screen'); this.screenInfo = q('.z80-screeninfo'); this.animEl = q('.z80-anim'); this.keysEl = q('.z80-keys'); this.joyEl = q('.z80-joy'); this.basicEl = q('.z80-basic pre'); this.memEl = q('.z80-memdump'); this.addrEl = q('.z80-mem input');
    this.btn = { run: q('.z80-run'), step: q('.z80-step'), stop: q('.z80-stop'), reset: q('.z80-reset'), check: q('.z80-check'), restore: q('.z80-restore') };
    var self = this;
    this.btn.run.addEventListener('click', function () { self.run(); });
    this.btn.step.addEventListener('click', function () { self.step(); });
    this.btn.stop.addEventListener('click', function () { if (self.worker) self.worker.postMessage({ type: 'stop' }); });
    this.btn.reset.addEventListener('click', function () { self.reset(); });
    if (this.btn.check) this.btn.check.addEventListener('click', function () { self.check(); });
    this.btn.restore.addEventListener('click', function () { if (self.ta.value === self.starter || confirm('Remplacer votre code par le code de départ ?')) { self.setCode(self.starter); self.save(); self.say('Code de départ rétabli.'); } });
    this.ta.addEventListener('input', function () { self.save(); });
    this.ta.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); self.run(); } });
    this.addrEl.addEventListener('change', function () { self.paintMem(); });
    this.paintRegs(null); this.paintFlags(null);
  };
  P.setCode = function (c) { this.ta.value = c; };
  P.save = function () { store(this.storeKey, this.ta.value === this.starter ? null : this.ta.value); };
  P.say = function (t, err) { this.statusEl.textContent = t || ''; this.statusEl.classList.toggle('is-error', !!err); };

  // ---------- Worker ----------
  P.ensureWorker = function () {
    var self = this;
    if (this.worker) return this.worker;
    try { this.worker = new Worker(window.SWZ80_WORKER_URL || (BASE + 'z80-worker.js')); }
    catch (e) { this.say('Le simulateur ne peut pas démarrer ici (' + (e.message || e) + '). Ouvrez le site depuis un serveur web, pas depuis un fichier local.', true); throw e; }
    this.worker.onmessage = function (ev) {
      var m = ev.data, cb = self.pending[m.id];
      if (m.mem) m.memArr = new Uint8Array(m.mem);
      if (m.progress) { if (self.running) { self.state = m; self.paint(m); } return; }
      if (cb) { delete self.pending[m.id]; cb(m); }
    };
    this.worker.onerror = function (e) { self.running = false; self.busy(false); self.say('Erreur du simulateur : ' + (e.message || 'inconnue'), true); };
    return this.worker;
  };
  P.request = function (msg) {
    var self = this, w = this.ensureWorker();
    return new Promise(function (resolve) { msg.id = ++self.msgId; self.pending[msg.id] = resolve; w.postMessage(msg); });
  };
  P.busy = function (b) {
    this.running = b;
    this.btn.stop.hidden = !b;
    ['run', 'step', 'reset', 'check', 'restore'].forEach(function (k) { if (this.btn[k]) this.btn[k].disabled = b; }, this);
  };

  // ---------- Assemblage ----------
  P.assemble = function () {
    var res = Z.assemble(this.ta.value);
    this.asm = res; this.errEl.innerHTML = '';
    if (!res.ok) {
      var self = this;
      res.errors.forEach(function (e) {
        var li = document.createElement('li');
        var a = document.createElement('button'); a.type = 'button'; a.className = 'z80-errline'; a.textContent = 'Ligne ' + e.line;
        a.addEventListener('click', function () { self.gotoLine(e.line); });
        li.appendChild(a); li.appendChild(document.createTextNode(' : ' + e.message));
        self.errEl.appendChild(li);
      });
      this.say(res.errors.length + (res.errors.length > 1 ? ' erreurs' : ' erreur') + ' d’assemblage : corrigez puis relancez.', true);
      this.listEl.textContent = '';
      return null;
    }
    if (!res.size) { this.say('Votre programme est vide : écrivez au moins une instruction.', true); return null; }
    this.paintListing(res); this.paintBasic(res);
    return res;
  };
  P.gotoLine = function (n) {
    var lines = this.ta.value.split('\n'), start = 0, i;
    for (i = 0; i < n - 1 && i < lines.length; i++) start += lines[i].length + 1;
    this.ta.focus(); this.ta.setSelectionRange(start, start + (lines[n - 1] || '').length);
  };
  P.paintListing = function (res) {
    var out = [];
    res.listing.forEach(function (l) {
      if (!l.bytes.length && /^\s*(;.*)?$/.test(l.text)) { out.push(' '.repeat(23) + l.text); return; }
      var b = l.bytes.slice(0, 6).map(function (x) { return x.toString(16).toUpperCase().padStart(2, '0'); }).join(' ') + (l.bytes.length > 6 ? ' …' : '');
      out.push((l.bytes.length ? h4(l.addr).slice(1) : '    ') + '  ' + b.padEnd(17) + l.text);
    });
    this.listEl.textContent = out.join('\n');
  };
  P.paintBasic = function (res) {
    if (!this.basicEl) return;
    var segs = res.segments || [], ln = 10, L = [], D = [], lo = Math.min.apply(null, segs.map(function (g) { return g.org; }));
    if (lo > 0) L.push(ln + ' MEMORY ' + Z.hex(lo - 1, 4)), ln += 10;
    segs.forEach(function (g) { L.push(ln + ' FOR I=0 TO ' + (g.bytes.length - 1) + ':READ A$:POKE ' + Z.hex(g.org, 4) + '+I,VAL("&"+A$):NEXT'); ln += 10; });
    L.push(ln + ' CALL ' + Z.hex(res.entry, 4)); ln += 10;
    segs.forEach(function (g) { for (var i = 0; i < g.bytes.length; i += 12) { D.push(ln + ' DATA ' + g.bytes.slice(i, i + 12).map(function (b) { return b.toString(16).toUpperCase().padStart(2, '0'); }).join(',')); ln += 10; } });
    this.basicEl.textContent = L.concat(D).join('\n');
  };
  P.program = function (res, init) {
    if (this.keysEl) { init = init || {}; if (init.keys === undefined) init.keys = this.keysEl.value.replace(/\\r/g, '\r').replace(/\\n/g, '\n'); }
    if (this.joyEl) { init = init || {}; if (init.joy === undefined) init.joy = this.joyEl.value; }
    return { type: 'load', segments: res.segments, entry: res.entry, init: init || null };
  };

  // ---------- Exécution ----------
  P.load = function (res, init) {
    var self = this;
    return this.request(this.program(res, init)).then(function (m) { self.loadedCode = self.ta.value; self.prev = null; self.state = m; self.finalReported = false; return m; });
  };
  P.run = function () {
    var self = this; this.say(''); var res = this.assemble(); if (!res) return;
    try { this.ensureWorker(); } catch (e) { return; }
    this.busy(true); this.say('Exécution…');
    this.load(res).then(function (m) { self.paint(m); return self.request({ type: 'run' }); }).then(function (m) {
      self.busy(false); self.state = m; self.paint(m); self.report(m);
    });
  };
  P.step = function () {
    var self = this;
    var go = function () { return self.request({ type: 'step', n: 1 }).then(function (m) { self.busy(false); self.state = m; self.paint(m); if (m.finished) self.report(m); else self.say('Instruction exécutée.'); }); };
    if (this.state && this.state.loaded && this.loadedCode === this.ta.value && !this.state.finished) { this.busy(true); go(); return; }
    var res = this.assemble(); if (!res) return;
    try { this.ensureWorker(); } catch (e) { return; }
    this.busy(true); this.load(res).then(function (m) { self.paint(m); self.say('Programme chargé à ' + h4(res.entry) + '. Cliquez sur « Pas à pas » pour exécuter la première instruction.'); self.busy(false); });
  };
  P.reset = function () {
    var self = this;
    if (!this.asm || !this.asm.ok) { this.errEl.innerHTML = ''; this.say('Rien à réinitialiser.'); return; }
    this.busy(true); this.load(this.asm).then(function (m) { self.busy(false); self.paint(m); self.say('Machine réinitialisée : le programme est rechargé.'); });
  };
  P.report = function (m) {
    var f = m.finished || {}, steps = m.steps.toLocaleString('fr-FR');
    var cyc = m.t.toLocaleString('fr-FR'), us = (m.t / 4).toFixed(m.t < 40 ? 2 : 0);
    if (f.reason === 'halt') this.say('Terminé (HALT) en ' + steps + ' instruction' + (m.steps > 1 ? 's' : '') + ' — ' + cyc + ' cycles, soit de l’ordre de ' + us + ' µs sur une CPC (estimation : la vraie machine est un peu plus lente).');
    else if (f.reason === 'return') this.say('Terminé (retour au BASIC) en ' + steps + ' instruction' + (m.steps > 1 ? 's' : '') + ' — ' + cyc + ' cycles, soit de l’ordre de ' + us + ' µs sur une CPC (estimation : la vraie machine est un peu plus lente).');
    else this.say(f.message || 'Exécution interrompue.', true);
  };

  // ---------- Affichage ----------
  var REGROWS = [['A', 'F'], ['B', 'C'], ['D', 'E'], ['H', 'L']];
  P.paintRegs = function (s) {
    var prev = this.prev, html = '';
    function cell(name, val, pv, bits) {
      var txt = val === null ? '—' : (bits === 16 ? h4(val) : h2(val)) + ' <small>(' + val + ')</small>';
      var ch = (val !== null && pv && pv[name] !== val) ? ' class="changed"' : '';
      return '<th scope="row">' + name + '</th><td' + ch + '>' + txt + '</td>';
    }
    var R = s ? s.regs : null;
    REGROWS.forEach(function (row) { html += '<tr>' + cell(row[0], R ? R[row[0]] : null, prev, 8) + cell(row[1], R ? R[row[1]] : null, prev, 8) + '</tr>'; });
    var pair = function (hi, lo) { return R ? (R[hi] << 8) | R[lo] : null; };
    var pprev = prev ? { BC: (prev.B << 8) | prev.C, DE: (prev.D << 8) | prev.E, HL: (prev.H << 8) | prev.L, IX: prev.IX, IY: prev.IY, SP: prev.SP, PC: prev.PC } : null;
    html += '<tr>' + cell('BC', pair('B', 'C'), pprev, 16) + cell('DE', pair('D', 'E'), pprev, 16) + '</tr>';
    html += '<tr>' + cell('HL', pair('H', 'L'), pprev, 16) + cell('SP', R ? R.SP : null, pprev, 16) + '</tr>';
    html += '<tr>' + cell('IX', R ? R.IX : null, pprev, 16) + cell('IY', R ? R.IY : null, pprev, 16) + '</tr>';
    html += '<tr>' + cell('PC', R ? R.PC : null, pprev, 16) + '<th scope="row"></th><td></td></tr>';
    this.regsEl.innerHTML = html;
  };
  P.paintFlags = function (s) {
    var names = [['S', 'Signe'], ['Z', 'Zéro'], ['H', 'Demi-retenue'], ['PV', 'Parité / débordement'], ['N', 'Soustraction'], ['C', 'Retenue']], html = '', fl = s ? s.flags : null, pf = this.prevFlags;
    names.forEach(function (n) {
      var v = fl ? fl[n[0]] : null, ch = (fl && pf && pf[n[0]] !== v) ? ' changed' : '';
      html += '<span class="z80-flag' + (v ? ' on' : '') + ch + '" title="' + n[1] + '"><b>' + n[0] + '</b><i>' + (v === null ? '—' : v) + '</i></span>';
    });
    this.flagsEl.innerHTML = html;
  };
  P.paintNext = function (s) {
    if (!s || !s.loaded || !s.memArr) { this.nextEl.textContent = ''; return; }
    if (s.finished) { this.nextEl.textContent = 'Programme terminé.'; return; }
    var fw = FIRMWARE[s.regs.PC & 0xffff];
    if (fw) { this.nextEl.innerHTML = 'Prochaine instruction : <code>' + h4(s.regs.PC) + '</code> <code class="z80-ins">routine du firmware</code> ' + esc(fw) + ' (exécutée en un seul pas, puis retour à l’appelant).'; return; }
    var d = Z.disasm(s.memArr, s.regs.PC);
    this.nextEl.innerHTML = 'Prochaine instruction : <code>' + h4(s.regs.PC) + '</code> <code class="z80-ins">' + esc(d.text) + '</code>';
  };
  P.paintScreen = function (s) {
    if (!this.screenEl || !s || !s.memArr || !s.screen) return;
    var mode = s.screen.mode, w = mode === 0 ? 160 : mode === 1 ? 320 : 640, cv = this.screenEl;
    if (cv.width !== w) cv.width = w;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(w, 200), d = img.data, pal = [], i, x, y, c;
    for (i = 0; i < 16; i++) pal.push(inkCss(s.screen.inks[i]));
    for (y = 0; y < 200; y++) for (x = 0; x < w; x++) { c = pal[penAt(s.memArr, mode, x, y)]; i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    var b = inkCss(s.screen.border); cv.parentNode.style.background = 'rgb(' + b.join(',') + ')';
    this.screenInfo.textContent = 'Mode ' + mode + ' (' + w + ' × 200, ' + (mode === 0 ? 16 : mode === 1 ? 4 : 2) + ' couleurs) · encres des stylos 0 à ' + ((mode === 0 ? 16 : mode === 1 ? 4 : 2) - 1) + ' : ' + s.screen.inks.slice(0, mode === 0 ? 16 : mode === 1 ? 4 : 2).join(', ') + ' · bordure : ' + s.screen.border;
  };
  // ---------- Lecture de l'animation (une image par MC WAIT FLYBACK) ----------
  var FRAME_CYCLES = 80000;   // 20 ms (50 images par seconde) à environ 4 MHz
  P.paintAnim = function (s) {
    if (!this.animEl) return;
    var self = this;
    if (!s.frames || !s.frames.length) { this.stopAnim(); this.animEl.hidden = true; this.curFrames = null; return; }
    if (s.frames === this.curFrames) return;
    this.stopAnim(); this.curFrames = s.frames; this.finalState = s;
    var range = this.animEl.querySelector('.z80-anim-range'), play = this.animEl.querySelector('.z80-anim-play');
    this.animEl.hidden = false; range.max = String(s.frames.length - 1); range.value = '0';
    if (!this.animBound) {
      this.animBound = true;
      play.addEventListener('click', function () { if (self.animTimer) self.stopAnim(); else self.playAnim(0); });
      range.addEventListener('input', function () { self.stopAnim(); self.showFrame(Number(range.value)); });
    }
    this.playAnim(0);
  };
  P.showFrame = function (i) {
    var f = this.curFrames && this.curFrames[i]; if (!f) return;
    if (!this.frameMem) this.frameMem = new Uint8Array(65536);
    this.frameMem.set(new Uint8Array(f.buf), 0xc000);
    this.paintScreen({ memArr: this.frameMem, screen: { mode: f.mode, inks: f.inks, border: f.border } });
    var cnt = this.curFrames.length, total = this.finalState ? this.finalState.frameCount : cnt;
    var over = f.dt > FRAME_CYCLES;
    this.animEl.querySelector('.z80-anim-range').value = String(i);
    this.animEl.querySelector('.z80-anim-info').textContent = 'Image ' + (i + 1) + ' / ' + total + (total > cnt ? ' (lecture limitée aux ' + cnt + ' premières)' : '') + ' · calcul de cette image : ' + f.dt.toLocaleString('fr-FR') + ' cycles sur ' + FRAME_CYCLES.toLocaleString('fr-FR') + (over ? ' (trop long : une image serait manquée)' : '');
  };
  P.playAnim = function (from) {
    var self = this, i = from, play = this.animEl.querySelector('.z80-anim-play');
    this.stopAnim(); play.textContent = '❚❚ Pause';
    this.showFrame(i);
    this.animTimer = setInterval(function () {
      i++;
      if (i >= self.curFrames.length) { self.stopAnim(); self.paintScreen(self.finalState); return; }
      self.showFrame(i);
    }, 20);
  };
  P.stopAnim = function () {
    if (this.animTimer) { clearInterval(this.animTimer); this.animTimer = null; }
    if (this.animEl) { var p = this.animEl.querySelector('.z80-anim-play'); if (p) p.textContent = '▶ Rejouer'; }
  };
  P.paintMem = function () {
    var s = this.state; if (!s || !s.memArr) { this.memEl.textContent = ''; return; }
    var a;
    try { a = Z.evalConst(this.addrEl.value, this.asm ? this.asm.symbols : {}) & 0xffff; } catch (e) { this.memEl.textContent = 'Adresse incorrecte : ' + e.message; return; }
    a &= 0xfff0; var rows = [];
    for (var r = 0; r < 8; r++) {
      var ad = (a + r * 16) & 0xffff, cells = [], txt = '';
      for (var i = 0; i < 16; i++) { var b = s.memArr[(ad + i) & 0xffff]; cells.push(b.toString(16).toUpperCase().padStart(2, '0')); txt += b >= 32 && b < 127 ? String.fromCharCode(b) : '.'; }
      rows.push(h4(ad).slice(1) + '  ' + cells.slice(0, 8).join(' ') + '  ' + cells.slice(8).join(' ') + '  ' + txt);
    }
    this.memEl.textContent = rows.join('\n');
  };
  P.paint = function (s) {
    this.paintRegs(s); this.paintFlags(s); this.paintNext(s);
    this.outEl.textContent = s.out || '';
    this.paintScreen(s);
    this.paintAnim(s);
    this.paintMem();
    this.prev = Object.assign({}, s.regs); this.prevFlags = Object.assign({}, s.flags);
  };

  // ---------- Exercices ----------
  var REG16 = { BC: ['B', 'C'], DE: ['D', 'E'], HL: ['H', 'L'] };
  function regValue(s, name) {
    name = name.toUpperCase();
    if (name in s.regs) return s.regs[name];
    if (REG16[name]) return (s.regs[REG16[name][0]] << 8) | s.regs[REG16[name][1]];
    return undefined;
  }
  P.evalCheck = function (c, s, syms, source) {
    var v, e, want, got, ok, mem = s.memArr;
    try {
      if (c.reg !== undefined) {
        got = regValue(s, c.reg); want = Z.evalConst(String(c.eq), syms);
        ok = got === (want & (REG16[c.reg.toUpperCase()] || /^(SP|IX|IY)$/.test(c.reg.toUpperCase()) ? 0xffff : 0xff));
        return { ok: ok, detail: ok ? '' : c.reg + ' vaut ' + (c.reg.length > 1 ? h4(got) : h2(got)) + ' (' + got + '), on attendait ' + want + '.' };
      }
      if (c.pixel !== undefined) {
        var mo = s.screen ? s.screen.mode : 1; got = penAt(mem, mo, c.pixel[0], c.pixel[1]); want = Z.evalConst(String(c.pen), syms); ok = got === want;
        return { ok: ok, detail: ok ? '' : 'Le pixel (' + c.pixel[0] + ', ' + c.pixel[1] + ') est au stylo ' + got + ' (mode ' + mo + '), on attendait ' + want + '.' };
      }
      if (c.mode !== undefined) { got = s.screen ? s.screen.mode : 1; want = Number(c.mode); ok = got === want; return { ok: ok, detail: ok ? '' : 'L’écran est en mode ' + got + ', on attendait le mode ' + want + '.' }; }
      if (c.ink !== undefined) { got = s.screen.inks[c.ink]; want = Z.evalConst(String(c.eq), syms); ok = got === want; return { ok: ok, detail: ok ? '' : 'Le stylo ' + c.ink + ' a l’encre ' + got + ', on attendait ' + want + '.' }; }
      if (c.border !== undefined) { got = s.screen.border; want = Z.evalConst(String(c.border), syms); ok = got === want; return { ok: ok, detail: ok ? '' : 'La bordure a l’encre ' + got + ', on attendait ' + want + '.' }; }
      if (c.flag !== undefined) { got = s.flags[c.flag.toUpperCase()]; ok = got === Number(c.eq); return { ok: ok, detail: ok ? '' : 'Le drapeau ' + c.flag + ' vaut ' + got + ', on attendait ' + c.eq + '.' }; }
      if (c.frames !== undefined) {
        got = s.frameCount || 0; var okf = true, parts = [];
        if (c.eq !== undefined) { okf = okf && got === Number(c.eq); parts.push('exactement ' + c.eq); }
        if (c.min !== undefined) { okf = okf && got >= Number(c.min); parts.push('au moins ' + c.min); }
        if (c.max !== undefined) { okf = okf && got <= Number(c.max); parts.push('au plus ' + c.max); }
        return { ok: okf, detail: okf ? '' : 'Le programme a attendu ' + got + ' fois le retour de balayage (CALL &BD19) ; il en faut ' + parts.join(' et ') + '.' };
      }
      if (c.mem !== undefined) {
        var addr = Z.evalConst(String(c.mem), syms) & 0xffff;
        if (c.bytes) { var wantB = c.bytes.map(function (x) { return Z.evalConst(String(x), syms) & 255; }), gotB = []; for (var i = 0; i < wantB.length; i++) gotB.push(mem[(addr + i) & 0xffff]);
          ok = wantB.every(function (x, k) { return x === gotB[k]; });
          return { ok: ok, detail: ok ? '' : 'À ' + h4(addr) + ' : ' + gotB.map(h2).join(' ') + ' ; attendu : ' + wantB.map(h2).join(' ') + '.' }; }
        if (c.word !== undefined) { want = Z.evalConst(String(c.word), syms) & 0xffff; got = mem[addr] | (mem[(addr + 1) & 0xffff] << 8); ok = got === want; return { ok: ok, detail: ok ? '' : 'Le mot à ' + h4(addr) + ' vaut ' + h4(got) + ' (' + got + '), on attendait ' + want + '.' }; }
        if (c.text !== undefined) { got = ''; for (var j = 0; j < c.text.length; j++) got += String.fromCharCode(mem[(addr + j) & 0xffff]); ok = got === c.text; return { ok: ok, detail: ok ? '' : 'À ' + h4(addr) + ' on lit « ' + got.replace(/[^\x20-\x7e]/g, '·') + ' », on attendait « ' + c.text + ' ».' }; }
        want = Z.evalConst(String(c.eq), syms) & 255; got = mem[addr]; ok = got === want;
        return { ok: ok, detail: ok ? '' : 'À ' + h4(addr) + ' on lit ' + h2(got) + ' (' + got + '), on attendait ' + want + '.' };
      }
      if (c.out !== undefined) { got = (s.out || '').replace(/\n+$/, ''); ok = got === c.out; return { ok: ok, detail: ok ? '' : 'Texte affiché : « ' + got + ' », on attendait « ' + c.out + ' ».' }; }
      if (c.source !== undefined) { ok = new RegExp(c.source, 'i').test(source.replace(/;.*$/gm, '')); return { ok: ok, detail: ok ? '' : (c.hint || 'Cette instruction doit apparaître dans votre code.') }; }
      if (c.maxBytes !== undefined) { ok = this.asm.size <= c.maxBytes; return { ok: ok, detail: ok ? '' : 'Votre programme fait ' + this.asm.size + ' octets, le maximum est ' + c.maxBytes + '.' }; }
      if (c.maxSteps !== undefined) { ok = s.steps <= c.maxSteps; return { ok: ok, detail: ok ? '' : s.steps + ' instructions exécutées, le maximum est ' + c.maxSteps + '.' }; }
    } catch (err) { return { ok: false, detail: 'Vérification impossible : ' + err.message }; }
    return { ok: false, detail: 'Test inconnu.' };
  };
  P.check = function () {
    var self = this, ex = this.exercise; if (!ex) return;
    this.say(''); var res = this.assemble(); if (!res) { this.resEl.innerHTML = ''; return; }
    try { this.ensureWorker(); } catch (e) { return; }
    var cases = ex.cases || [{ checks: ex.checks || [] }], source = this.ta.value, results = [], lastState = null;
    this.busy(true); this.say('Vérification en cours…');
    var chain = Promise.resolve();
    cases.forEach(function (cs, idx) {
      chain = chain.then(function () {
        var init = { regs: {}, mem: [] };
        Object.keys(cs.init || {}).forEach(function (k) { if (k === 'keys') init.keys = String(cs.init.keys); else if (k === 'joy') init.joy = String(cs.init.joy); else if (k === 'mem') (cs.init.mem || []).forEach(function (m) { init.mem.push({ addr: Z.evalConst(String(m.addr), res.symbols) & 0xffff, bytes: m.bytes.map(function (x) { return Z.evalConst(String(x), res.symbols) & 255; }) }); }); else init.regs[k.toUpperCase()] = Z.evalConst(String(cs.init[k]), res.symbols) & 0xffff; });
        return self.request(self.program(res, init)).then(function () { return self.request({ type: 'run' }); }).then(function (m) {
          lastState = m;
          var items = [];
          if (!(m.finished && (m.finished.reason === 'halt' || m.finished.reason === 'return'))) items.push({ label: 'Le programme se termine correctement (HALT ou RET)', ok: false, detail: (m.finished && m.finished.message) || 'Le programme ne s’est pas terminé.' });
          else (cs.checks || []).forEach(function (c) { var r = self.evalCheck(c, m, res.symbols, source); r.label = c.label || 'Test'; items.push(r); });
          results.push({ name: cs.name || (cases.length > 1 ? 'Essai ' + (idx + 1) : ''), items: items });
        });
      });
    });
    chain.then(function () {
      self.busy(false); self.state = lastState; self.loadedCode = null; self.paint(lastState);
      var all = results.every(function (r) { return r.items.every(function (i) { return i.ok; }); });
      var html = '';
      results.forEach(function (r) {
        if (r.name) html += '<p class="z80-case">' + esc(r.name) + '</p>';
        html += '<ul>' + r.items.map(function (i) { return '<li class="' + (i.ok ? 'ok' : 'ko') + '"><span aria-hidden="true">' + (i.ok ? '✔' : '✘') + '</span> <span class="sr-only">' + (i.ok ? 'Réussi : ' : 'Échoué : ') + '</span>' + esc(i.label) + (i.ok ? '' : '<br><small>' + esc(i.detail) + '</small>') + '</li>'; }).join('') + '</ul>';
      });
      if (!all && ex.hints && ex.hints.length) { self.hintN = Math.min((self.hintN || 0) + 1, ex.hints.length); html += '<p class="z80-hint"><strong>Indice ' + self.hintN + ' / ' + ex.hints.length + ' :</strong> ' + ex.hints.slice(0, self.hintN).slice(-1)[0] + '</p>'; }
      self.resEl.innerHTML = html;
      if (all) { self.say('Exercice réussi : bravo !'); self.markDone(false); } else self.say('Pas encore : lisez les tests en échec ci-dessous.', true);
    });
  };
  P.isDone = function () { var d = store(this.doneKey) || {}; return !!d[this.id]; };
  P.markDone = function (silent) {
    this.root.classList.add('is-done');
    var tag = this.root.querySelector('.z80-tag'); if (tag) tag.textContent = 'exercice réussi ✔';
    if (silent) return;
    var d = store(this.doneKey) || {}; d[this.id] = Date.now(); store(this.doneKey, d);
    var exId = 'chapitres/' + (CHAPTER || 'page') + '#' + this.id;
    try { window.dispatchEvent(new CustomEvent('sw:exercise-passed', { detail: { exerciseId: exId, code: this.ta.value } })); } catch (e) {}
    window.dispatchEvent(new CustomEvent('sw:z80-exercise-done', { detail: { id: this.id } }));
  };

  window.SWZ80Playground = { init: function (scope) { Array.prototype.forEach.call((scope || document).querySelectorAll('.z80pg:not(.z80-ready)'), function (el) { el.__z80 = new Playground(el); }); }, Playground: Playground };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { window.SWZ80Playground.init(); }); else window.SWZ80Playground.init();
})();
