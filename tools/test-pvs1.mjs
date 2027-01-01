#!/usr/bin/env node
// Tests de l'arbre de décision PVS1, sans réseau : structure RefSeq réelle de TP53, dont
// la dernière jonction est entre c.1100 et c.1101 — chaque distance se vérifie à la main.
//
//   node tools/test-pvs1.mjs

import { exonsFromUcsc, exonSkipping, locate } from '../js/structure.js';
import { layout, lofIntolerant, prematureStop, pvs1Strength } from '../js/pvs1.js';
import { buildAcmg } from '../js/acmg.js';
import { UI } from '../js/i18n.js';

let pass = 0;
let fail = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) { pass++; return; }
  fail++;
  console.log(`✗ ${name}\n  attendu : ${e}\n  obtenu  : ${a}`);
}

const TP53 = {
  name: 'NM_000546.6',
  name2: 'TP53',
  chrom: 'chr17',
  strand: '-',
  txStart: 7668420,
  txEnd: 7687490,
  cdsStart: 7669608,
  cdsEnd: 7676594,
  exonStarts: '7668420,7670608,7673534,7673700,7674180,7674858,7675052,7675993,7676381,7676520,7687376,',
  exonEnds: '7669690,7670715,7673608,7673837,7674290,7674971,7675236,7676272,7676403,7676622,7687490,',
};
const tp53 = exonsFromUcsc(TP53);
// Transcrit fabriqué, brin +, 4 exons de 100, 90, 40 et 200 nt ; CDS de 300 nt dès la base 31.
const plus = exonsFromUcsc({
  name: 'NM_1', chrom: 'chr1', strand: '+', txStart: 1000, txEnd: 5000,
  cdsStart: 1030, cdsEnd: 4100,
  exonStarts: '1000,2000,3000,4000,', exonEnds: '1100,2090,3040,4200,',
});
const single = exonsFromUcsc({
  name: 'NM_2', chrom: 'chr1', strand: '+', txStart: 1000, txEnd: 2000,
  cdsStart: 1100, cdsEnd: 1400, exonStarts: '1000,', exonEnds: '2000,',
});

/* — Repères — */
const lay = layout(tp53);
check('TP53 : 393 acides aminés', lay.residues, 393);
check('TP53 : dernière jonction après c.1100', lay.lastJunction - lay.atg + 1, 1100);
check('transcrit fabriqué : 99 acides aminés', layout(plus).residues, 99);
check('CDS non multiple de trois', layout({ ...plus, cdsEnd: plus.cdsEnd - 1 }), null);
check('transcrit non codant', layout({ ...plus, coding: false }), null);

/* — Nomenclature protéique — */
check('non-sens', prematureStop('NP_000537.3:p.(Arg196Ter)'), { from: 196, stop: 196 });
check('non-sens, écriture en *', prematureStop('p.Arg196*'), { from: 196, stop: 196 });
check('décalage : le stop compte depuis le premier changé',
  prematureStop('p.(Arg97ProfsTer23)'), { from: 97, stop: 119 });
check('décalage sans stop donné', prematureStop('p.(Arg97fs)'), { from: 97, stop: null });
check('décalage, stop inconnu', prematureStop('p.(Arg97ProfsTer?)'), { from: 97, stop: null });
check('stop inséré', prematureStop('p.(Pro8_Lys9delinsLeuTer)'), { from: 8, stop: 9 });
check('pas de stop prématuré', prematureStop('p.(Arg175His)'), null);
check('nomenclature absente', prematureStop(null), null);

/* — Non-sens et décalages — */
const nonsense = (p, st = tp53) => pvs1Strength({ varType: 'nonsense', hgvsp: p, ref: 'C', alt: 'T' }, st, null);
const brief = (r) => r && [r.code, r.reason, r.distance === undefined ? null : r.distance];

check('p.Arg196Ter : NMD', brief(nonsense('p.(Arg196Ter)')), ['PVS1', 'stop', 512]);
// La limite : codon 350, c.1048-1050, à 50 nt de la jonction ; codon 351, à 47.
check('codon 350 : exactement 50 nt, NMD', brief(nonsense('p.(Leu350Ter)')), ['PVS1', 'stop', 50]);
check('codon 351 : 47 nt, pas de NMD', brief(nonsense('p.(Lys351Ter)')),
  ['PVS1_Strong', 'nearJunction', 47]);
check('codon 380 : dernier exon, moins de 10 % perdus', brief(nonsense('p.(His380Ter)')),
  ['PVS1_Moderate', 'lastExon', null]);
check('exon unique', brief(nonsense('p.(Arg10Ter)', single)), ['PVS1_Strong', 'singleExon', null]);

const fs = (hgvsp, ref, alt) => brief(pvs1Strength({ varType: 'frameshift', hgvsp, ref, alt }, tp53, null));
check('décalage avec stop lointain', fs('p.(Arg196fsTer51)', 'CG', 'C'), ['PVS1', 'stop', 361]);
// Le décalage lu jusqu'au dernier exon échappe au NMD, même si la variation en est loin.
check('décalage dont le stop tombe dans le dernier exon', fs('p.(Gly334fsTer60)', 'CG', 'C'),
  ['PVS1_Strong', 'lastExon', null]);
check('décalage sans stop donné, en amont : indécidable', fs('p.(Arg196fs)', 'CG', 'C'), null);
check('décalage sans stop donné, dernier exon', fs('p.(Ser371fs)', 'CG', 'C'),
  ['PVS1_Moderate', 'lastExon', null]);
check('structure absente', pvs1Strength({ varType: 'nonsense', hgvsp: 'p.(Arg196Ter)' }, null, null), null);

/* — Sites canoniques — */
const splice = (st, pos, type) => {
  const loc = locate(st, { start: pos, end: pos, kind: 'sub' });
  return pvs1Strength({ varType: type }, st, exonSkipping(st, loc));
};
// TP53 c.376-1G>A : accepteur de l'intron 4, saut de l'exon 5 (184 pb).
check('TP53 c.376-1 : hors phase, NMD supposé',
  splice(tp53, 7675237, 'splice_acceptor'), { code: 'PVS1', nmd: true, reason: 'skip', assumed: true });
// Accepteur de l'intron 9 : exon 10 (107 pb), suivi du seul dernier exon.
check('TP53, saut de l’exon 10 : NMD impossible',
  brief(splice(tp53, 7670716, 'splice_acceptor')), ['PVS1_Strong', 'skipNearEnd', null]);
// Exon 2 du transcrit fabriqué : 90 pb, en phase, 30 acides aminés sur 99.
const inFrame = splice(plus, 2000, 'splice_acceptor');
check('saut en phase', [inFrame.code, inFrame.reason, inFrame.removed.toFixed(3)],
  ['PVS1_Strong', 'inFrame', '0.303']);
check('saut emportant l’ATG', splice(plus, 1101, 'splice_donor').reason, 'carries');
check('saut d’un exon non codant', splice(tp53, 7687376, 'splice_donor').reason, 'noncoding');
check('saut inconnu', pvs1Strength({ varType: 'splice_donor' }, tp53, null), null);

/* — Contrainte — */
check('pLI à 0,9', lofIntolerant({ pli: 0.9, loeuf: 0.5 }), true);
check('LOEUF à 0,35 ne suffit pas', lofIntolerant({ pli: 0.1, loeuf: 0.35 }), false);
check('valeurs absentes', lofIntolerant({ pli: null, loeuf: null }), false);

/* — Jusqu'au panneau, dans les deux langues — */
const panel = (hgvsp, lang, over = {}) => buildAcmg({
  variant: { varType: 'nonsense', varTypeNull: true, hgvsp, ref: 'C', alt: 'T', isMane: true, ...over },
  structure: { structure: tp53 }, predictions: [], gnomad: { 'v4.1': { ac: 5, af: 0.00001 } },
}, { lang }).supported.find((c) => c.code.startsWith('PVS1'));
check('panneau : PVS1 coché, avec la distance', [panel('p.(Arg196Ter)', 'fr').conditional,
  panel('p.(Arg196Ter)', 'fr').fact],
[false, 'variation non-sens, NMD prédit (stop à 512 nt en amont de la dernière jonction)']);
check('panneau : force abaissée', panel('p.(His380Ter)', 'fr').code, 'PVS1_Moderate');
check('panneau : part perdue', panel('p.(His380Ter)', 'fr').fact,
  'variation non-sens, NMD non prédit (stop dans le dernier exon), 3,6 % de la protéine touchés');
check('EN', panel('p.(His380Ter)', 'en').fact.endsWith('3.6% of the protein affected'), true);
check('transcrit non MANE signalé', panel('p.(Arg196Ter)', 'fr', { isMane: false, maneTranscript: 'NM_X.1' })
  .caveat.some((c) => c.includes('NM_X.1')), true);
check('structure en désaccord : rien n’en est tiré', buildAcmg({
  variant: { varType: 'nonsense', varTypeNull: true, hgvsp: 'p.(Arg196Ter)' },
  structure: { structure: tp53, mismatch: { expected: 'exon 6', got: 'exon 7' } }, predictions: [],
}, { lang: 'fr' }).supported[0].conditional, true);
check('libellés de l’arbre en FR et EN',
  Object.keys(UI.fr).filter((k) => k.startsWith('pvs1')).every((k) => k in UI.en), true);

console.log(`\n${pass} vérifications passées, ${fail} en échec`);
process.exit(fail ? 1 : 0);
