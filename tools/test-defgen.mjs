#!/usr/bin/env node
// Tests de l'export DEFGEN, sans réseau : la ligne est comparée, caractère pour
// caractère, à celle que le gabarit de MobiDetails écrit pour la même variation.
//
//   node tools/test-defgen.mjs

import { buildDefgen, defgenConsequence, defgenPending, DEFGEN_COLUMNS } from '../js/defgen.js';
import { UI } from '../js/i18n.js';

let pass = 0;
let fail = 0;

function check(name, actual, expected) {
  if (actual === expected) { pass++; return; }
  fail++;
  console.log(`✗ ${name}`);
  console.log(`  attendu : ${JSON.stringify(expected)}`);
  console.log(`  obtenu  : ${JSON.stringify(actual)}`);
}

/** USH2A c.2276G>T : la variation d'exemple du jeu de tests de MobiDetails. */
function ctx(variant = {}, over = {}) {
  return {
    variant: {
      gene: 'USH2A', transcript: 'NM_206933.4', hgvsc: 'NM_206933.4:c.2276G>T',
      proteinChange: 'p.(Cys759Phe)', varType: 'missense',
      chr: '1', pos: 216247118, ref: 'C', alt: 'A', genomicHgvs: 'chr1:g.216247118C>A',
      loc: 'exon', locNum: '13', locField: '13/72', ...variant,
    },
    ensembl: { transcript: 'ENST00000307340.8', matched: 'mane' },
    hg19: { hgvs: 'chr1:g.216420460C>A', reason: null },
    rsid: 'rs80338902', pending: [], ...over,
  };
}

const HEADER = 'GENE;VARIANT;A_ENREGISTRER;ETAT;RESULTAT;VARIANT_P;VARIANT_C;ENST;NM;'
  + 'POSITION_GENOMIQUE;CLASSESUR5;CLASSESUR3;COSMIC;RS;REFERENCES;CONSEQUENCES;COMMENTAIRE;'
  + 'CHROMOSOME;GENOME_REFERENCE;NOMENCLATURE_HGVS;LOCALISATION;SEQUENCE_REF;LOCUS;ALLELE1;ALLELE2\r\n';

/* — Le fichier entier, dans les deux assemblages — */
check('hg38 : fichier identique au gabarit MobiDetails', buildDefgen(ctx(), 'hg38').content,
  `${HEADER}USH2A;NM_206933.4:c.2276G>T;;;;p.(Cys759Phe);c.2276G>T;ENST00000307340;NM_206933.4;`
  + '216247118;;;;rs80338902;;missense;;chr1;hg38;chr1:g.216247118C>A;exon 13;;;;\r\n');
check('hg19 : fichier identique au gabarit MobiDetails', buildDefgen(ctx(), 'hg19').content,
  `${HEADER}USH2A;NM_206933.4:c.2276G>T;;;;p.(Cys759Phe);c.2276G>T;ENST00000307340;NM_206933.4;`
  + '216420460;;;;rs80338902;;missense;;chr1;hg19;chr1:g.216420460C>A;exon 13;;;;\r\n');
check('nom du fichier hg38', buildDefgen(ctx(), 'hg38').name, 'hg38-1-216247118C-A.csv');
check('nom du fichier hg19', buildDefgen(ctx(), 'hg19').name, 'hg19-1-216420460C-A.csv');
check('25 colonnes', DEFGEN_COLUMNS.length, 25);

/* — Champs manquants : la colonne reste, vide — */
const bare = buildDefgen(ctx({ loc: null, locNum: null }, { rsid: null, ensembl: null })).content.split('\r\n')[1];
check('champs manquants : toujours 25 colonnes', bare.split(';').length, 25);
check('champs manquants : ni « null » ni « undefined »', /null|undefined/.test(bare), false);
check('ENST d’un autre transcrit : non exporté',
  buildDefgen(ctx({}, { ensembl: { transcript: 'ENST00000366943.6', matched: 'other' } })).row.ENST, '');
check('un séparateur dans une valeur n’ouvre pas de colonne',
  buildDefgen(ctx({ gene: 'A;B\r\nC' })).content.split('\r\n')[1].split(';').length, 25);

/* — Pas de fichier plutôt qu'un fichier faux — */
check('sans nomenclature c. : pas de fichier', buildDefgen(ctx({ hgvsc: null })), null);
check('hg19 non vérifié : pas de fichier hg19',
  buildDefgen(ctx({}, { hg19: { hgvs: null, reason: 'refDiffers' } }), 'hg19'), null);
check('hg19 non vérifié : le fichier hg38 reste disponible',
  Boolean(buildDefgen(ctx({}, { hg19: { hgvs: null, reason: 'refDiffers' } }), 'hg38')), true);

/* — Indel : la position est celle du VCF, le g. celui de la nomenclature — */
const f508 = {
  gene: 'CFTR', transcript: 'NM_000492.4', hgvsc: 'NM_000492.4:c.1521_1523del',
  proteinChange: 'p.(Phe508del)', varType: 'inframe', chr: '7', pos: 117559590, ref: 'ATCT', alt: 'A',
  genomicHgvs: 'chr7:g.117559592_117559594del', loc: 'exon', locNum: '11',
};
const lifted = { hg19: { hgvs: 'chr7:g.117199646_117199648del', reason: null } };
check('indel hg19 : position VCF décalée d’autant', buildDefgen(ctx(f508, lifted), 'hg19').row.POSITION_GENOMIQUE, 117199644);
check('indel hg19 : nom du fichier', buildDefgen(ctx(f508, lifted), 'hg19').name, 'hg19-7-117199644ATCT-A.csv');
check('indel aligné hors de la fenêtre contrôlée : pas de fichier hg19',
  buildDefgen(ctx({ ...f508, pos: 117559560 }, lifted), 'hg19'), null);
check('grand allèle : le nom du fichier reste court',
  buildDefgen(ctx({ ...f508, ref: 'A'.repeat(300) })).name, 'hg38-7-117559590300pb-A.csv');
check('variation sur deux exons : le premier', buildDefgen(ctx({ locNum: '5-6' })).row.LOCALISATION, 'exon 5');

/* — Protéine et conséquence, dans le vocabulaire de MobiDetails — */
for (const [p, varType, expected] of [
  ['p.(Arg175His)', 'missense', 'missense'],
  ['p.(Arg213Ter)', 'nonsense', 'nonsense'],
  ['p.(Lys120ArgfsTer3)', 'frameshift', 'frameshift'],
  ['p.(Lys120fs)', 'frameshift', 'frameshift'],
  ['p.(Thr125=)', 'synonymous', 'silent'],
  ['p.(Ter394=)', 'synonymous', 'silent'],
  ['p.(Met1?)', 'start_lost', 'start codon'],
  ['p.(Met1Val)', 'start_lost', 'start codon'],
  ['p.(Ter394TrpextTer9)', 'stop_lost', 'stop codon'],
  ['p.(Phe508del)', 'inframe', 'inframe deletion'],
  ['p.(Lys10_Leu12delinsAsn)', 'inframe', 'inframe deletion'],
  ['p.(Ala767_Val769dup)', 'inframe', 'inframe duplication'],
  ['p.(His773_Val774insAsn)', 'inframe', 'inframe insertion'],
  ['p.?', 'intronic', 'unknown'],
  [null, 'splice_donor', 'unknown'],
]) {
  check(`conséquence ${p}`, defgenConsequence(ctx({ proteinChange: p, varType }).variant), expected);
}
const intronic = buildDefgen(ctx({
  hgvsc: 'NM_206933.4:c.651+1G>A', proteinChange: null, varType: 'splice_donor', loc: 'intron', locNum: '3',
})).row;
check('intronique : p.(?)', intronic.VARIANT_P, 'p.(?)');
check('intronique : localisation', intronic.LOCALISATION, 'intron 3');
const nr = buildDefgen(ctx({ transcript: 'NR_003137.3', hgvsc: 'NR_003137.3:n.64_65insT', proteinChange: null })).row;
check('non codant : préfixe n.', nr.VARIANT_C, 'n.64_65insT');
check('non codant : pas de protéine', `${nr.VARIANT_P}|${nr.CONSEQUENCES}`, '|no protein');

/* — Attente : aucun fichier tant qu'une colonne peut encore se remplir — */
const waits = (genome, pending, rsid) => defgenPending(ctx({}, { pending, rsid }), genome).join();
check('attend l’ENST', waits('hg38', ['ens', 'splice'], 'rs1'), 'ens');
check('rsid connu : gnomAD et MyVariant ne retiennent rien', waits('hg38', ['g4', 'mv'], 'rs1'), '');
check('rsid inconnu : les deux sont attendus', waits('hg38', ['g4', 'mv'], null), 'g4,mv');
check('hg19 n’est attendu que pour hg19', `${waits('hg38', ['hg19'], 'rs1')}|${waits('hg19', ['hg19'], 'rs1')}`, '|hg19');

check('libellés FR et EN', ['defgenExport', 'defgenTitle', 'defgenNone']
  .every((k) => UI.fr[k] && UI.en[k]), true);

console.log(`\n${pass} vérifications passées, ${fail} en échec`);
process.exit(fail ? 1 : 0);
