// Arbre de décision PVS1 : la **force** du critère, lue sur la structure du transcrit.
//
// Référentiel ANPGM / Réseau NGS-Diag (NGSDIAG_001 v2), figure 3 p. 18, adaptée
// d'Abou Tayoun et al., Hum Mutat 2018. Ce module parcourt les branches que la géométrie
// du transcrit suffit à trancher — NMD prédit ou non, part de protéine perdue — et
// s'arrête là où il faudrait un jugement : région critique ou non, exon présent ou non
// dans le transcrit pertinent, variants perte de fonction fréquents dans l'exon. Ces
// trois questions sont rendues au biologiste dans les réserves (voir js/acmg.js).
//
// Aucun accès au DOM ni au réseau : testé sous Node (tools/test-pvs1.mjs).

/** Un stop à moins de 50 nt en amont de la dernière jonction échappe au NMD (p. 19). */
export const NMD_NT = 50;

/** Part de protéine perdue qui sépare PVS1_fort de PVS1_moyen sans NMD (figure 3). */
export const LARGE_LOSS = 0.1;

/** Seuils d'intolérance à la perte de fonction (p. 17-18), écrits pour gnomAD v2. */
export const PLI_MIN = 0.9;
export const LOEUF_MAX = 0.35;

const SPLICE = ['splice_donor', 'splice_acceptor'];

/** Position dans le transcrit (1 = première base) d'une position génomique exonique. */
function txPos(st, g) {
  let before = 0;
  for (const e of st.exons) {
    if (g >= e.start && g <= e.end) {
      return before + (st.strand === 1 ? g - e.start : e.end - g) + 1;
    }
    before += e.length;
  }
  return null;
}

/**
 * Repères du transcrit : début du CDS, dernière jonction, longueur de la protéine.
 *
 * `null` si le CDS n'est pas un multiple de trois (transcrit incomplet, décalage
 * programmé) : les positions d'acides aminés n'y correspondent plus aux codons.
 */
export function layout(st) {
  if (!st || !st.coding || !st.exons.length) return null;
  const atg = txPos(st, st.strand === 1 ? st.cdsStart : st.cdsEnd);
  const stop = txPos(st, st.strand === 1 ? st.cdsEnd : st.cdsStart);
  if (!atg || !stop || (stop - atg + 1) % 3 !== 0) return null;
  const length = st.exons.reduce((a, e) => a + e.length, 0);
  return {
    atg,
    // Dernière base de l'avant-dernier exon ; 0 sur un transcrit à exon unique.
    lastJunction: length - st.exons[st.exons.length - 1].length,
    residues: (stop - atg + 1) / 3 - 1,
  };
}

/**
 * Premier acide aminé changé et codon du nouveau stop, lus sur la nomenclature p.
 *
 * HGVS compte le stop d'un décalage à partir du premier acide aminé changé, lui-même
 * numéroté 1 : p.Arg97ProfsTer23 s'arrête au codon 119. `stop` est `null` quand la
 * nomenclature ne le donne pas (`fs` seul, `fsTer?`).
 */
export function prematureStop(hgvsp) {
  const s = String(hgvsp || '').split(':').pop().replace(/^p\./, '').replace(/[()]/g, '');
  const m = s.match(/^[A-Z][a-z]{2}(\d+)/);
  if (!m) return null;
  const from = Number(m[1]);
  if (/fs/.test(s)) {
    const n = s.match(/fs(?:Ter|\*)(\d+)/);
    return { from, stop: n ? from + Number(n[1]) - 1 : null };
  }
  // Insertion en phase portant un stop : il suit les acides aminés insérés avant lui.
  const ins = s.match(/(delins|ins)((?:[A-Z][a-z]{2})*?)(?:Ter|\*)/);
  if (ins) {
    const first = ins[1] === 'ins' ? from + 1 : from;
    return { from: first, stop: first + ins[2].length / 3 };
  }
  return /(?:Ter|\*)$/.test(s) ? { from, stop: from } : null;
}

/** Sans NMD, la force suit la part de protéine perdue. */
function withoutNmd(reason, removed, extra = {}) {
  return {
    code: removed > LARGE_LOSS ? 'PVS1_Strong' : 'PVS1_Moderate',
    nmd: false,
    reason,
    removed,
    ...extra,
  };
}

/** Non-sens et décalage du cadre : la place du nouveau stop tranche. */
function truncation(st, lay, variant) {
  const ptc = prematureStop(variant.hgvsp);
  if (!ptc || ptc.from > lay.residues) return null;
  const removed = (lay.residues - ptc.from + 1) / lay.residues;
  if (st.exons.length === 1) return withoutNmd('singleExon', removed);

  const firstChanged = lay.atg - 1 + 3 * ptc.from;
  if (firstChanged > lay.lastJunction) return withoutNmd('lastExon', removed);

  // Un indel en amont de la jonction la déplace d'autant dans le transcrit muté, où le
  // stop est compté.
  const shift = String(variant.alt || '').length - String(variant.ref || '').length;
  const junction = lay.lastJunction + shift;
  if (ptc.stop === null) {
    // Stop inconnu, mais forcément en aval du premier acide aminé changé.
    return junction - firstChanged < NMD_NT
      ? withoutNmd('nearJunction', removed, { distance: null }) : null;
  }
  const distance = junction - (lay.atg - 1 + 3 * ptc.stop);
  if (distance < 0) return withoutNmd('lastExon', removed);
  if (distance < NMD_NT) return withoutNmd('nearJunction', removed, { distance });
  return { code: 'PVS1', nmd: true, reason: 'stop', distance, removed };
}

/**
 * Site canonique d'épissage : la phase du saut d'exon, puis la place qui reste au stop.
 *
 * Hors phase, le nouveau stop n'est pas localisé — il faudrait la séquence. Il l'est
 * pourtant assez quand il reste moins de 50 nt avant la dernière jonction : où qu'il
 * tombe, il échappe au NMD. Sinon le NMD est **supposé**, et `assumed` le dit.
 */
function spliceLoss(st, lay, skip) {
  if (!skip) return null;
  if (!skip.coding) return { code: null, reason: 'noncoding' };
  if (skip.carries.length) return { code: null, reason: 'carries' };
  if (skip.inFrame) return withoutNmd('inFrame', skip.residues / lay.residues);

  const lastSkipped = Math.max(...skip.exons);
  const left = st.exons.slice(lastSkipped, -1).reduce((a, e) => a + e.length, 0);
  if (left < NMD_NT) {
    const before = st.exons.slice(0, Math.min(...skip.exons) - 1)
      .reduce((a, e) => a + e.length, 0);
    // Le premier exon codant commence avant l'ATG : la perte part alors du codon 1.
    const from = Math.max(1, Math.ceil((before + 1 - (lay.atg - 1)) / 3));
    return withoutNmd('skipNearEnd', (lay.residues - from + 1) / lay.residues);
  }
  return { code: 'PVS1', nmd: true, reason: 'skip', assumed: true };
}

/**
 * Force de PVS1 pour une variation nulle.
 *
 * @param {object} variant  { varType, hgvsp, ref, alt }
 * @param {object|null} st  structure du transcrit (`exonsFromUcsc`)
 * @param {object|null} skip  sortie de `exonSkipping`
 * @returns {object|null} `null` si l'arbre ne peut pas être parcouru (structure ou
 *   nomenclature manquante) ; sinon { code, nmd, reason, removed, distance, assumed },
 *   où `code` est `null` quand la géométrie dit que l'arbre ne s'applique pas tel quel.
 */
export function pvs1Strength(variant, st, skip) {
  const lay = layout(st);
  if (!lay || !variant) return null;
  return SPLICE.includes(variant.varType)
    ? spliceLoss(st, lay, skip)
    : truncation(st, lay, variant);
}

/**
 * Contrainte du gène : intolérant à la perte de fonction au sens du référentiel ?
 * L'un **ou** l'autre des deux seuils suffit, comme le texte les présente.
 */
export function lofIntolerant({ pli, loeuf }) {
  return (pli !== null && pli >= PLI_MIN) || (loeuf !== null && loeuf < LOEUF_MAX);
}
