#!/usr/bin/env node
// Tests du lien vers ExonPrimer batch, sans réseau.
//
//   node tools/test-links.mjs

import { buildLinks, exonprimerUrl } from '../js/links.js';

let pass = 0;
let fail = 0;

function check(name, actual, expected) {
  if (actual === expected) { pass++; return; }
  fail++;
  console.log(`✗ ${name}`);
  console.log(`  attendu : ${JSON.stringify(expected)}`);
  console.log(`  obtenu  : ${JSON.stringify(actual)}`);
}

const BASE = 'https://jimouse.github.io/exonprimer-batch/';
const TP53 = {
  gene: 'TP53', transcript: 'NM_000546.6', isMane: true, hgvsc: 'NM_000546.6:c.524G>A',
  genomicHgvs: 'chr17:g.7675088C>T',
};
const url = (over = {}) => exonprimerUrl({ variant: { ...TP53, ...over } });

check('MANE Select : nomenclature c.', url(), `${BASE}?v=NM_000546.6%3Ac.524G%3EA`);
check('intron : le + est encodé', url({ hgvsc: 'NM_000546.6:c.375+5G>A' }),
  `${BASE}?v=NM_000546.6%3Ac.375%2B5G%3EA`);
check('autre transcrit : position génomique',
  url({ isMane: false, transcript: 'NM_001126115.2', hgvsc: 'NM_001126115.2:c.128G>A' }),
  `${BASE}?v=TP53%3Ag.7675088C%3ET`);
check('5′UTR : position génomique',
  url({ hgvsc: 'NM_000546.6:c.-10C>T', genomicHgvs: 'chr17:g.7676604G>A' }),
  `${BASE}?v=TP53%3Ag.7676604G%3EA`);
check('3′UTR : position génomique',
  url({ hgvsc: 'NM_000546.6:c.*5C>T', genomicHgvs: 'chr17:g.7669604G>A' }),
  `${BASE}?v=TP53%3Ag.7669604G%3EA`);
check('nomenclature c. absente', url({ hgvsc: null }), `${BASE}?v=TP53%3Ag.7675088C%3ET`);
check('ni c. ni g. : page du gène', url({ hgvsc: null, genomicHgvs: null }), `${BASE}?v=TP53`);
check('rien de connu : page d’accueil', exonprimerUrl({ variant: {} }), BASE);
check('le bouton porte ce lien',
  buildLinks({ variant: TP53, gene: {} }).find((l) => l.id === 'exonprimer').url, url());

console.log(`\n${pass} vérifications passées, ${fail} en échec`);
process.exit(fail ? 1 : 0);
