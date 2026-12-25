// Export DEFGEN : le fichier CSV que MobiDetails propose sur la fiche d'une variation,
// construit ici sur les données déjà affichées — sans clé, sans appel réseau, et pour
// une variation que MobiDetails ne connaît pas encore.
//
// Colonnes, ordre, vocabulaire et champs laissés vides suivent l'export de MobiDetails
// (route `/defgen`) : un fichier venu d'ici s'importe comme un fichier venu de là-bas.
// Aucun accès au DOM : ce module est testé sous Node (tools/test-defgen.mjs).

export const DEFGEN_COLUMNS = [
  'GENE', 'VARIANT', 'A_ENREGISTRER', 'ETAT', 'RESULTAT', 'VARIANT_P', 'VARIANT_C',
  'ENST', 'NM', 'POSITION_GENOMIQUE', 'CLASSESUR5', 'CLASSESUR3', 'COSMIC', 'RS',
  'REFERENCES', 'CONSEQUENCES', 'COMMENTAIRE', 'CHROMOSOME', 'GENOME_REFERENCE',
  'NOMENCLATURE_HGVS', 'LOCALISATION', 'SEQUENCE_REF', 'LOCUS', 'ALLELE1', 'ALLELE2',
];

/** Au-delà, un allèle est remplacé par sa longueur dans le nom du fichier. */
const MAX_ALLELE_IN_NAME = 20;

/** Le changement protéique nu : « p.(Arg175His) » → « Arg175His », « p.? » → « ? ». */
function bareProtein(proteinChange) {
  const s = String(proteinChange || '').trim().replace(/^p\./, '');
  return s.replace(/^\((.*)\)$/, '$1') || null;
}

/**
 * Conséquence dans le vocabulaire de MobiDetails, qui ne décrit que l'effet
 * **protéique** : une variation intronique, d'épissage ou d'UTR y est `unknown`, et une
 * variation sur un transcrit non codant `no protein`.
 */
export function defgenConsequence(v) {
  if (/:n\./.test(v.hgvsc || '')) return 'no protein';
  const p = bareProtein(v.proteinChange);
  if (!p || p === '?') return 'unknown';
  if (v.varType === 'start_lost' || p === 'Met1?') return 'start codon';
  if (/fs/.test(p)) return 'frameshift';
  if (/ext/.test(p)) return 'stop codon';
  if (/=$/.test(p)) return 'silent';
  if (/^Ter\d/.test(p)) return 'stop codon';
  if (/Ter$/.test(p)) return 'nonsense';
  if (/dup$/.test(p)) return 'inframe duplication';
  if (/del/.test(p)) return 'inframe deletion';
  if (/ins/.test(p)) return 'inframe insertion';
  return /^[A-Z][a-z]{2}\d+[A-Z][a-z]{2}$/.test(p) ? 'missense' : 'unknown';
}

/** Première position d'un HGVS génomique : « chr17:g.7675088C>T » → 7675088. */
function genomicStart(hgvs) {
  const m = /:g\.(\d+)/.exec(String(hgvs || ''));
  return m ? Number(m[1]) : null;
}

/**
 * Nomenclature et position génomiques dans l'assemblage demandé, ou `null`.
 *
 * En hg19, seule la nomenclature est convertie et vérifiée (voir `liftGenomicHgvs`,
 * js/variant.js) ; la position VCF s'en déduit par le même décalage. Celui-ci n'est
 * établi que sur la fenêtre contrôlée, soit ±`flank` bases : un indel que l'alignement
 * à gauche porte plus loin, dans une longue répétition, n'est donc pas exporté.
 */
function locus(ctx, genome, flank) {
  const v = ctx.variant;
  if (!v.genomicHgvs || !v.pos) return null;
  if (genome === 'hg38') return { hgvs: v.genomicHgvs, pos: Number(v.pos) };
  const hgvs = ctx.hg19 && ctx.hg19.hgvs;
  const from = genomicStart(v.genomicHgvs);
  const to = genomicStart(hgvs);
  if (!from || !to || Math.abs(Number(v.pos) - from) > flank) return null;
  return { hgvs, pos: Number(v.pos) + to - from };
}

/**
 * Sources que l'export attend encore. Une colonne vide affirme que la donnée n'existe
 * pas : le fichier ne part donc pas tant que l'ENST ou le rsid peuvent encore arriver.
 */
export function defgenPending(ctx, genome) {
  const needed = ['ens'];
  if (!ctx.rsid) needed.push('g4', 'mv');
  if (genome === 'hg19') needed.push('hg19');
  return (ctx.pending || []).filter((k) => needed.includes(k));
}

/** Une valeur ne doit jamais ouvrir une colonne ou une ligne de plus. */
const cell = (x) => String(x === null || x === undefined ? '' : x).replace(/[;\r\n]+/g, ' ').trim();

/**
 * @param {object} ctx     résultat de annotate()
 * @param {string} genome  'hg38' ou 'hg19'
 * @param {number} flank   demi-fenêtre contrôlée entre les assemblages (HG19_FLANK)
 * @returns {{name: string, content: string, row: object}|null}  `null` quand la
 *          variation n'a pas de nomenclature c. ou pas de position sûre.
 */
export function buildDefgen(ctx, genome = 'hg38', flank = 10) {
  const v = ctx && ctx.variant;
  if (!v || !v.hgvsc || !v.transcript) return null;
  const g = locus(ctx, genome, flank);
  if (!g) return null;

  const chr = `chr${String(v.chr).replace(/^chr/i, '')}`;
  const cPart = v.hgvsc.split(':').slice(1).join(':');
  const coding = !cPart.startsWith('n.');
  // Un ENST qui n'est pas l'équivalent du transcrit retenu ne s'écrit pas en face de
  // son NM : la nomenclature c. du fichier ne compterait pas depuis le même départ.
  const ens = ctx.ensembl && ctx.ensembl.matched !== 'other' ? ctx.ensembl.transcript : null;

  const row = {
    GENE: v.gene,
    VARIANT: v.hgvsc,
    VARIANT_P: coding ? `p.(${bareProtein(v.proteinChange) || '?'})` : '',
    VARIANT_C: cPart,
    ENST: ens ? String(ens).split('.')[0] : '',
    NM: v.transcript,
    POSITION_GENOMIQUE: g.pos,
    RS: ctx.rsid,
    CONSEQUENCES: defgenConsequence(v),
    CHROMOSOME: chr,
    GENOME_REFERENCE: genome,
    NOMENCLATURE_HGVS: g.hgvs,
    // « 5-6 » quand la variation enjambe deux exons : MobiDetails donne le premier.
    LOCALISATION: v.loc && v.locNum ? `${v.loc} ${String(v.locNum).split('-')[0]}` : '',
  };

  const allele = (a) => {
    const s = String(a || '');
    return s.length > MAX_ALLELE_IN_NAME ? `${s.length}pb` : s;
  };
  return {
    name: `${genome}-${chr.slice(3)}-${g.pos}${allele(v.ref)}-${allele(v.alt)}.csv`,
    content: [DEFGEN_COLUMNS, DEFGEN_COLUMNS.map((c) => cell(row[c]))]
      .map((line) => `${line.join(';')}\r\n`).join(''),
    row,
  };
}
