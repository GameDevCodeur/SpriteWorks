import { createRequire } from 'module';
import { Z80 as Ref } from 'z80-emulator';
const require = createRequire(import.meta.url);
const { Z80 } = require(new URL('../../js/z80/z80-core.js', import.meta.url).pathname);

// PRNG déterministe
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const ri = n => Math.floor(rnd() * n);

function mkRef(mem) {
  const hal = { tStateCount: 0, readMemory: a => mem[a & 0xffff], writeMemory: (a, v) => { mem[a & 0xffff] = v & 255; },
    contendMemory() {}, readPort: () => 0xff, writePort() {}, contendPort() {} };
  return { z: new Ref(hal), hal };
}
// opcodes écartés : HALT, DI/EI, IN/OUT, RST (écrasent des zones), ED non gérés
function allowed(bytes) {
  const o = bytes[0];
  if (o === 0x76 || o === 0xf3 || o === 0xfb || o === 0xd3 || o === 0xdb) return false;
  if (o === 0xed) { const e = bytes[1]; const x=e>>6,y=(e>>3)&7,z=e&7;
    return (x===1&&(z===2||z===3)) || e===0x44 || (x===2&&z===0&&y>=4&&y<=7) ; }
  return true;
}
const base = new Uint8Array(65536); for (let i = 0; i < 65536; i++) base[i] = ri(256);
const memA = new Uint8Array(65536), memB = new Uint8Array(65536);
let fails = 0, total = 0; const seen = {};
const IDX = [0x21,0x22,0x2a,0x23,0x2b,0x09,0x19,0x29,0x39,0x34,0x35,0x36,0xe1,0xe3,0xe5,0xe9,0xf9,0xcb];
for (let o = 0x40; o < 0xc0; o++) if ((o & 7) === 6 || (o >> 3 & 7) === 6) IDX.push(o);
const names = ['b','c','d','e','h','l',null,'a'];
for (let iter = 0; iter < 300000; iter++) {
  const bytes = [ri(256), ri(256), ri(256), ri(256)];
  if (rnd() < .35) { bytes[0] = rnd() < .5 ? 0xdd : 0xfd; if (rnd() < .8) bytes[1] = IDX[ri(IDX.length)]; }
  if (bytes[0] === 0xcb && false) {}
  if (!allowed(bytes)) continue;
  // mémoire commune : octets aléatoires partout, instruction en 0x4000
  memA.set(base); bytes.forEach((b, i) => memA[0x4000 + i] = b); memB.set(memA);
  const mine = new Z80(memA); mine.reset(); mine.f2 = 0; mine.r2.fill(0); const { z: ref, hal } = mkRef(memB);
  const regs = { ix: ri(65536), iy: ri(65536), a: ri(256), f: ri(256), b: ri(256), c: ri(256), d: ri(256), e: ri(256), h: ri(256), l: ri(256), sp: ri(65536) };
  // quelques valeurs limites pour couvrir débordements
  const edge = [0, 1, 0x7f, 0x80, 0xff, 0x0f, 0x10]; if (rnd() < .5) { regs.a = edge[ri(7)]; } if (rnd()<.3){regs.b=edge[ri(7)]; regs.c=edge[ri(7)];}
  mine.r[0]=regs.b;mine.r[1]=regs.c;mine.r[2]=regs.d;mine.r[3]=regs.e;mine.r[4]=regs.h;mine.r[5]=regs.l;mine.r[7]=regs.a;mine.f=regs.f;mine.sp=regs.sp;mine.pc=0x4000;mine.ix=regs.ix;mine.iy=regs.iy;
  const R = ref.regs; R.a=regs.a;R.f=regs.f;R.b=regs.b;R.c=regs.c;R.d=regs.d;R.e=regs.e;R.h=regs.h;R.l=regs.l;R.sp=regs.sp;R.pc=0x4000;R.ix=regs.ix;R.iy=regs.iy;
  let err = null;
  try { mine.step(); } catch (e) { if (e.unsupported) continue; err = e; }
  ref.step(); total++;
  const key = (bytes[0]===0xdd||bytes[0]===0xfd) ? (bytes[0]===0xdd?'DD':'FD') + bytes[1].toString(16) : bytes[0] === 0xcb ? 'CB' + (bytes[1] >> 6) : bytes[0] === 0xed ? 'ED' + bytes[1].toString(16) : bytes[0].toString(16);
  seen[key] = (seen[key] || 0) + 1;
  // BIT n,(HL) : bits 3 et 5 dépendent de MEMPTR (non simulé)
  const bitHL = (bytes[0] === 0xcb && (bytes[1] >> 6) === 1 && (bytes[1] & 7) === 6) || ((bytes[0] === 0xdd || bytes[0] === 0xfd) && bytes[1] === 0xcb && (bytes[3] >> 6) === 1);
  const fm = bitHL ? 0xd7 : 0xff;
  const cmp = {
    a: [mine.r[7], R.a], f: [mine.f & fm, R.f & fm], b: [mine.r[0], R.b], c: [mine.r[1], R.c], d: [mine.r[2], R.d], e: [mine.r[3], R.e],
    h: [mine.r[4], R.h], l: [mine.r[5], R.l], sp: [mine.sp, R.sp], ix: [mine.ix, R.ix], iy: [mine.iy, R.iy], pc: [mine.pc, R.pc], t: [mine.t, hal.tStateCount]
  };
  let bad = null; for (const k in cmp) if (cmp[k][0] !== cmp[k][1]) { bad = k; break; }
  if (!bad && Buffer.compare(memA, memB) !== 0) { for (let i = 0; i < 65536; i++) if (memA[i] !== memB[i]) { bad = 'mem@' + i.toString(16); break; } }
  if (bad) { fails++; if (fails <= 15) console.log('DIFF', bytes.slice(0, 3).map(b => b.toString(16)).join(' '), bad, JSON.stringify(regs), bad in cmp ? cmp[bad] : ''); }
}
console.log('DD/FD comparés:', Object.keys(seen).filter(k=>/^(DD|FD)/.test(k)).reduce((s,k)=>s+seen[k],0), Object.keys(seen).filter(k=>/^(DD|FD)/.test(k)).length);console.log('comparés:', total, 'échecs:', fails, 'opcodes distincts:', Object.keys(seen).length);
