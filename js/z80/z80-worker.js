/* SpriteWorks — machine Z80 « Amstrad CPC simplifiée », exécutée dans un Web Worker.
   Le programme de l'élève ne touche jamais à la page : il tourne ici, avec une limite d'instructions.
   Routines du firmware CPC simulées (CALL &BB5A, etc.) : voir HOOKS ci-dessous. */
importScripts('z80-core.js');
(function () {
  'use strict';
  var Z80 = SWZ80.Z80;
  var RETURN_ADDR = 0xff00;          // adresse de retour « vers le BASIC » placée au sommet de la pile
  var STACK_TOP = 0xbffe;
  var MAX_STEPS = 2000000, CHUNK = 100000;
  var mem = new Uint8Array(65536), cpu = new Z80(mem);
  var out = '', lo = 0, hi = 0, segs = [], finished = null, running = false, stopRequested = false, steps = 0, loaded = false;

  function put(ch) {
    if (ch === 12) { out = ''; return; }
    if (ch === 10) { out += '\n'; return; }
    if (ch === 13) { return; }
    if (ch < 32 && ch !== 9) { return; }
    out += String.fromCharCode(ch);
    if (out.length > 20000) out = out.slice(-20000);
  }
  // ---- Écran, palette et clavier simulés ----
  // Palette par défaut du firmware (numéros d'encre 0 à 26) pour les 16 stylos.
  var DEFAULT_INKS = [1, 24, 20, 6, 26, 0, 2, 8, 10, 12, 14, 16, 18, 22, 24, 16];
  var screen = { mode: 1, inks: DEFAULT_INKS.slice(), border: 1 };
  var keys = [];
  var joy = [];   // état de la manette 0, image par image (script « manette simulée »)
  var frames = [], flybacks = 0, lastFlyT = 0, MAX_FRAMES = 250;   // images enregistrées à chaque MC WAIT FLYBACK
  function clearVideo() { mem.fill(0, 0xc000, 0x10000); }
  function setCarry(c, on) { c.f = on ? (c.f | 1) : (c.f & 0xfe); }
  // Routines firmware simulées (adresses du saut de vecteurs de la CPC)
  var HOOKS = {
    0xbb06: function (c) {                                        // KM WAIT CHAR : attend une touche (file de touches simulées)
      if (!keys.length) throw new Error('Le programme attend une touche (KM WAIT CHAR) mais la file de touches simulées est vide. Ajoutez des touches dans le champ « Touches simulées ».');
      c.r[7] = keys.shift(); setCarry(c, true);
    },
    0xbb09: function (c) {                                        // KM READ CHAR : lit une touche sans attendre (retenue = 1 si une touche est disponible)
      if (keys.length) { c.r[7] = keys.shift(); setCarry(c, true); } else setCarry(c, false);
    },
    0xbb18: function (c) {                                        // KM WAIT KEY : attend une touche (file de touches simulées)
      if (!keys.length) throw new Error('Le programme attend une touche (KM WAIT KEY) mais la file de touches simulées est vide. Ajoutez des touches dans le champ « Touches simulées ».');
      c.r[7] = keys.shift(); setCarry(c, true);
    },
    0xbb5a: function (c) { put(c.r[7]); },                       // TXT OUTPUT : affiche le caractère de A
    0xbb24: function (c) {                                        // KM GET JOYSTICK : H = manette 0, L = manette 1 (toujours 0 ici), A = manette 0
      var st = joy[Math.max(flybacks - 1, 0)] || 0;
      c.r[4] = st; c.r[5] = 0; c.r[7] = st;
    },
    0xbd19: function (c) {                                        // MC WAIT FLYBACK : attend le retour de balayage ; ici, enregistre une image de l'écran
      flybacks++;
      if (frames.length < MAX_FRAMES) frames.push({ buf: mem.slice(0xc000, 0x10000).buffer, mode: screen.mode, inks: screen.inks.slice(), border: screen.border, dt: cpu.t - lastFlyT });
      lastFlyT = cpu.t;
    },
    0xbc0e: function (c) { screen.mode = c.r[7] & 3; if (screen.mode > 2) screen.mode = 2; clearVideo(); },   // SCR SET MODE : A = 0, 1 ou 2 ; efface l'écran
    0xbc14: function () { out = ''; clearVideo(); },              // SCR CLEAR : efface le texte et l'écran
    0xbc32: function (c) { screen.inks[c.r[7] & 15] = c.r[0] % 27; },   // SCR SET INK : A = stylo, B = encre
    0xbc38: function (c) { screen.border = c.r[0] % 27; }         // SCR SET BORDER : B = encre de la bordure
  };

  function resetMachine(msg) {
    mem.fill(0); cpu.reset(); cpu.r.fill(0); cpu.r2.fill(0); cpu.f = 0; cpu.f2 = 0; cpu.ix = 0; cpu.iy = 0; cpu.hooks = {};
    Object.keys(HOOKS).forEach(function (k) { cpu.hooks[k] = HOOKS[k]; });
    screen.mode = 1; screen.inks = DEFAULT_INKS.slice(); screen.border = 1; keys = []; joy = []; frames = []; flybacks = 0; lastFlyT = 0;
    out = ''; steps = 0; finished = null; running = false; stopRequested = false;
    segs = msg.segments || [];
    lo = 0x10000; hi = 0;
    segs.forEach(function (s) {
      for (var i = 0; i < s.bytes.length; i++) mem[(s.org + i) & 0xffff] = s.bytes[i];
      if (s.org < lo) lo = s.org; if (s.org + s.bytes.length > hi) hi = s.org + s.bytes.length;
    });
    cpu.pc = msg.entry & 0xffff; cpu.sp = STACK_TOP; cpu.wr16(STACK_TOP, RETURN_ADDR);
    var init = msg.init || {};
    (init.mem || []).forEach(function (m) { for (var i = 0; i < m.bytes.length; i++) mem[(m.addr + i) & 0xffff] = m.bytes[i]; });
    if (init.joy) {   // « Dx10 .x3 H+Gx2 1x1 » : directions H B G D, tirs 1 et 2, « . » = rien ; xN = N images
      var BITS = { H: 1, B: 2, G: 4, D: 8, '2': 16, '1': 32 };
      String(init.joy).split(/\s+/).forEach(function (t) {
        var m = /^([HBGD12.+]*)(?:x(\d+))?$/i.exec(t); if (!m) return;
        var st = 0; m[1].toUpperCase().split('').forEach(function (ch) { st |= BITS[ch] || 0; });
        for (var n = m[2] ? Math.min(parseInt(m[2], 10), 5000) : 1; n > 0 && joy.length < 5000; n--) joy.push(st);
      });
    }
    if (init.keys) for (var ki = 0; ki < init.keys.length; ki++) keys.push(init.keys.charCodeAt(ki) & 255);
    var names = { A: 7, B: 0, C: 1, D: 2, E: 3, H: 4, L: 5 };
    Object.keys(init.regs || {}).forEach(function (k) {
      var v = init.regs[k];
      if (k in names) cpu.r[names[k]] = v & 255; else if (k === 'BC') cpu.bc = v; else if (k === 'DE') cpu.de = v; else if (k === 'HL') cpu.hl = v; else if (k === 'IX') cpu.ix = v & 0xffff; else if (k === 'IY') cpu.iy = v & 0xffff; else if (k === 'SP') cpu.sp = v & 0xffff; else if (k === 'AF') cpu.af = v;
    });
    loaded = true;
  }
  var lastId = null;
  function send(s) {
    var tr = [s.mem];
    if (s.frames) s.frames.forEach(function (f) { tr.push(f.buf); });
    self.postMessage(s, tr);
  }
  function snapshot(extra) {
    var f = cpu.f;
    var s = {
      type: 'state', loaded: loaded,
      regs: { A: cpu.r[7], F: f, B: cpu.r[0], C: cpu.r[1], D: cpu.r[2], E: cpu.r[3], H: cpu.r[4], L: cpu.r[5], IX: cpu.ix, IY: cpu.iy, SP: cpu.sp, PC: cpu.pc },
      flags: { S: f >> 7 & 1, Z: f >> 6 & 1, H: f >> 4 & 1, PV: f >> 2 & 1, N: f >> 1 & 1, C: f & 1 },
      out: out, steps: steps, t: cpu.t, halted: cpu.halted, finished: finished, running: running,
      screen: { mode: screen.mode, inks: screen.inks.slice(), border: screen.border }, keysLeft: keys.length,
      mem: mem.slice(0).buffer, id: lastId, frameCount: flybacks
    };
    if (finished && frames.length) s.frames = frames.map(function (f) { return { buf: f.buf.slice(0), mode: f.mode, inks: f.inks, border: f.border, dt: f.dt }; });
    for (var k in extra) s[k] = extra[k];
    return s;
  }
  function finish(reason, message) { finished = { reason: reason, message: message || '' }; running = false; }
  function atEnd() {
    if (cpu.halted) { finish('halt'); return true; }
    if (cpu.pc === RETURN_ADDR) { finish('return'); return true; }
    return false;
  }
  function outside() {
    var pc = cpu.pc;
    if (cpu.hooks[pc]) return false;
    if (pc >= lo && pc < hi) return false;
    return true;
  }
  function stepOnce() {
    if (atEnd()) return false;
    if (outside()) { finish('outside', 'Le processeur est sorti de votre programme à l’adresse ' + ('&' + ('0000' + cpu.pc.toString(16).toUpperCase()).slice(-4)) + '. Il manque sans doute un HALT ou un RET à la fin.'); return false; }
    try { cpu.step(); steps++; }
    catch (e) { finish('error', e && e.message ? e.message : String(e)); return false; }
    return !atEnd();
  }
  function runChunk() {
    if (stopRequested) { stopRequested = false; running = false; finish('stopped', 'Exécution arrêtée.'); send(snapshot()); return; }
    var n = 0;
    while (n < CHUNK) {
      if (steps >= MAX_STEPS) { finish('limit', 'Le programme a dépassé ' + MAX_STEPS.toLocaleString('fr-FR') + ' instructions : il tourne probablement dans une boucle infinie.'); break; }
      if (!stepOnce()) break;
      n++;
    }
    if (finished) { send(snapshot()); return; }
    send(snapshot({ progress: true }));
    setTimeout(runChunk, 0);
  }

  self.onmessage = function (ev) {
    var m = ev.data; if (m.id !== undefined) lastId = m.id;
    if (m.type === 'load') { resetMachine(m); send(snapshot()); }
    else if (m.type === 'step') {
      if (!loaded || finished) { send(snapshot()); return; }
      for (var i = 0; i < (m.n || 1); i++) if (!stepOnce()) break;
      send(snapshot());
    }
    else if (m.type === 'run') {
      if (!loaded || finished) { send(snapshot()); return; }
      running = true; stopRequested = false; runChunk();
    }
    else if (m.type === 'stop') { if (running) stopRequested = true; }
  };
})();
