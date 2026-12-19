/* SpriteWorks — cœur d'émulation Z80 (prototype de la formation « Assembleur Z80 sur Amstrad CPC »).
   Écrit pour SpriteWorks. Instructions documentées sans préfixe, préfixe CB complet, et un sous-ensemble ED
   (LDI/LDIR/LDD/LDDR, NEG, ADC/SBC HL, LD (nn),rr / LD rr,(nn)) et les registres IX et IY (préfixes DD et FD, formes documentées :
   LD IX,nn · (IX+d) · ADD IX,rr · PUSH/POP · JP (IX) · DDCB). Les moitiés IXH/IXL/IYH/IYL (non documentées) ne sont pas gérées.
   Décompte des cycles (états T) sans contention mémoire. Aucune dépendance. Compatible navigateur, Worker et Node. */
(function (root) {
  'use strict';
  var FS = 0x80, FZ = 0x40, FY = 0x20, FH = 0x10, FX = 0x08, FP = 0x04, FN = 0x02, FC = 0x01;
  var PAR = new Uint8Array(256);
  for (var i = 0; i < 256; i++) { var b = i, n = 0; while (b) { n += b & 1; b >>= 1; } PAR[i] = (n & 1) ? 0 : FP; }
  function sx(v) { return v & 0x80 ? v - 256 : v; }

  function UnsupportedError(msg) { var e = new Error(msg); e.name = 'UnsupportedError'; e.unsupported = true; return e; }

  function Z80(mem) {
    this.mem = mem || new Uint8Array(65536);
    this.r = new Uint8Array(8);   // B C D E H L (inutilisé) A  — indices 0..7 comme dans le codage des opcodes
    this.r2 = new Uint8Array(8);  // registres alternatifs
    this.hooks = {};              // adresse -> fonction(cpu) : routines « firmware » simulées
    this.ioIn = function () { return 0xff; };
    this.ioOut = function () {};
    this.reset();
  }
  Z80.prototype.reset = function () {
    this.r.fill(0); this.r2.fill(0);
    this.f = 0xff; this.f2 = 0xff; this.sp = 0xffff; this.pc = 0;
    this.r[7] = 0xff;
    this.ix = 0xffff; this.iy = 0xffff;
    this.halted = false; this.t = 0; this.iff = 0;
  };
  var P = Z80.prototype;
  P.fetch = function () { var v = this.mem[this.pc]; this.pc = (this.pc + 1) & 0xffff; return v; };
  P.fetch16 = function () { var l = this.fetch(); return l | (this.fetch() << 8); };
  P.rd16 = function (a) { return this.mem[a & 0xffff] | (this.mem[(a + 1) & 0xffff] << 8); };
  P.wr16 = function (a, v) { this.mem[a & 0xffff] = v & 255; this.mem[(a + 1) & 0xffff] = (v >> 8) & 255; };
  P.push = function (v) { this.sp = (this.sp - 2) & 0xffff; this.wr16(this.sp, v); };
  P.pop = function () { var v = this.rd16(this.sp); this.sp = (this.sp + 2) & 0xffff; return v; };
  Object.defineProperty(P, 'af', { get: function () { return (this.r[7] << 8) | this.f; }, set: function (v) { this.r[7] = v >> 8; this.f = v & 255; } });
  Object.defineProperty(P, 'bc', { get: function () { return (this.r[0] << 8) | this.r[1]; }, set: function (v) { this.r[0] = v >> 8; this.r[1] = v & 255; } });
  Object.defineProperty(P, 'de', { get: function () { return (this.r[2] << 8) | this.r[3]; }, set: function (v) { this.r[2] = v >> 8; this.r[3] = v & 255; } });
  Object.defineProperty(P, 'hl', { get: function () { return (this.r[4] << 8) | this.r[5]; }, set: function (v) { this.r[4] = v >> 8; this.r[5] = v & 255; } });
  P.getR = function (i) { return i === 6 ? this.mem[this.hl] : this.r[i]; };
  P.setR = function (i, v) { if (i === 6) this.mem[this.hl] = v; else this.r[i] = v; };
  P.getRP = function (p) { return p === 0 ? this.bc : p === 1 ? this.de : p === 2 ? this.hl : this.sp; };
  P.setRP = function (p, v) { v &= 0xffff; if (p === 0) this.bc = v; else if (p === 1) this.de = v; else if (p === 2) this.hl = v; else this.sp = v; };
  P.cond = function (c) {
    var f = this.f;
    switch (c) { case 0: return !(f & FZ); case 1: return !!(f & FZ); case 2: return !(f & FC); case 3: return !!(f & FC);
      case 4: return !(f & FP); case 5: return !!(f & FP); case 6: return !(f & FS); default: return !!(f & FS); }
  };

  // ---- Unité arithmétique ----
  P.alu = function (y, b) {
    var a = this.r[7], r, f;
    switch (y) {
      case 0: case 1: { // ADD / ADC
        var c = (y === 1 && (this.f & FC)) ? 1 : 0; r = a + b + c;
        f = (r & (FS | FY | FX)) | ((r & 255) ? 0 : FZ) | (((a & 15) + (b & 15) + c) > 15 ? FH : 0) |
            ((~(a ^ b) & (a ^ r) & 0x80) ? FP : 0) | (r > 255 ? FC : 0);
        this.r[7] = r & 255; this.f = f; return; }
      case 2: case 3: case 7: { // SUB / SBC / CP
        var c2 = (y === 3 && (this.f & FC)) ? 1 : 0; r = a - b - c2;
        var rr = r & 255;
        f = FN | (y === 7 ? (b & (FY | FX)) : (rr & (FY | FX))) | (rr & FS) | (rr ? 0 : FZ) |
            (((a & 15) - (b & 15) - c2) < 0 ? FH : 0) | (((a ^ b) & (a ^ r) & 0x80) ? FP : 0) | (r < 0 ? FC : 0);
        if (y !== 7) this.r[7] = rr; this.f = f; return; }
      case 4: r = a & b; this.r[7] = r; this.f = (r & (FS | FY | FX)) | (r ? 0 : FZ) | FH | PAR[r]; return;
      case 5: r = a ^ b; this.r[7] = r; this.f = (r & (FS | FY | FX)) | (r ? 0 : FZ) | PAR[r]; return;
      default: r = a | b; this.r[7] = r; this.f = (r & (FS | FY | FX)) | (r ? 0 : FZ) | PAR[r]; return;
    }
  };
  P.inc8 = function (v) { var r = (v + 1) & 255; this.f = (this.f & FC) | (r & (FS | FY | FX)) | (r ? 0 : FZ) | ((v & 15) === 15 ? FH : 0) | (v === 0x7f ? FP : 0); return r; };
  P.dec8 = function (v) { var r = (v - 1) & 255; this.f = (this.f & FC) | FN | (r & (FS | FY | FX)) | (r ? 0 : FZ) | ((v & 15) === 0 ? FH : 0) | (v === 0x80 ? FP : 0); return r; };
  P.addHL = function (b) {
    var a = this.hl, r = a + b;
    this.f = (this.f & (FS | FZ | FP)) | ((r >> 8) & (FY | FX)) | (((a & 0xfff) + (b & 0xfff)) > 0xfff ? FH : 0) | (r > 0xffff ? FC : 0);
    this.hl = r & 0xffff;
  };
  P.adcHL = function (b, sub) {
    var a = this.hl, c = this.f & FC, r = sub ? a - b - c : a + b + c, rr = r & 0xffff, f;
    if (sub) f = FN | (((a & 0xfff) - (b & 0xfff) - c) < 0 ? FH : 0) | (((a ^ b) & (a ^ r) & 0x8000) ? FP : 0) | (r < 0 ? FC : 0);
    else f = (((a & 0xfff) + (b & 0xfff) + c) > 0xfff ? FH : 0) | ((~(a ^ b) & (a ^ r) & 0x8000) ? FP : 0) | (r > 0xffff ? FC : 0);
    this.f = f | ((rr >> 8) & (FS | FY | FX)) | (rr ? 0 : FZ); this.hl = rr;
  };
  P.rot = function (y, v) {
    var c, r;
    switch (y) {
      case 0: c = v >> 7; r = ((v << 1) | c) & 255; break;
      case 1: c = v & 1; r = (v >> 1) | (c << 7); break;
      case 2: c = v >> 7; r = ((v << 1) | (this.f & FC)) & 255; break;
      case 3: c = v & 1; r = (v >> 1) | ((this.f & FC) << 7); break;
      case 4: c = v >> 7; r = (v << 1) & 255; break;
      case 5: c = v & 1; r = (v >> 1) | (v & 0x80); break;
      case 6: c = v >> 7; r = ((v << 1) | 1) & 255; break;
      default: c = v & 1; r = v >> 1; break;
    }
    this.f = (r & (FS | FY | FX)) | (r ? 0 : FZ) | PAR[r] | c; return r;
  };
  P.daa = function () {
    var a = this.r[7], f = this.f, adj = 0, carry = f & FC;
    if ((f & FH) || (a & 15) > 9) adj |= 6;
    if (carry || a > 0x99) { adj |= 0x60; carry = FC; }
    var r, h;
    if (f & FN) { r = (a - adj) & 255; h = ((f & FH) && (a & 15) < 6) ? FH : 0; }
    else { r = (a + adj) & 255; h = (a & 15) > 9 ? FH : 0; }
    this.r[7] = r; this.f = (r & (FS | FY | FX)) | (r ? 0 : FZ) | h | PAR[r] | (f & FN) | carry;
  };

  // ---- Exécution d'une instruction ----
  P.step = function () {
    if (this.halted) { this.t += 4; return; }
    var hk = this.hooks[this.pc];
    if (hk) { hk(this); this.pc = this.pop(); this.t += 10; return; }
    var op = this.fetch(), x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1, r = this.r, d, v, t;
    switch (x) {
      case 0:
        switch (z) {
          case 0:
            if (y === 0) { this.t += 4; }
            else if (y === 1) { t = r[7]; r[7] = this.r2[7]; this.r2[7] = t; t = this.f; this.f = this.f2; this.f2 = t; this.t += 4; }
            else if (y === 2) { d = sx(this.fetch()); r[0] = (r[0] - 1) & 255; if (r[0]) { this.pc = (this.pc + d) & 0xffff; this.t += 13; } else this.t += 8; }
            else if (y === 3) { d = sx(this.fetch()); this.pc = (this.pc + d) & 0xffff; this.t += 12; }
            else { d = sx(this.fetch()); if (this.cond(y - 4)) { this.pc = (this.pc + d) & 0xffff; this.t += 12; } else this.t += 7; }
            break;
          case 1:
            if (!q) { this.setRP(p, this.fetch16()); this.t += 10; } else { this.addHL(this.getRP(p)); this.t += 11; }
            break;
          case 2:
            if (!q) {
              if (p === 0) { this.mem[this.bc] = r[7]; this.t += 7; }
              else if (p === 1) { this.mem[this.de] = r[7]; this.t += 7; }
              else if (p === 2) { this.wr16(this.fetch16(), this.hl); this.t += 16; }
              else { this.mem[this.fetch16()] = r[7]; this.t += 13; }
            } else {
              if (p === 0) { r[7] = this.mem[this.bc]; this.t += 7; }
              else if (p === 1) { r[7] = this.mem[this.de]; this.t += 7; }
              else if (p === 2) { this.hl = this.rd16(this.fetch16()); this.t += 16; }
              else { r[7] = this.mem[this.fetch16()]; this.t += 13; }
            }
            break;
          case 3: this.setRP(p, this.getRP(p) + (q ? -1 : 1)); this.t += 6; break;
          case 4: this.setR(y, this.inc8(this.getR(y))); this.t += y === 6 ? 11 : 4; break;
          case 5: this.setR(y, this.dec8(this.getR(y))); this.t += y === 6 ? 11 : 4; break;
          case 6: v = this.fetch(); this.setR(y, v); this.t += y === 6 ? 10 : 7; break;
          default:
            switch (y) {
              case 0: v = r[7]; t = v >> 7; r[7] = ((v << 1) | t) & 255; this.f = (this.f & (FS | FZ | FP)) | (r[7] & (FY | FX)) | t; break;
              case 1: v = r[7]; t = v & 1; r[7] = (v >> 1) | (t << 7); this.f = (this.f & (FS | FZ | FP)) | (r[7] & (FY | FX)) | t; break;
              case 2: v = r[7]; t = v >> 7; r[7] = ((v << 1) | (this.f & FC)) & 255; this.f = (this.f & (FS | FZ | FP)) | (r[7] & (FY | FX)) | t; break;
              case 3: v = r[7]; t = v & 1; r[7] = (v >> 1) | ((this.f & FC) << 7); this.f = (this.f & (FS | FZ | FP)) | (r[7] & (FY | FX)) | t; break;
              case 4: this.daa(); break;
              case 5: r[7] ^= 0xff; this.f = (this.f & (FS | FZ | FP | FC)) | FH | FN | (r[7] & (FY | FX)); break;
              case 6: this.f = (this.f & (FS | FZ | FP)) | (r[7] & (FY | FX)) | FC; break;
              default: this.f = (this.f & (FS | FZ | FP)) | ((this.f & FC) ? FH : FC) | (r[7] & (FY | FX)); break;
            }
            this.t += 4;
        }
        break;
      case 1:
        if (op === 0x76) { this.halted = true; this.t += 4; }
        else { this.setR(y, this.getR(z)); this.t += (y === 6 || z === 6) ? 7 : 4; }
        break;
      case 2: this.alu(y, this.getR(z)); this.t += z === 6 ? 7 : 4; break;
      default:
        switch (z) {
          case 0: if (this.cond(y)) { this.pc = this.pop(); this.t += 11; } else this.t += 5; break;
          case 1:
            if (!q) { v = this.pop(); if (p === 3) { this.af = v; } else this.setRP(p, v); this.t += 10; }
            else if (p === 0) { this.pc = this.pop(); this.t += 10; }
            else if (p === 1) { for (t = 0; t < 6; t++) { v = r[t]; r[t] = this.r2[t]; this.r2[t] = v; } this.t += 4; }
            else if (p === 2) { this.pc = this.hl; this.t += 4; }
            else { this.sp = this.hl; this.t += 6; }
            break;
          case 2: d = this.fetch16(); if (this.cond(y)) this.pc = d; this.t += 10; break;
          case 3:
            switch (y) {
              case 0: this.pc = this.fetch16(); this.t += 10; break;
              case 1: this.cb(); break;
              case 2: v = this.fetch(); this.ioOut((r[7] << 8) | v, r[7]); this.t += 11; break;
              case 3: v = this.fetch(); r[7] = this.ioIn((r[7] << 8) | v) & 255; this.t += 11; break;
              case 4: v = this.rd16(this.sp); this.wr16(this.sp, this.hl); this.hl = v; this.t += 19; break;
              case 5: v = this.de; this.de = this.hl; this.hl = v; this.t += 4; break;
              case 6: this.iff = 0; this.t += 4; break;
              default: this.iff = 1; this.t += 4; break;
            }
            break;
          case 4: d = this.fetch16(); if (this.cond(y)) { this.push(this.pc); this.pc = d; this.t += 17; } else this.t += 10; break;
          case 5:
            if (!q) { v = p === 3 ? this.af : this.getRP(p); this.push(v); this.t += 11; }
            else if (p === 0) { d = this.fetch16(); this.push(this.pc); this.pc = d; this.t += 17; }
            else if (p === 2) { this.ed(); }
            else { this.index(p === 1 ? 'ix' : 'iy'); }
            break;
          case 6: this.alu(y, this.fetch()); this.t += 7; break;
          default: this.push(this.pc); this.pc = y * 8; this.t += 11;
        }
    }
  };
  // Préfixes DD (IX) et FD (IY) : formes documentées uniquement.
  P.index = function (reg) {
    var op = this.fetch(), x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1, r = this.r, v, a, d, t;
    var self = this, ixv = this[reg];
    function addr() { return (self[reg] + sx(self.fetch())) & 0xffff; }
    if (op === 0x21) { this[reg] = this.fetch16(); this.t += 14; return; }
    if (op === 0x22) { this.wr16(this.fetch16(), ixv); this.t += 20; return; }
    if (op === 0x2a) { this[reg] = this.rd16(this.fetch16()); this.t += 20; return; }
    if (op === 0x23) { this[reg] = (ixv + 1) & 0xffff; this.t += 10; return; }
    if (op === 0x2b) { this[reg] = (ixv - 1) & 0xffff; this.t += 10; return; }
    if (x === 0 && z === 1 && q) { // ADD IX,rr
      var b = p === 2 ? ixv : this.getRP(p), s = ixv + b;
      this.f = (this.f & (FS | FZ | FP)) | ((s >> 8) & (FY | FX)) | (((ixv & 0xfff) + (b & 0xfff)) > 0xfff ? FH : 0) | (s > 0xffff ? FC : 0);
      this[reg] = s & 0xffff; this.t += 15; return;
    }
    if (op === 0x34 || op === 0x35) { a = addr(); this.mem[a] = op === 0x34 ? this.inc8(this.mem[a]) : this.dec8(this.mem[a]); this.t += 23; return; }
    if (op === 0x36) { a = addr(); this.mem[a] = this.fetch(); this.t += 19; return; }
    if (x === 1 && z === 6 && y !== 6) { a = addr(); r[y] = this.mem[a]; this.t += 19; return; }
    if (x === 1 && y === 6 && z !== 6) { a = addr(); this.mem[a] = r[z]; this.t += 19; return; }
    if (x === 2 && z === 6) { a = addr(); this.alu(y, this.mem[a]); this.t += 19; return; }
    if (op === 0xe1) { this[reg] = this.pop(); this.t += 14; return; }
    if (op === 0xe5) { this.push(ixv); this.t += 15; return; }
    if (op === 0xe3) { v = this.rd16(this.sp); this.wr16(this.sp, ixv); this[reg] = v; this.t += 23; return; }
    if (op === 0xe9) { this.pc = ixv; this.t += 8; return; }
    if (op === 0xf9) { this.sp = ixv; this.t += 10; return; }
    if (op === 0xcb) {
      a = addr(); t = this.fetch(); var cx = t >> 6, cy = (t >> 3) & 7, cz = t & 7;
      if (cz !== 6) throw UnsupportedError('Cette forme de DDCB/FDCB (résultat recopié dans un registre) n’est pas documentée et n’est pas gérée.');
      v = this.mem[a];
      if (cx === 0) { this.mem[a] = this.rot(cy, v); this.t += 23; }
      else if (cx === 1) {
        t = v & (1 << cy);
        this.f = (this.f & FC) | FH | (t ? 0 : (FZ | FP)) | (t & FS) | ((a >> 8) & (FY | FX)); this.t += 20;
      }
      else if (cx === 2) { this.mem[a] = v & ~(1 << cy) & 255; this.t += 23; }
      else { this.mem[a] = v | (1 << cy); this.t += 23; }
      return;
    }
    throw UnsupportedError('Cette instruction avec préfixe DD/FD (IX/IY) n’est pas gérée : seules les formes documentées le sont, sans IXH/IXL/IYH/IYL.');
  };
  P.cb = function () {
    var op = this.fetch(), x = op >> 6, y = (op >> 3) & 7, z = op & 7, v = this.getR(z), r;
    var hl = z === 6;
    if (x === 0) { this.setR(z, this.rot(y, v)); this.t += hl ? 15 : 8; }
    else if (x === 1) {
      r = v & (1 << y);
      this.f = (this.f & FC) | FH | (r ? 0 : (FZ | FP)) | (r & FS) | (hl ? 0 : (v & (FY | FX)));
      this.t += hl ? 12 : 8;
    }
    else if (x === 2) { this.setR(z, v & ~(1 << y) & 255); this.t += hl ? 15 : 8; }
    else { this.setR(z, v | (1 << y)); this.t += hl ? 15 : 8; }
  };
  P.block = function (inc, repeat) {
    var hl = this.hl, de = this.de, v = this.mem[hl], n = (v + this.r[7]) & 255, bc = (this.bc - 1) & 0xffff;
    this.mem[de] = v;
    this.hl = (hl + inc) & 0xffff; this.de = (de + inc) & 0xffff; this.bc = bc;
    this.f = (this.f & (FS | FZ | FC)) | (bc ? FP : 0) | (n & FX) | ((n & 2) ? FY : 0);
    if (repeat && bc) { this.pc = (this.pc - 2) & 0xffff; this.t += 21; } else this.t += 16;
  };
  P.ed = function () {
    var op = this.fetch(), x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1, a;
    if (x === 1) {
      if (z === 2) { if (q) this.adcHL(this.getRP(p), false); else this.adcHL(this.getRP(p), true); this.t += 15; return; }
      if (z === 3) {
        a = this.fetch16();
        if (!q) this.wr16(a, this.getRP(p)); else this.setRP(p, this.rd16(a));
        this.t += 20; return;
      }
      if (z === 4 && y === 0) { var v = this.r[7]; this.r[7] = 0; this.alu(2, v); this.t += 8; return; }
    }
    if (x === 2 && z === 0 && y >= 4) {
      this.block(y === 4 || y === 6 ? 1 : -1, y >= 6); return;
    }
    throw UnsupportedError('Cette instruction (préfixe ED) n’est pas encore gérée par le simulateur.');
  };
  // Exécute jusqu'à HALT ou jusqu'à maxSteps. Retourne le nombre d'instructions exécutées.
  P.run = function (maxSteps) {
    var n = 0;
    while (!this.halted && n < maxSteps) { this.step(); n++; }
    return n;
  };

  root.SWZ80 = root.SWZ80 || {};
  root.SWZ80.Z80 = Z80;
  root.SWZ80.FLAGS = { S: FS, Z: FZ, Y: FY, H: FH, X: FX, P: FP, N: FN, C: FC };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SWZ80;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
