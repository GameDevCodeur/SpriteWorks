/* SpriteWorks — assembleur et désassembleur Z80 (prototype de la formation « Assembleur Z80 sur Amstrad CPC »).
   Syntaxe proche de WinAPE / Maxam / RASM : ORG, EQU, DEFB/DB, DEFW/DW, DEFS/DS ; nombres &4000, #4000, 0x4000,
   4000h, %1010, 'A' ; opérateurs + - * / MOD AND OR XOR SHL SHR ; étiquettes insensibles à la casse.
   IX et IY : formes documentées (LD IX,nn · (IX+d) · ADD IX,rr · PUSH/POP · JP (IX) · BIT/SET/RES/rotations sur (IX+d)).
   Non géré dans ce prototype : IXH/IXL/IYH/IYL, registres I et R, IN/OUT par (C), instructions ED rares. Messages d'erreur en français. */
(function (root) {
  'use strict';
  var R8 = { B: 0, C: 1, D: 2, E: 3, H: 4, L: 5, A: 7 };
  var RP = { BC: 0, DE: 1, HL: 2, SP: 3 };
  var QQ = { BC: 0, DE: 1, HL: 2, AF: 3 };
  var CC = { NZ: 0, Z: 1, NC: 2, C: 3, PO: 4, PE: 5, P: 6, M: 7 };
  var ALU = { ADD: 0, ADC: 1, SUB: 2, SBC: 3, AND: 4, XOR: 5, OR: 6, CP: 7 };
  var ROT = { RLC: 0, RRC: 1, RL: 2, RR: 3, SLA: 4, SRA: 5, SLL: 6, SLI: 6, SRL: 7 };
  var NOARG = { NOP: [0x00], HALT: [0x76], DI: [0xf3], EI: [0xfb], EXX: [0xd9], DAA: [0x27], CPL: [0x2f], SCF: [0x37], CCF: [0x3f],
    RLCA: [0x07], RRCA: [0x0f], RLA: [0x17], RRA: [0x1f], NEG: [0xed, 0x44], LDI: [0xed, 0xa0], LDD: [0xed, 0xa8], LDIR: [0xed, 0xb0], LDDR: [0xed, 0xb8] };
  var MNEMONICS = {};
  ['LD', 'PUSH', 'POP', 'EX', 'JP', 'JR', 'DJNZ', 'CALL', 'RET', 'RST', 'INC', 'DEC', 'IN', 'OUT', 'BIT', 'SET', 'RES', 'IM', 'RETI', 'RETN']
    .concat(Object.keys(ALU), Object.keys(ROT), Object.keys(NOARG)).forEach(function (m) { MNEMONICS[m] = 1; });
  var DIRECTIVES = { ORG: 1, EQU: 1, DEFB: 1, DB: 1, DEFM: 1, DM: 1, DEFW: 1, DW: 1, DEFS: 1, DS: 1, END: 1, BYTE: 1, WORD: 1 };

  function AsmError(msg) { this.message = msg; }
  function hex(v, n) { var s = v.toString(16).toUpperCase(); while (s.length < n) s = '0' + s; return '&' + s; }

  // ---------- Expressions ----------
  function Expr(src, ctx) { this.s = src; this.i = 0; this.ctx = ctx; }
  Expr.prototype.ws = function () { while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++; };
  Expr.prototype.word = function (w) {
    this.ws(); var m = this.s.substr(this.i, w.length).toUpperCase();
    if (m === w && !/[\w.]/.test(this.s[this.i + w.length] || '')) { this.i += w.length; return true; }
    return false;
  };
  Expr.prototype.parse = function () {
    var v = this.or(); this.ws();
    if (this.i < this.s.length) throw new AsmError('Expression incorrecte près de « ' + this.s.slice(this.i, this.i + 8) + ' ».');
    return v;
  };
  Expr.prototype.or = function () { var v = this.xor(); for (;;) { this.ws(); if (this.s[this.i] === '|') { this.i++; v = v | this.xor(); } else if (this.word('OR')) v = v | this.xor(); else return v; } };
  Expr.prototype.xor = function () { var v = this.and(); for (;;) { this.ws(); if (this.s[this.i] === '^') { this.i++; v = v ^ this.and(); } else if (this.word('XOR')) v = v ^ this.and(); else return v; } };
  Expr.prototype.and = function () { var v = this.shift(); for (;;) { this.ws(); if (this.s[this.i] === '&') { this.i++; v = v & this.shift(); } else if (this.word('AND')) v = v & this.shift(); else return v; } };
  Expr.prototype.shift = function () {
    var v = this.add();
    for (;;) { this.ws();
      if (this.s.substr(this.i, 2) === '<<') { this.i += 2; v = v << this.add(); } else if (this.s.substr(this.i, 2) === '>>') { this.i += 2; v = v >> this.add(); }
      else if (this.word('SHL')) v = v << this.add(); else if (this.word('SHR')) v = v >> this.add(); else return v; }
  };
  Expr.prototype.add = function () { var v = this.mul(); for (;;) { this.ws(); var c = this.s[this.i]; if (c === '+') { this.i++; v += this.mul(); } else if (c === '-') { this.i++; v -= this.mul(); } else return v; } };
  Expr.prototype.mul = function () {
    var v = this.unary();
    for (;;) { this.ws(); var c = this.s[this.i], d;
      if (c === '*') { this.i++; v *= this.unary(); }
      else if (c === '/') { this.i++; d = this.unary(); if (!d) throw new AsmError('Division par zéro.'); v = Math.trunc(v / d); }
      else if (c === '%') { this.i++; d = this.unary(); if (!d) throw new AsmError('Division par zéro.'); v = v % d; }
      else if (this.word('MOD')) { d = this.unary(); if (!d) throw new AsmError('Division par zéro.'); v = v % d; }
      else return v; }
  };
  Expr.prototype.unary = function () {
    this.ws(); var c = this.s[this.i];
    if (c === '-') { this.i++; return -this.unary(); }
    if (c === '+') { this.i++; return this.unary(); }
    if (c === '~') { this.i++; return ~this.unary(); }
    return this.primary();
  };
  Expr.prototype.primary = function () {
    this.ws(); var s = this.s, c = s[this.i], m, rest = s.slice(this.i);
    if (c === undefined) throw new AsmError('Il manque une valeur.');
    if (c === '(') { this.i++; var v = this.or(); this.ws(); if (s[this.i] !== ')') throw new AsmError('Parenthèse fermante manquante.'); this.i++; return v; }
    if (c === "'" || c === '"') {
      var end = s.indexOf(c, this.i + 1);
      if (end < 0 || end - this.i !== 2) throw new AsmError('Un caractère entre apostrophes attend exactement une lettre, par exemple \'A\'.');
      var code = s.charCodeAt(this.i + 1); this.i = end + 1; return code;
    }
    if ((m = /^&([0-9A-Fa-f]+)/.exec(rest)) || (m = /^#([0-9A-Fa-f]+)/.exec(rest)) || (m = /^0[xX]([0-9A-Fa-f]+)/.exec(rest))) { this.i += m[0].length; return parseInt(m[1], 16); }
    if ((m = /^%([01]+)/.exec(rest))) { this.i += m[0].length; return parseInt(m[1], 2); }
    if ((m = /^\$([0-9A-Fa-f]+)/.exec(rest))) { this.i += m[0].length; return parseInt(m[1], 16); }
    if (c === '$') { this.i++; if (this.ctx.pc === undefined) throw new AsmError('« $ » n’a pas de sens ici.'); return this.ctx.pc; }
    if ((m = /^[0-9][0-9A-Za-z]*/.exec(rest))) {
      var t = m[0]; this.i += t.length;
      if (/^[0-9]+$/.test(t)) return parseInt(t, 10);
      if (/^[0-9][0-9A-Fa-f]*[hH]$/.test(t)) return parseInt(t.slice(0, -1), 16);
      throw new AsmError('Nombre incorrect : « ' + t + ' ». Écrivez &FF, #FF, 0xFF ou 0FFh pour l’hexadécimal.');
    }
    if ((m = /^[A-Za-z_.][\w.]*/.exec(rest))) {
      var name = m[0].toUpperCase(); this.i += m[0].length;
      if (Object.prototype.hasOwnProperty.call(this.ctx.symbols, name)) return this.ctx.symbols[name];
      if (this.ctx.pass === 1) { this.ctx.forward = true; return 0; }
      throw new AsmError('Symbole inconnu : « ' + m[0] + ' ». Avez-vous défini cette étiquette ?');
    }
    throw new AsmError('Expression incorrecte près de « ' + rest.slice(0, 8) + ' ».');
  };

  // ---------- Opérandes ----------
  function splitOps(s) {
    var out = [], depth = 0, cur = '', q = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === '(') depth++; if (c === ')') depth--;
      if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += c;
    }
    if (cur.trim() !== '' || out.length) out.push(cur.trim());
    return out;
  }
  function wrapped(s) { // « (…) » dont la parenthèse ouvrante se ferme à la toute fin
    if (s[0] !== '(' || s[s.length - 1] !== ')') return false;
    var d = 0, q = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === '(') d++; else if (c === ')') { d--; if (d === 0 && i < s.length - 1) return false; }
    }
    return d === 0;
  }
  function operand(raw, ctx) {
    var s = raw.trim(), u = s.toUpperCase(), o = { raw: u };
    if (u === '') throw new AsmError('Il manque un opérande.');
    if (Object.prototype.hasOwnProperty.call(R8, u)) { o.k = 'r'; o.v = R8[u]; return o; }
    if (Object.prototype.hasOwnProperty.call(RP, u)) { o.k = 'rp'; o.v = RP[u]; return o; }
    if (u === 'AF') { o.k = 'af'; return o; }
    if (u === "AF'") { o.k = 'af2'; return o; }
    if (u === 'IXH' || u === 'IXL' || u === 'IYH' || u === 'IYL')
      throw new AsmError('Les moitiés de IX et IY (' + u + ') sont des instructions non documentées : ce simulateur ne les gère pas.');
    if (u === 'IX' || u === 'IY') { o.k = 'ix'; o.pre = u === 'IX' ? 0xdd : 0xfd; return o; }
    var mi = /^\((IX|IY)\s*(.*)\)$/.exec(u);
    if (mi && wrapped(s)) {
      var rest = s.replace(/^\(\s*I[XY]\s*/i, '').replace(/\)$/, '').trim();
      if (rest !== '' && rest[0] !== '+' && rest[0] !== '-') throw new AsmError('Après IX ou IY, écrivez +décalage ou −décalage, par exemple (' + mi[1] + '+5).');
      o.k = 'idx'; o.pre = mi[1] === 'IX' ? 0xdd : 0xfd; o.expr = rest === '' ? '0' : '0' + rest; o.bare = rest === ''; return o;
    }
    if (u === 'I' || u === 'R') throw new AsmError('Les registres I et R ne sont pas gérés par ce simulateur.');
    var inner = wrapped(s) ? s.slice(1, -1).trim().toUpperCase() : null;
    if (inner !== null) {
      if (inner === 'HL') { o.k = 'r'; o.v = 6; o.ind = true; return o; }
      if (inner === 'BC') { o.k = 'bc_ind'; return o; }
      if (inner === 'DE') { o.k = 'de_ind'; return o; }
      if (inner === 'SP') { o.k = 'sp_ind'; return o; }
      if (inner === 'C') { o.k = 'c_ind'; return o; }
      o.k = 'mem'; o.expr = s.slice(1, -1); return o;
    }
    o.k = 'imm'; o.expr = s; return o;
  }

  // ---------- Assemblage ----------
  function assemble(source, options) {
    options = options || {};
    var lines = String(source).replace(/\r\n?/g, '\n').split('\n');
    var ctx = { symbols: {}, pass: 1, pc: 0x4000, forward: false };
    var errors = [], seg = null, segments = [], listing = [], entry = null, firstOrg = null, hasOrg = false;
    function ev(expr) { return new Expr(expr, ctx).parse(); }
    function byte(v, what) { if (v < -128 || v > 255) throw new AsmError('La valeur ' + v + ' ne tient pas sur un octet (de 0 à 255, soit &00 à &FF)' + (what ? ' : ' + what : '') + '.'); return v & 255; }
    function word(v) { if (v < -32768 || v > 65535) throw new AsmError('La valeur ' + v + ' dépasse 16 bits (maximum 65535, soit &FFFF).'); return v & 0xffff; }
    function newSeg(org) { seg = { org: org, bytes: [] }; segments.push(seg); }
    function emit(arr) {
      if (ctx.pass === 2) { if (!seg) newSeg(ctx.pc); for (var i = 0; i < arr.length; i++) seg.bytes.push(arr[i] & 255); }
      lastBytes = lastBytes.concat(arr);
      ctx.pc += arr.length;
      if (ctx.pc > 0x10000) throw new AsmError('Le programme dépasse la fin de la mémoire (&FFFF).');
    }
    var lastBytes = [];
    function rel(target) {
      var d = target - (ctx.pc + 2);
      if (ctx.pass === 2 && (d < -128 || d > 127)) throw new AsmError('Saut relatif trop long (' + d + ' octets, limite −128 à +127). Utilisez JP à la place de JR.');
      return ctx.pass === 2 ? d & 255 : 0;
    }
    function need(ops, n, mn) {
      if (ops.length !== n) throw new AsmError(mn + ' attend ' + n + ' opérande' + (n > 1 ? 's' : '') + (ops.length ? ' (vous en avez écrit ' + ops.length + ')' : ' (aucun écrit)') + '.');
    }
    function val(o) { return ev(o.expr); }
    function disp(o) {
      var d = val(o);
      if (ctx.pass === 2 && (d < -128 || d > 127)) throw new AsmError('Le décalage ' + d + ' est hors limites : (IX+d) accepte d de −128 à +127.');
      return d & 255;
    }
    function ixName(o) { return o.pre === 0xdd ? 'IX' : 'IY'; }

    function encode(mn, rawOps) {
      var ops = rawOps.map(function (r) { return operand(r, ctx); }), a = ops[0], b = ops[1], y, p, n;
      if (Object.prototype.hasOwnProperty.call(NOARG, mn)) { need(ops, 0, mn); return NOARG[mn]; }
      switch (mn) {
        case 'LD':
          need(ops, 2, 'LD');
          if (a.k === 'ix' && b.k === 'imm') { n = word(val(b)); return [a.pre, 0x21, n & 255, n >> 8]; }
          if (a.k === 'ix' && b.k === 'mem') { n = word(val(b)); return [a.pre, 0x2a, n & 255, n >> 8]; }
          if (a.k === 'mem' && b.k === 'ix') { n = word(val(a)); return [b.pre, 0x22, n & 255, n >> 8]; }
          if (a.k === 'rp' && a.v === 3 && b.k === 'ix') return [b.pre, 0xf9];
          if (a.k === 'r' && !a.ind && b.k === 'idx') return [b.pre, 0x46 | a.v << 3, disp(b)];
          if (a.k === 'idx' && b.k === 'r' && !b.ind) return [a.pre, 0x70 | b.v, disp(a)];
          if (a.k === 'idx' && b.k === 'imm') { var dd = disp(a); return [a.pre, 0x36, dd, byte(val(b), 'LD (' + ixName(a) + '+d),n')]; }
          if (a.k === 'idx' && b.k === 'idx') throw new AsmError('On ne peut pas copier de (' + ixName(a) + '+d) vers (' + ixName(b) + '+d) en une seule instruction : passez par un registre.');
          if ((a.k === 'idx' && b.k === 'r') || (a.k === 'r' && b.k === 'idx')) throw new AsmError('LD ne peut pas mélanger (HL) et (IX+d) dans la même instruction.');
          if (a.k === 'r' && b.k === 'r') {
            if (a.v === 6 && b.v === 6) throw new AsmError('LD (HL),(HL) n’existe pas : ce code machine est l’instruction HALT.');
            return [0x40 | a.v << 3 | b.v];
          }
          if (a.k === 'r' && b.k === 'imm') return [0x06 | a.v << 3, byte(val(b), 'LD ' + a.raw + ',n')];
          if (a.k === 'r' && a.v === 7 && b.k === 'bc_ind') return [0x0a];
          if (a.k === 'r' && a.v === 7 && b.k === 'de_ind') return [0x1a];
          if (a.k === 'bc_ind' && b.k === 'r' && b.v === 7) return [0x02];
          if (a.k === 'de_ind' && b.k === 'r' && b.v === 7) return [0x12];
          if (a.k === 'r' && a.v === 7 && b.k === 'mem') { n = word(val(b)); return [0x3a, n & 255, n >> 8]; }
          if (a.k === 'mem' && b.k === 'r' && b.v === 7) { n = word(val(a)); return [0x32, n & 255, n >> 8]; }
          if (a.k === 'rp' && a.v === 2 && b.k === 'mem') { n = word(val(b)); return [0x2a, n & 255, n >> 8]; }
          if (a.k === 'mem' && b.k === 'rp' && b.v === 2) { n = word(val(a)); return [0x22, n & 255, n >> 8]; }
          if (a.k === 'rp' && b.k === 'imm') { n = word(val(b)); return [0x01 | a.v << 4, n & 255, n >> 8]; }
          if (a.k === 'rp' && b.k === 'mem') { n = word(val(b)); return [0xed, 0x4b | a.v << 4, n & 255, n >> 8]; }
          if (a.k === 'mem' && b.k === 'rp') { n = word(val(a)); return [0xed, 0x43 | b.v << 4, n & 255, n >> 8]; }
          if (a.k === 'rp' && a.v === 3 && b.k === 'rp' && b.v === 2) return [0xf9];
          if (a.k === 'r' && a.v !== 7 && b.k === 'mem') throw new AsmError('LD ' + a.raw + ',(adresse) n’existe pas : seul A peut être chargé directement depuis une adresse. Passez par A, ou par HL.');
          if (a.k === 'mem' && b.k === 'r') throw new AsmError('LD (adresse),' + b.raw + ' n’existe pas : seul A peut être rangé directement à une adresse. Passez par A, ou par HL.');
          if (a.k === 'rp' && b.k === 'r') throw new AsmError('On ne peut pas copier un registre 8 bits dans un registre 16 bits (' + a.raw + ',' + b.raw + '). Chargez les deux moitiés séparément.');
          if (a.k === 'r' && b.k === 'rp') throw new AsmError('On ne peut pas copier un registre 16 bits dans un registre 8 bits (' + a.raw + ',' + b.raw + '). Écrivez par exemple LD A,H puis LD A,L.');
          throw new AsmError('Cette forme de LD n’existe pas sur le Z80 : LD ' + a.raw + ',' + b.raw + '.');
        case 'ADD': case 'ADC': case 'SUB': case 'SBC': case 'AND': case 'XOR': case 'OR': case 'CP':
          y = ALU[mn];
          if (ops.length === 2 && a.k === 'ix' && mn === 'ADD') {
            if (b.k === 'rp' && b.v !== 2) return [a.pre, 0x09 | b.v << 4];
            if (b.k === 'ix' && b.pre === a.pre) return [a.pre, 0x29];
            throw new AsmError('ADD ' + ixName(a) + ', doit être suivi de BC, DE, SP ou ' + ixName(a) + ' lui-même.');
          }
          if (ops.length === 2 && a.k === 'rp' && a.v === 2 && (mn === 'ADD' || mn === 'ADC' || mn === 'SBC')) {
            if (b.k !== 'rp') throw new AsmError(mn + ' HL, doit être suivi de BC, DE, HL ou SP.');
            if (mn === 'ADD') return [0x09 | b.v << 4];
            return [0xed, (mn === 'ADC' ? 0x4a : 0x42) | b.v << 4];
          }
          if (ops.length === 2) { if (!(a.k === 'r' && a.v === 7)) throw new AsmError(mn + ' travaille toujours sur A (ou sur HL pour ADD, ADC, SBC) : écrivez ' + mn + ' A,… .'); b = ops[1]; }
          else if (ops.length === 1) b = ops[0];
          else throw new AsmError(mn + ' attend un ou deux opérandes.');
          if (b.k === 'idx') return [b.pre, 0x80 | y << 3 | 6, disp(b)];
          if (b.k === 'r') return [0x80 | y << 3 | b.v];
          if (b.k === 'imm') return [0xc6 | y << 3, byte(val(b), mn + ' A,n')];
          throw new AsmError('Opérande incorrect pour ' + mn + ' : ' + b.raw + '.');
        case 'INC': case 'DEC':
          need(ops, 1, mn);
          if (a.k === 'ix') return [a.pre, mn === 'INC' ? 0x23 : 0x2b];
          if (a.k === 'idx') return [a.pre, mn === 'INC' ? 0x34 : 0x35, disp(a)];
          if (a.k === 'r') return [(mn === 'INC' ? 0x04 : 0x05) | a.v << 3];
          if (a.k === 'rp') return [(mn === 'INC' ? 0x03 : 0x0b) | a.v << 4];
          throw new AsmError(mn + ' s’applique à un registre (A, B… HL, SP) ou à (HL).');
        case 'JP':
          if (ops.length === 1) { if (a.k === 'r' && a.ind) return [0xe9]; if (a.k === 'idx' && a.bare) return [a.pre, 0xe9]; if (a.k === 'imm') { n = word(val(a)); return [0xc3, n & 255, n >> 8]; } throw new AsmError('JP attend une adresse, (HL), (IX) ou (IY).'); }
          need(ops, 2, 'JP');
          if (!Object.prototype.hasOwnProperty.call(CC, a.raw)) throw new AsmError('Condition inconnue : « ' + a.raw + ' ». Conditions possibles : NZ, Z, NC, C, PO, PE, P, M.');
          if (b.k !== 'imm') throw new AsmError('JP cc, doit être suivi d’une adresse.');
          n = word(val(b)); return [0xc2 | CC[a.raw] << 3, n & 255, n >> 8];
        case 'CALL':
          if (ops.length === 1) { if (a.k !== 'imm') throw new AsmError('CALL attend une adresse.'); n = word(val(a)); return [0xcd, n & 255, n >> 8]; }
          need(ops, 2, 'CALL');
          if (!Object.prototype.hasOwnProperty.call(CC, a.raw)) throw new AsmError('Condition inconnue : « ' + a.raw + ' ».');
          n = word(val(b)); return [0xc4 | CC[a.raw] << 3, n & 255, n >> 8];
        case 'JR':
          if (ops.length === 1) { if (a.k !== 'imm') throw new AsmError('JR attend une étiquette ou une adresse.'); return [0x18, rel(word(val(a)))]; }
          need(ops, 2, 'JR');
          if (!Object.prototype.hasOwnProperty.call(CC, a.raw) || CC[a.raw] > 3) throw new AsmError('JR n’accepte que les conditions NZ, Z, NC et C.');
          return [0x20 | CC[a.raw] << 3, rel(word(val(b)))];
        case 'DJNZ': need(ops, 1, 'DJNZ'); return [0x10, rel(word(val(a)))];
        case 'RET':
          if (ops.length === 0) return [0xc9];
          need(ops, 1, 'RET');
          if (!Object.prototype.hasOwnProperty.call(CC, a.raw)) throw new AsmError('Condition inconnue : « ' + a.raw + ' ».');
          return [0xc0 | CC[a.raw] << 3];
        case 'RST': need(ops, 1, 'RST'); n = val(a); if (n < 0 || n > 56 || n % 8) throw new AsmError('RST accepte 0, 8, 16, 24, 32, 40, 48 ou 56.'); return [0xc7 | n];
        case 'PUSH': case 'POP':
          need(ops, 1, mn);
          if (a.k === 'ix') return [a.pre, mn === 'PUSH' ? 0xe5 : 0xe1];
          if (a.k === 'af') p = 3; else if (a.k === 'rp' && a.v < 3) p = a.v; else throw new AsmError(mn + ' s’applique à BC, DE, HL ou AF.');
          return [(mn === 'PUSH' ? 0xc5 : 0xc1) | p << 4];
        case 'EX':
          need(ops, 2, 'EX');
          if (a.k === 'rp' && a.v === 1 && b.k === 'rp' && b.v === 2) return [0xeb];
          if (a.k === 'af' && b.k === 'af2') return [0x08];
          if (a.k === 'sp_ind' && b.k === 'rp' && b.v === 2) return [0xe3];
          if (a.k === 'sp_ind' && b.k === 'ix') return [b.pre, 0xe3];
          throw new AsmError('Formes de EX possibles : EX DE,HL · EX AF,AF\' · EX (SP),HL · EX (SP),IX.');
        case 'IN':
          need(ops, 2, 'IN'); if (a.k === 'r' && a.v === 7 && b.k === 'mem') return [0xdb, byte(val(b))];
          throw new AsmError('Seule la forme IN A,(n) est gérée par ce simulateur.');
        case 'OUT':
          need(ops, 2, 'OUT'); if (a.k === 'mem' && b.k === 'r' && b.v === 7) return [0xd3, byte(val(a))];
          throw new AsmError('Seule la forme OUT (n),A est gérée par ce simulateur.');
        case 'BIT': case 'SET': case 'RES':
          need(ops, 2, mn);
          if (a.k !== 'imm') throw new AsmError(mn + ' attend un numéro de bit (0 à 7) puis un registre.');
          n = val(a); if (n < 0 || n > 7) throw new AsmError('Le numéro de bit doit être compris entre 0 et 7.');
          if (b.k === 'idx') { var db = disp(b); return [b.pre, 0xcb, db, (mn === 'BIT' ? 0x40 : mn === 'RES' ? 0x80 : 0xc0) | n << 3 | 6]; }
          if (b.k !== 'r') throw new AsmError(mn + ' travaille sur un registre 8 bits ou (HL).');
          return [0xcb, (mn === 'BIT' ? 0x40 : mn === 'RES' ? 0x80 : 0xc0) | n << 3 | b.v];
        default:
          if (Object.prototype.hasOwnProperty.call(ROT, mn)) {
            need(ops, 1, mn);
            if (a.k === 'idx') { var dr = disp(a); return [a.pre, 0xcb, dr, ROT[mn] << 3 | 6]; }
            if (a.k !== 'r') throw new AsmError(mn + ' travaille sur un registre 8 bits ou (HL).');
            return [0xcb, ROT[mn] << 3 | a.v];
          }
          if (mn === 'IM' || mn === 'RETI' || mn === 'RETN') throw new AsmError(mn + ' (interruptions) n’est pas géré par ce simulateur.');
          throw new AsmError('Instruction inconnue : « ' + mn + ' ». Vérifiez l’orthographe.');
      }
    }

    function line(text, no) {
      var code = '', q = null, i, c;
      for (i = 0; i < text.length; i++) { c = text[i]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === ';') break; code += c; }
      lastBytes = []; var startPc = ctx.pc;
      if (/^\s*$/.test(code)) return;
      var m = /^(\s*)([A-Za-z_.][\w.]*)(\s*:)?\s*(.*)$/.exec(code), label = null, rest;
      if (!m) throw new AsmError('Je ne comprends pas cette ligne.');
      var w = m[2].toUpperCase();
      if (m[3] || (m[1] === '' && !MNEMONICS[w] && !DIRECTIVES[w])) { label = w; rest = m[4]; } else rest = code.trim();
      var rm = /^([A-Za-z_.][\w.]*)\s*(.*)$/.exec(rest.trim()), mn = null, args = '';
      if (rm) { mn = rm[1].toUpperCase(); args = rm[2]; }
      else if (rest.trim() && rest.trim()[0] === '=' && label) { mn = 'EQU'; args = rest.trim().slice(1); }
      else if (rest.trim()) throw new AsmError('Je ne comprends pas cette ligne.');
      if (label !== null && mn !== 'EQU') {
        if (ctx.pass === 1 && Object.prototype.hasOwnProperty.call(ctx.symbols, label)) throw new AsmError('L’étiquette « ' + label + ' » est définie deux fois.');
        if (ctx.pass === 1) ctx.symbols[label] = ctx.pc;
      }
      if (!mn) return;
      if (mn === 'EQU') {
        if (!label) throw new AsmError('EQU doit être précédé d’un nom : NOM EQU valeur.');
        if (ctx.pass === 1 && Object.prototype.hasOwnProperty.call(ctx.symbols, label)) throw new AsmError('Le nom « ' + label + ' » est défini deux fois.');
        var saved = ctx.forward; ctx.forward = false; var ev1 = ev(args); ctx.symbols[label] = ev1; ctx.forward = saved; return;
      }
      if (mn === 'ORG') {
        var o = word(ev(args)); ctx.pc = o; hasOrg = true; if (firstOrg === null) firstOrg = o;
        if (ctx.pass === 2) newSeg(o); return;
      }
      if (mn === 'END') return;
      if (mn === 'DEFB' || mn === 'DB' || mn === 'DEFM' || mn === 'DM' || mn === 'BYTE') {
        var out = [];
        splitOps(args).forEach(function (part) {
          var t = part.trim();
          if (t.length >= 2 && (t[0] === '"' || t[0] === "'") && t[t.length - 1] === t[0] && t.length !== 3) { for (var k = 1; k < t.length - 1; k++) out.push(t.charCodeAt(k) & 255); }
          else out.push(byte(ev(t)));
        });
        if (!out.length) throw new AsmError(mn + ' attend au moins une valeur.');
        emit(out); return;
      }
      if (mn === 'DEFW' || mn === 'DW' || mn === 'WORD') {
        var ow = [];
        splitOps(args).forEach(function (t) { var v = word(ev(t)); ow.push(v & 255, v >> 8); });
        if (!ow.length) throw new AsmError(mn + ' attend au moins une valeur.');
        emit(ow); return;
      }
      if (mn === 'DEFS' || mn === 'DS') {
        var ps = splitOps(args), cnt = ev(ps[0] || ''), fill = ps.length > 1 ? byte(ev(ps[1])) : 0;
        if (cnt < 0 || cnt > 0x10000) throw new AsmError('Taille incorrecte pour ' + mn + '.');
        var z = []; for (var k2 = 0; k2 < cnt; k2++) z.push(fill); emit(z); return;
      }
      var bytes = encode(mn, args.trim() === '' ? [] : splitOps(args));
      emit(bytes);
    }

    for (var pass = 1; pass <= 2; pass++) {
      ctx.pass = pass; ctx.pc = 0x4000; seg = null; hasOrg = false; segments = [];
      if (pass === 2) listing = [];
      for (var i = 0; i < lines.length; i++) {
        var before = ctx.pc;
        try { line(lines[i], i + 1); }
        catch (e) {
          if (!(e instanceof AsmError)) throw e;
          if (!errors.some(function (x) { return x.line === i + 1; })) errors.push({ line: i + 1, message: e.message, text: lines[i] });
          lastBytes = [];
        }
        if (pass === 2) listing.push({ line: i + 1, addr: before, bytes: lastBytes.slice(), text: lines[i] });
      }
      if (errors.length) break;
    }
    var org = firstOrg !== null ? firstOrg : 0x4000;
    var size = segments.reduce(function (s, g) { return s + g.bytes.length; }, 0);
    return { ok: errors.length === 0, errors: errors, segments: segments.filter(function (s) { return s.bytes.length; }), origin: org, entry: org, symbols: ctx.symbols, listing: listing, size: size, usedDefaultOrg: !hasOrg };
  }

  // Évalue une expression constante (nombres, symboles fournis) — utilisé par le vérificateur d'exercices.
  function evalConst(expr, symbols) { return new Expr(expr, { symbols: symbols || {}, pass: 2 }).parse(); }

  // ---------- Désassembleur ----------
  var N8 = ['B', 'C', 'D', 'E', 'H', 'L', '(HL)', 'A'], NRP = ['BC', 'DE', 'HL', 'SP'], NQQ = ['BC', 'DE', 'HL', 'AF'];
  var NCC = ['NZ', 'Z', 'NC', 'C', 'PO', 'PE', 'P', 'M'], NALU = ['ADD A,', 'ADC A,', 'SUB ', 'SBC A,', 'AND ', 'XOR ', 'OR ', 'CP '];
  var NROT = ['RLC', 'RRC', 'RL', 'RR', 'SLA', 'SRA', 'SLL', 'SRL'];
  function disasm(mem, pc) {
    var a = pc & 0xffff;
    function b8(i) { return mem[(a + i) & 0xffff]; }
    function w16(i) { return b8(i) | b8(i + 1) << 8; }
    var op = b8(0), x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1, t, l;
    function res(text, len) { return { text: text, len: len }; }
    if (op === 0xdd || op === 0xfd) {
      var X = op === 0xdd ? 'IX' : 'IY', o2 = b8(1), x2 = o2 >> 6, y2 = (o2 >> 3) & 7, z2 = o2 & 7, p2 = y2 >> 1;
      var dsp = function (i) { var d = b8(i); if (d > 127) d -= 256; return '(' + X + (d < 0 ? '-' + (-d) : '+' + d) + ')'; };
      if (o2 === 0x21) return res('LD ' + X + ',' + hex(w16(2), 4), 4);
      if (o2 === 0x22) return res('LD (' + hex(w16(2), 4) + '),' + X, 4);
      if (o2 === 0x2a) return res('LD ' + X + ',(' + hex(w16(2), 4) + ')', 4);
      if (o2 === 0x23) return res('INC ' + X, 2);
      if (o2 === 0x2b) return res('DEC ' + X, 2);
      if (x2 === 0 && z2 === 1 && (y2 & 1)) return res('ADD ' + X + ',' + (p2 === 2 ? X : NRP[p2]), 2);
      if (o2 === 0x34) return res('INC ' + dsp(2), 3);
      if (o2 === 0x35) return res('DEC ' + dsp(2), 3);
      if (o2 === 0x36) return res('LD ' + dsp(2) + ',' + hex(b8(3), 2), 4);
      if (x2 === 1 && z2 === 6 && y2 !== 6) return res('LD ' + N8[y2] + ',' + dsp(2), 3);
      if (x2 === 1 && y2 === 6 && z2 !== 6) return res('LD ' + dsp(2) + ',' + N8[z2], 3);
      if (x2 === 2 && z2 === 6) return res(NALU[y2] + dsp(2), 3);
      if (o2 === 0xe1) return res('POP ' + X, 2);
      if (o2 === 0xe5) return res('PUSH ' + X, 2);
      if (o2 === 0xe3) return res('EX (SP),' + X, 2);
      if (o2 === 0xe9) return res('JP (' + X + ')', 2);
      if (o2 === 0xf9) return res('LD SP,' + X, 2);
      if (o2 === 0xcb) { t = b8(3); var kx = t >> 6, ky = (t >> 3) & 7;
        if ((t & 7) === 6) return res(kx === 0 ? NROT[ky] + ' ' + dsp(2) : (['', 'BIT ', 'RES ', 'SET '][kx] + ky + ',' + dsp(2)), 4); }
      return res('DEFB ' + hex(op, 2), 1);
    }
    function relt(i) { var d = b8(i); if (d > 127) d -= 256; return hex((a + i + 1 + d) & 0xffff, 4); }
    if (x === 0) {
      if (z === 0) { if (y === 0) return res('NOP', 1); if (y === 1) return res("EX AF,AF'", 1); if (y === 2) return res('DJNZ ' + relt(1), 2); if (y === 3) return res('JR ' + relt(1), 2); return res('JR ' + NCC[y - 4] + ',' + relt(1), 2); }
      if (z === 1) return q ? res('ADD HL,' + NRP[p], 1) : res('LD ' + NRP[p] + ',' + hex(w16(1), 4), 3);
      if (z === 2) {
        if (!q) { if (p === 0) return res('LD (BC),A', 1); if (p === 1) return res('LD (DE),A', 1); if (p === 2) return res('LD (' + hex(w16(1), 4) + '),HL', 3); return res('LD (' + hex(w16(1), 4) + '),A', 3); }
        if (p === 0) return res('LD A,(BC)', 1); if (p === 1) return res('LD A,(DE)', 1); if (p === 2) return res('LD HL,(' + hex(w16(1), 4) + ')', 3); return res('LD A,(' + hex(w16(1), 4) + ')', 3);
      }
      if (z === 3) return res((q ? 'DEC ' : 'INC ') + NRP[p], 1);
      if (z === 4) return res('INC ' + N8[y], 1);
      if (z === 5) return res('DEC ' + N8[y], 1);
      if (z === 6) return res('LD ' + N8[y] + ',' + hex(b8(1), 2), 2);
      return res(['RLCA', 'RRCA', 'RLA', 'RRA', 'DAA', 'CPL', 'SCF', 'CCF'][y], 1);
    }
    if (x === 1) return op === 0x76 ? res('HALT', 1) : res('LD ' + N8[y] + ',' + N8[z], 1);
    if (x === 2) return res(NALU[y] + N8[z], 1);
    if (z === 0) return res('RET ' + NCC[y], 1);
    if (z === 1) { if (!q) return res('POP ' + NQQ[p], 1); return res(['RET', 'EXX', 'JP (HL)', 'LD SP,HL'][p], 1); }
    if (z === 2) return res('JP ' + NCC[y] + ',' + hex(w16(1), 4), 3);
    if (z === 3) {
      if (y === 0) return res('JP ' + hex(w16(1), 4), 3);
      if (y === 1) { t = b8(1); var cx = t >> 6, cy = (t >> 3) & 7, cz = t & 7;
        return res(cx === 0 ? NROT[cy] + ' ' + N8[cz] : (['', 'BIT ', 'RES ', 'SET '][cx] + cy + ',' + N8[cz]), 2); }
      if (y === 2) return res('OUT (' + hex(b8(1), 2) + '),A', 2);
      if (y === 3) return res('IN A,(' + hex(b8(1), 2) + ')', 2);
      return res(['', '', '', '', 'EX (SP),HL', 'EX DE,HL', 'DI', 'EI'][y], 1);
    }
    if (z === 4) return res('CALL ' + NCC[y] + ',' + hex(w16(1), 4), 3);
    if (z === 5) {
      if (!q) return res('PUSH ' + NQQ[p], 1);
      if (p === 0) return res('CALL ' + hex(w16(1), 4), 3);
      if (p === 2) { t = b8(1); l = t >> 6; var ey = (t >> 3) & 7, ez = t & 7, ep = ey >> 1;
        if (l === 1 && ez === 2) return res((ey & 1 ? 'ADC' : 'SBC') + ' HL,' + NRP[ep], 2);
        if (l === 1 && ez === 3) return (ey & 1) ? res('LD ' + NRP[ep] + ',(' + hex(w16(2), 4) + ')', 4) : res('LD (' + hex(w16(2), 4) + '),' + NRP[ep], 4);
        if (t === 0x44) return res('NEG', 2);
        if (l === 2 && ez === 0 && ey >= 4) return res(['LDI', 'LDD', 'LDIR', 'LDDR'][ey - 4], 2);
        return res('DEFB &ED,' + hex(t, 2), 2); }
      return res('DEFB ' + hex(op, 2), 1);
    }
    if (z === 6) return res(NALU[y] + hex(b8(1), 2), 2);
    return res('RST ' + hex(y * 8, 2), 1);
  }

  root.SWZ80 = root.SWZ80 || {};
  root.SWZ80.assemble = assemble;
  root.SWZ80.disasm = disasm;
  root.SWZ80.evalConst = evalConst;
  root.SWZ80.hex = hex;
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SWZ80;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
