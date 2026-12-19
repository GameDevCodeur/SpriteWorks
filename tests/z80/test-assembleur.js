const A = require(require('path').join(__dirname, '../../js/z80/z80-asm.js'));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC', m); } };
const hexs = a => a.map(b => b.toString(16).padStart(2, '0')).join(' ');
function asm(src) { const r = A.assemble(src); return r; }
function bytes(src) { const r = asm('ORG &4000\n' + src); if (!r.ok) return 'ERR ' + r.errors[0].message; return hexs([].concat(...r.segments.map(s => s.bytes))); }
// valeurs connues (codage Z80 standard)
const known = {
  'LD A,5': '3e 05', 'LD B,&FF': '06 ff', 'LD HL,&4000': '21 00 40', 'LD A,(HL)': '7e', 'LD (HL),A': '77', 'LD (HL),7': '36 07',
  'LD A,(&1234)': '3a 34 12', 'LD (&1234),A': '32 34 12', 'LD HL,(&8000)': '2a 00 80', 'LD (&8000),HL': '22 00 80', 'LD BC,(&8000)': 'ed 4b 00 80',
  'LD (&8000),DE': 'ed 53 00 80', 'LD SP,HL': 'f9', 'LD A,(BC)': '0a', 'LD (DE),A': '12', 'LD D,E': '53', 'ADD A,B': '80', 'ADD A,3': 'c6 03', 'ADD HL,DE': '19',
  'ADC A,C': '89', 'SBC A,&10': 'de 10', 'SUB 5': 'd6 05', 'SUB A,B': '90', 'AND &0F': 'e6 0f', 'XOR A': 'af', 'OR (HL)': 'b6', 'CP 10': 'fe 0a',
  'INC A': '3c', 'DEC B': '05', 'INC HL': '23', 'DEC SP': '3b', 'INC (HL)': '34', 'PUSH AF': 'f5', 'POP HL': 'e1', 'EX DE,HL': 'eb', "EX AF,AF'": '08',
  'EX (SP),HL': 'e3', 'JP &4000': 'c3 00 40', 'JP NZ,&4000': 'c2 00 40', 'JP (HL)': 'e9', 'CALL &BB5A': 'cd 5a bb', 'CALL C,&1234': 'dc 34 12',
  'RET': 'c9', 'RET Z': 'c8', 'RST &38': 'ff', 'RST 0': 'c7', 'NOP': '00', 'HALT': '76', 'RLCA': '07', 'RLC B': 'cb 00', 'SRL A': 'cb 3f',
  'BIT 7,A': 'cb 7f', 'SET 0,(HL)': 'cb c6', 'RES 3,B': 'cb 98', 'LDIR': 'ed b0', 'NEG': 'ed 44', 'ADC HL,BC': 'ed 4a', 'SBC HL,DE': 'ed 52',
  'OUT (&FE),A': 'd3 fe', 'IN A,(&FE)': 'db fe', 'LD A,"A"': '3e 41', "LD A,'a'": '3e 61', 'LD A,0FFh': '3e ff', 'LD A,%1010': '3e 0a', 'LD A,0x1F': '3e 1f',
  'LD A,#1F': '3e 1f', 'LD A,2+3*4': '3e 0e', 'LD A,(2+3)*4': '3e 14', 'LD A,&F0 AND &3C': '3e 30', 'LD A,1 SHL 3': '3e 08', 'LD HL,$+3': '21 03 40',
  'DJNZ $': '10 fe', 'JR $': '18 fe', 'JR NZ,$+2': '20 00', 'DEFB 1,2,"AB",0': '01 02 41 42 00', 'DEFW &1234,5': '34 12 05 00', 'DEFS 3,7': '07 07 07',
  'LD IX,&8000': 'dd 21 00 80', 'LD IY,&1234': 'fd 21 34 12', 'LD A,(IX+5)': 'dd 7e 05', 'LD (IY-2),B': 'fd 70 fe', 'LD (IX+0),9': 'dd 36 00 09',
  'LD (IX),A': 'dd 77 00', 'ADD A,(IX+3)': 'dd 86 03', 'CP (IY+1)': 'fd be 01', 'INC (IX+4)': 'dd 34 04', 'DEC IX': 'dd 2b', 'ADD IX,DE': 'dd 19', 'ADD IX,IX': 'dd 29',
  'PUSH IX': 'dd e5', 'POP IY': 'fd e1', 'JP (IX)': 'dd e9', 'LD SP,IY': 'fd f9', 'EX (SP),IX': 'dd e3', 'LD (&8000),IX': 'dd 22 00 80', 'LD IX,(&8000)': 'dd 2a 00 80',
  'BIT 3,(IX+2)': 'dd cb 02 5e', 'SET 7,(IY-1)': 'fd cb ff fe', 'SRL (IX+1)': 'dd cb 01 3e', 'LD A,(IX-128)': 'dd 7e 80', 'LD H,(IX+1)': 'dd 66 01',
  'ld a,b': '78', '  Ld  hl , &4000  ': '21 00 40'
};
for (const k in known) { const g = bytes(k); ok(g === known[k], `${k} → ${g} (attendu ${known[k]})`); }
// erreurs attendues
const errs = { 'LD B,(&1234)': /seul A/, 'LD A,IX': /IX/, 'LD A,(IX+200)': /hors limites/, 'LD A,IXH': /non documentées/, 'LD A,(IX*2)': /décalage/, 'LD (IX+1),(IY+1)': /registre/, 'LD A,300': /octet/, 'FOO A': /inconnue/, 'LD HL,B': /16 bits|registre/, 'LD (HL),(HL)': /HALT/, 'JR &5000': /trop long/, 'JP NX,&10': /Condition/, 'LD A,undefinedlabel': /inconnu/ };
for (const k in errs) { const g = bytes(k); ok(typeof g === 'string' && g.startsWith('ERR') && errs[k].test(g), `erreur ${k} → ${g}`); }
// étiquettes, EQU, références en avant, doublon
let r = asm('SCREEN EQU &C000\n        ORG &4000\ndebut: LD HL,SCREEN\nboucle\n  DEC B\n  JR NZ,boucle\n  JP fin\nfin: RET\n');
ok(r.ok && hexs([].concat(...r.segments.map(s => s.bytes))) === '21 00 c0 05 20 fd c3 09 40 c9', 'programme étiquettes ' + JSON.stringify(r.errors) + hexs([].concat(...r.segments.map(s => s.bytes))));
r = asm('a: NOP\na: NOP'); ok(!r.ok && /deux fois/.test(r.errors[0].message), 'doublon');
r = asm('LD A,1\nLD B,2\nLD C,x\nLD D,y'); ok(!r.ok && r.errors.length === 2 && r.errors[0].line === 3, 'erreurs multiples ' + JSON.stringify(r.errors.map(e=>e.line)));
r = asm('ORG &4000\nNOP\nORG &8000\nDEFB 1\n'); ok(r.segments.length === 2 && r.segments[1].org === 0x8000, 'segments');
// aller-retour désassembleur / assembleur sur tous les opcodes
let n = 0, bad = 0;
function check(buf) {
  const mem = new Uint8Array(65536); buf.forEach((b, i) => mem[0x4000 + i] = b);
  const d = A.disasm(mem, 0x4000);
  if (/^DEFB/.test(d.text) || d.text === '' || d.text.startsWith('LD (HL),(HL)')) return;
  const rr = A.assemble('ORG &4000\n' + d.text);
  n++;
  const got = rr.ok ? [].concat(...rr.segments.map(s => s.bytes)) : null;
  const want = buf.slice(0, d.len);
  if (!got || hexs(got) !== hexs(want)) { bad++; if (bad < 15) console.log('ALLER-RETOUR', hexs(want), '→', d.text, '→', got ? hexs(got) : rr.errors[0].message); }
}
for (let op = 0; op < 256; op++) { if (op === 0xdd || op === 0xfd || op === 0xed || op === 0xcb) continue; for (const t of [[0x34, 0x12], [0x00, 0x00], [0xfe, 0xff], [0x7f, 0x00]]) check([op, t[0], t[1], 0x00]); }
for (let op = 0; op < 256; op++) check([0xcb, op, 0, 0]);
for (let op = 0; op < 256; op++) { if ([0x4a,0x5a,0x6a,0x7a,0x42,0x52,0x62,0x72,0x43,0x53,0x73,0x4b,0x5b,0x7b,0x44,0xa0,0xa8,0xb0,0xb8].includes(op)) check([0xed, op, 0x34, 0x12]); }
for (const reg of [0xdd, 0xfd]) {
  for (const o of [0x21, 0x22, 0x2a, 0x23, 0x2b, 0x09, 0x19, 0x29, 0x39, 0x34, 0x35, 0x36, 0xe1, 0xe3, 0xe5, 0xe9, 0xf9]) check([reg, o, 0x34, 0x12]);
  for (let o = 0x40; o < 0xc0; o++) check([reg, o, 0xfe, 0x12]);
  for (let o = 0; o < 256; o++) if ((o & 7) === 6) check([reg, 0xcb, 0x05, o]);
}
console.log('aller-retour:', n, 'cas,', bad, 'écarts');
ok(bad === 0, 'aller-retour');
console.log(fails ? fails + ' échec(s)' : 'Tous les tests de l’assembleur passent');
