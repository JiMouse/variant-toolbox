// Critères ACMG/AMP que les chiffres déjà récupérés **étayent** — et, tout autant,
// ceux qu'aucun chiffre d'ici ne peut étayer.
//
// Trois principes, dont dépend tout le reste du fichier :
//
// 1. **Aucune classe n'est calculée.** Pondérer des critères demande la spécification
//    du gène (VCEP ClinGen quand il en existe une), le mécanisme de la maladie et
//    souvent le contexte du patient : rien de cela n'est ici. La classe reste celle
//    que le biologiste pose dans le formulaire, et ce module ne fait que lui rendre
//    les critères avec le chiffre qui les porte.
// 2. **Un critère n'est posé que si la source a répondu.** Une variation « absente de
//    gnomAD » parce que gnomAD n'a pas répondu, c'est PM2 posé sur une panne : chaque
//    règle vérifie donc que sa source a parlé (`pending`) et qu'elle n'a pas échoué
//    (`errors`). Tant qu'elle est en vol, le critère n'existe pas encore — il ne vaut
//    pas « non rempli ».
// 3. **Chaque critère porte sa réserve.** Les critères sont presque tous
//    conditionnels : PM1 veut un point chaud *sans* variation bénigne, BA1 une
//    population précise, PVS1 un mécanisme de perte de fonction établi. La réserve est
//    rendue avec le critère, jamais implicite.
//
// PP5 et BP6 ne sont volontairement jamais posés : ClinGen les a retirés en 2018
// (Biesecker & Harrison, Genet Med) parce qu'ils reclassent ClinVar avec ClinVar. La
// soumission ClinVar se lit à sa ligne, dans les chiffres.

import { TOL } from './annotate.js';
import { predictionVerdict, formatFreq, varTypeLabel } from './comment.js';
import { t } from './i18n.js';
import { lofIntolerant, pvs1Strength } from './pvs1.js';
import { decimal, isNum } from './util.js';

/**
 * Seuils de fréquence.
 *
 * 5 % est le seuil de BA1 dans l'article de 2015, et il est autonome : au-dessus, la
 * variation est bénigne sans autre argument. 1 % n'est en revanche **pas** un seuil
 * ACMG : BS1 demande « une fréquence plus élevée que ne l'explique la maladie », donc
 * un calcul par maladie (prévalence, pénétrance, hétérogénéité, part allélique). 1 %
 * est la convention la plus répandue à défaut de ce calcul — d'où la réserve attachée
 * au critère, qui dit que le seuil est à trancher sur la maladie.
 */
export const BA1_AF = 0.05;
export const BS1_AF = 0.01;

/** Types de variation dont la nomenclature protéique dit une perte de longueur (PM4). */
const LENGTH_TYPES = ['inframe', 'stop_lost'];

/** Types où une variation peut être silencieuse au sens de BP7. */
const SILENT_TYPES = ['synonymous', 'intronic'];

/** Types où un domaine protéique est un argument (PM1). */
const DOMAIN_TYPES = ['missense', 'inframe'];

/**
 * Types que les prédicteurs de pathogénicité savent noter.
 *
 * SIFT, PolyPhen-2, REVEL, MetaLR et AlphaMissense ne notent **que** le changement
 * d'acide aminé : sur un non-sens, un frameshift ou une variation intronique ils
 * rendent « n.a. », et la rubrique des prédictions du référentiel ne s'applique pas
 * telle quelle. CADD et SpliceAI, eux, notent tous les types — c'est pourquoi la
 * phrase rendue dit toujours quels outils ont réellement noté la variation.
 */
const PREDICTED_TYPES = ['missense', 'inframe'];

/** Liste vide d'un côté du verdict : « — » plutôt qu'un blanc. */
const NONE = '—';

/**
 * Localisation en clair — « exon 50/58 », « intron 22/26 ».
 * `locField` porte déjà « 50/58 » quand le total est connu, « 50 » sinon.
 */
function locLabel(v, lang) {
  if (!v.loc) return null;
  const n = v.locField || v.locNum;
  return n ? `${t(lang, v.loc)} ${n}` : t(lang, v.loc);
}

/**
 * Clause de saut d'exon ajoutée à PVS1 — l'entrée même de son arbre de décision :
 * un saut en phase et un saut qui décale le cadre n'ont pas la même force.
 *
 * Le détail complet (côté du site, bases codantes, codon d'initiation emporté) est
 * rendu sous « Structure exonique » ; ici on n'en garde que la phase.
 */
function skipClause(skip, lang) {
  if (!skip || !skip.coding) return null;
  // Libellé propre à cette clause plutôt que `skipExonOne`/`skipExonMany` : ici l'exon
  // suit un « saut », et « saut de l'exon 5 » comme « saut des exons 5, 6 » demandent
  // que la préposition soit dans le libellé — sans quoi le pluriel ne s'accorde pas.
  const ex = t(lang, skip.exons.length === 1 ? 'acmgSkipOfOne' : 'acmgSkipOfMany',
    { n: skip.exons[0], list: skip.exons.join(', ') });
  if (skip.carries.length) {
    return t(lang, 'acmgSkipCarries', {
      ex,
      what: skip.carries
        .map((c) => t(lang, c === 'start' ? 'skipAtg' : 'skipStopCodon'))
        .join(t(lang, 'skipAnd')),
    });
  }
  return t(lang, skip.inFrame ? 'acmgSkipInFrame' : 'acmgSkipOutFrame', { ex });
}

/**
 * Transmission récessive parmi les phénotypes du gène — ce que BS2 exige pour lire un
 * homozygote de gnomAD comme un argument bénin.
 *
 * Sur une maladie dominante, un hétérozygote de gnomAD ne dit presque rien (pénétrance,
 * âge de début) ; un **homozygote** sur une maladie récessive, lui, est l'observation
 * que BS2 décrit. Le mode de transmission vient d'OMIM ou de Monarch (voir
 * `buildPhenotypes`) ; une maladie qui en a plusieurs compte si l'un d'eux est récessif.
 */
function recessive(phenotypes) {
  const list = (phenotypes && phenotypes.phenotypes) || [];
  return list.some((p) => (p.inheritances || [p.inheritance]).some((c) => c === 'AR' || c === 'XLR'));
}

/**
 * La rubrique « Prédictions bio-informatiques » du plan ANPGM, calculée.
 *
 * C'est la seule rubrique du plan que l'application peut remplir elle-même, puisque
 * les outils sont interrogés à chaque analyse. Elle n'a donc pas de case à cocher mais
 * une phrase, et cette phrase dit trois choses dans l'ordre : si les prédicteurs de
 * pathogénicité s'appliquent à ce type de variation, ce que disent ceux qui l'ont
 * notée, et quel critère en est tiré — ou qu'aucun ne l'est.
 *
 * `null` tant que MyVariant ou SpliceAI n'ont pas répondu : l'encart affiche alors
 * l'attente, et non un verdict qui pourrait encore changer de camp.
 */
function predictionsLine(ctx, v, supported, lang, answered) {
  if (!answered('mv') || !answered('splice')) return null;

  const parts = [];
  // Le type n'est pas toujours connu (repli dégradé) : on ne dit alors rien de
  // l'applicabilité, plutôt que d'affirmer qu'elle manque.
  if (v.varType && !PREDICTED_TYPES.includes(v.varType)) {
    parts.push(t(lang, 'acmgPredNA', { type: varTypeLabel(v, lang) }));
  }

  const verdict = predictionVerdict(ctx.predictions || []);
  if (!verdict.any) {
    parts.push(t(lang, 'acmgPredNoTool'));
  } else if (verdict.kind === 'pathogenic') {
    parts.push(t(lang, 'acmgPredDel', { list: verdict.del.join(', ') }));
  } else if (verdict.kind === 'benign') {
    parts.push(t(lang, 'acmgPredTol', { list: verdict.tol.join(', ') }));
  } else if (verdict.del.length + verdict.tol.length === 1) {
    // Un seul outil ne fait pas une direction : c'est le garde-fou
    // MIN_TOOLS_FOR_DIRECTION (js/comment.js), et « discordant (délétère : —) » le
    // dirait mal. Cas réel : p.Phe508del, que seul SpliceAI note.
    const only = verdict.del[0] || verdict.tol[0];
    parts.push(t(lang, 'acmgPredSingle', {
      tool: only, verdict: t(lang, verdict.del.length ? 'del' : 'tol'),
    }));
  } else {
    parts.push(t(lang, 'acmgPredDiscordant', {
      del: verdict.del.join(', ') || NONE, tol: verdict.tol.join(', ') || NONE,
    }));
  }

  const posted = supported.find((c) => c.code === 'PP3' || c.code === 'BP4');
  if (!posted) parts.push(t(lang, 'acmgPredNoCriterion'));
  // PP3 conditionnel : PVS1 est proposé sur la même variation (voir `CLASHES`).
  else if (posted.conditional) parts.push(t(lang, 'acmgPredHeld', { code: posted.code }));
  else parts.push(t(lang, 'acmgPredPosted', { code: posted.code }));
  return parts.join(' ');
}

/** Pourcentage à une décimale : autour de 10 %, l'entier cacherait de quel côté on est. */
function pct(x, lang) {
  return `${decimal((x * 100).toFixed(1), lang)}${lang === 'fr' ? ' ' : ''}%`;
}

/** Le résultat de l'arbre en une clause, à la suite du type et de la localisation. */
function treeClause(tree, lang) {
  if (!tree || !tree.code) return null;
  if (tree.nmd) {
    return tree.assumed
      ? t(lang, 'pvs1NmdAssumed')
      : t(lang, 'pvs1NmdStop', { n: tree.distance });
  }
  const why = {
    singleExon: () => t(lang, 'pvs1WhySingleExon'),
    lastExon: () => t(lang, 'pvs1WhyLastExon'),
    nearJunction: () => (tree.distance === null
      ? t(lang, 'pvs1WhyNearUnknown') : t(lang, 'pvs1WhyNear', { n: tree.distance })),
    inFrame: () => t(lang, 'pvs1WhyInFrame'),
    skipNearEnd: () => t(lang, 'pvs1WhySkipNearEnd'),
  }[tree.reason]();
  return t(lang, 'pvs1NoNmd', { why, p: pct(tree.removed, lang) });
}

/**
 * Le mécanisme de perte de fonction : la condition d'emploi de PVS1 (ANPGM p. 17-18).
 *
 * pLI et LOEUF sont rendus comme un **indice**, jamais comme un verdict : sous les
 * seuils, ils n'écartent rien. TP53 lui-même n'atteint ni l'un ni l'autre dans gnomAD
 * v2.1.1 (0,532 et 0,469), et un gène de maladie récessive n'a pas de raison de le faire.
 */
function mechanismNote(constraint, lang) {
  const base = t(lang, 'acmgNotePVS1');
  if (!constraint || (constraint.pli === null && constraint.loeuf === null)) return base;
  const n = (x) => (x === null ? 'n.a.' : decimal(x.toFixed(3), lang));
  return `${base} ${t(lang, lofIntolerant(constraint) ? 'pvs1Intolerant' : 'pvs1Tolerant', {
    pli: n(constraint.pli), loeuf: n(constraint.loeuf),
  })}`;
}

/** Les questions de l'arbre que la géométrie ne tranche pas, selon la branche atteinte. */
function treeNotes(tree, v, lang) {
  const notes = [];
  if (!tree) notes.push(t(lang, 'pvs1Unknown'));
  else if (tree.reason === 'noncoding') notes.push(t(lang, 'pvs1Noncoding'));
  else if (tree.reason === 'carries') notes.push(t(lang, 'pvs1Carries'));
  else if (tree.nmd) notes.push(t(lang, 'pvs1AskTranscript'));
  else {
    if (tree.code === 'PVS1_Moderate') notes.push(t(lang, 'pvs1AskCritical'));
    notes.push(t(lang, 'pvs1AskRegion'));
  }
  if (tree && tree.assumed) notes.push(t(lang, 'pvs1AskStop'));
  if (v.varType === 'splice_donor' || v.varType === 'splice_acceptor') {
    notes.push(t(lang, 'pvs1AskCryptic'));
  }
  if (!v.isMane && v.maneTranscript) notes.push(t(lang, 'pvs1NotMane', { mane: v.maneTranscript }));
  return notes;
}

/**
 * Un critère : le code, le fait qui le porte, la ou les réserves qui restent.
 *
 * `conditional` sépare deux choses que l'affichage ne doit surtout pas confondre. Un
 * critère **étayé** l'est par un chiffre qui suffit à le poser — BA1 au-delà de 5 %
 * est autonome dans l'article de 2015, PM4 se lit sur la nomenclature. Un critère
 * **conditionnel** repose sur un chiffre qui ne vaut qu'une fois rapporté à la
 * maladie, et le rapporter demande ce que ce module n'a pas.
 *
 * Le cas qui a imposé la distinction : CFTR p.Phe508del, variation de classe 5 la plus
 * fréquente de la mucoviscidose, affiche 1,19 % d'allèles et 58 homozygotes dans
 * gnomAD v4.1. Au seuil conventionnel de 1 %, BS1 se déclenche ; et les homozygotes
 * sont des patients, non des témoins. Annoncer « BS1 BS2 étayés » sur cette
 * variation-là serait une faute, alors que montrer les deux chiffres sous la bonne
 * étiquette reste utile : c'est la fréquence de porteurs de la maladie qu'ils
 * mesurent.
 */
function crit(code, fact, caveat = null, conditional = false) {
  return { code, fact, caveat, conditional };
}

/**
 * Critères étayés par les chiffres de `ctx`, dans l'ordre de l'article de 2015
 * (pathogènes du plus fort au plus faible, puis bénins).
 *
 * @param {object} ctx  résultat de annotate()
 * @param {object} opts { lang, gnomadVersion, skip } — `skip` est la sortie de
 *   `exonSkipping` (js/structure.js), déjà calculée pour le schéma du transcrit.
 * @returns {{supported: Array, waiting: string[]}}
 *   `waiting` : les sources dont un critère dépend et qui n'ont pas encore répondu —
 *   l'encart les nomme, pour que la liste ne paraisse pas close.
 */
export function buildAcmg(ctx, { lang = 'fr', gnomadVersion = 'v4.1', skip = null } = {}) {
  const v = (ctx && ctx.variant) || {};
  const pending = (ctx && ctx.pending) || [];
  const errors = (ctx && ctx.errors) || {};
  const answered = (src) => !pending.includes(src);
  const usable = (src) => answered(src) && !errors[src];

  const supported = [];
  const waiting = [];
  /** La source a-t-elle parlé ? Sinon elle est signalée en attente, et rien n'est posé. */
  const needs = (src) => {
    if (answered(src)) return true;
    if (!waiting.includes(src)) waiting.push(src);
    return false;
  };

  /* — PVS1 : variation nulle —
   *
   * La force sort de l'arbre de décision (js/pvs1.js), qui demande la structure du
   * transcrit : elle est attendue, pour qu'un PVS1 affiché ne devienne pas PVS1_Moderate
   * une seconde plus tard. Quand l'arbre ne peut pas être parcouru, PVS1 reste proposé
   * mais **conditionnel** : sa force maximale ne se pose pas par défaut. */
  const pvs1Likely = Boolean(v.varTypeNull) || v.varType === 'start_lost';
  if (v.varTypeNull && needs('struct')) {
    const s = (ctx && ctx.structure) || {};
    // Structure en désaccord avec la normalisation : ses distances ne valent rien.
    const tree = s.mismatch ? null : pvs1Strength(v, s.structure || null, skip);
    const fact = [varTypeLabel(v, lang), locLabel(v, lang), skipClause(skip, lang),
      treeClause(tree, lang)].filter(Boolean).join(', ');
    supported.push(crit((tree && tree.code) || 'PVS1', fact,
      [...treeNotes(tree, v, lang), mechanismNote(ctx.constraint, lang)],
      !(tree && tree.code)));
  } else if (v.varType === 'start_lost') {
    // Codon d'initiation : l'arbre va de « moyen » à « ne s'applique pas » selon les
    // variations pathogènes en amont du Met suivant et les autres transcrits. Aucun de
    // ces deux faits n'est ici, donc rien n'est coché d'avance.
    supported.push(crit('PVS1_Moderate',
      [t(lang, 'acmgWhyStartLost'), locLabel(v, lang)].filter(Boolean).join(', '),
      [t(lang, 'acmgNoteStartLost'), mechanismNote(ctx.constraint, lang)], true));
  }

  /* — PM1 : domaine protéique — */
  if (DOMAIN_TYPES.includes(v.varType) && needs('mv') && ctx.domain) {
    supported.push(crit('PM1', t(lang, 'acmgWhyDomain', { d: ctx.domain }), t(lang, 'acmgNotePM1')));
  }

  /* — PM4 : longueur de la protéine — */
  if (LENGTH_TYPES.includes(v.varType)) {
    supported.push(crit('PM4', varTypeLabel(v, lang),
      t(lang, v.varType === 'inframe' ? 'acmgNotePM4' : 'acmgNoteStopLost')));
  }

  /* — Fréquence : PM2, BA1, BS1, BS2 —
   *
   * PM2 garde son poids « moyen » : le référentiel ANPGM v2 (p. 9) juge prématurée la
   * baisse en « supporting » que propose ClinGen SVI depuis 2020.
   *
   * La version de gnomAD est celle du commentaire : les deux doivent parler du même
   * chiffre. v4.1 vient de gnomAD lui-même, v2.1.1 de MyVariant — d'où deux sources
   * possibles pour la même règle. Sans coordonnées VCF, aucune des deux n'a été
   * interrogée : un « absente de gnomAD » serait alors une pure invention. */
  const freqSrc = gnomadVersion === 'v2.1.1' ? 'mv' : 'g4';
  if (v.ref && v.alt && needs(freqSrc) && usable(freqSrc)) {
    const g = ((ctx && ctx.gnomad) || {})[gnomadVersion] || null;
    const af = g && isNum(g.af) ? Number(g.af) : null;
    const ac = g && isNum(g.ac) ? Number(g.ac) : null;

    if (!g) {
      supported.push(crit('PM2', t(lang, 'acmgWhyAbsent', { v: gnomadVersion }),
        t(lang, 'acmgNotePM2')));
    } else if (ac === 0) {
      supported.push(crit('PM2', t(lang, 'acmgWhyAc0', { v: gnomadVersion }),
        t(lang, 'acmgNotePM2')));
    } else if (af !== null && af >= BA1_AF) {
      supported.push(crit('BA1', t(lang, 'acmgWhyFreq', { f: formatFreq(af, lang), v: gnomadVersion }),
        t(lang, 'acmgNoteBA1')));
    } else if (af !== null && af >= BS1_AF) {
      supported.push(crit('BS1', t(lang, 'acmgWhyFreq', { f: formatFreq(af, lang), v: gnomadVersion }),
        t(lang, 'acmgNoteBS1'), true));
    }

    if (g && isNum(g.hom) && Number(g.hom) > 0 && needs('phenotypes') && recessive(ctx.phenotypes)) {
      supported.push(crit('BS2', t(lang, 'acmgWhyHom', {
        n: decimal(String(g.hom), lang), v: gnomadVersion,
      }), t(lang, 'acmgNoteBS2'), true));
    }
  }

  /* — PP3 / BP4 : prédicteurs —
   *
   * Les deux sources des prédictions sont attendues : SpliceAI arrive souvent après
   * MyVariant, et il peut à lui seul retourner le verdict. Un critère qui s'afficherait
   * puis changerait de camp serait pire que pas de critère.
   *
   * PP3 ne se cumule pas avec PVS1 (ANPGM p. 18 et 21) : sur une variation nulle il est
   * proposé, non coché, pour le cas où le biologiste écarterait PVS1. */
  if (needs('mv') && needs('splice')) {
    const verdict = predictionVerdict(ctx.predictions || []);
    if (verdict.kind === 'pathogenic') {
      supported.push(crit('PP3', t(lang, 'acmgWhyDel', { list: verdict.del.join(', ') }),
        pvs1Likely ? [t(lang, 'acmgNotePP3Held'), t(lang, 'acmgNotePred')] : t(lang, 'acmgNotePred'),
        pvs1Likely));
    } else if (verdict.kind === 'benign') {
      supported.push(crit('BP4', t(lang, 'acmgWhyTol', { list: verdict.tol.join(', ') }),
        t(lang, 'acmgNotePred')));
    }
  }

  /* — BP7 : silencieuse, sans effet d'épissage prédit, sur une base peu conservée —
   *
   * Les trois conditions de l'article, et les trois chiffres sont là. « intronic » vaut
   * déjà au-delà de ±8 pb d'une jonction (SPLICE_INTRON_BP), donc au-delà du ±7 que
   * demande BP7. Une conservation inconnue n'est pas une conservation faible : sans le
   * GERP, le critère n'est pas posé. */
  if (SILENT_TYPES.includes(v.varType) && needs('mv') && needs('splice')) {
    const splice = (ctx.predictions || []).find((p) => p.name === 'SpliceAI');
    const gerp = ((ctx.conservation || {}).gerp) || {};
    if (splice && splice.verdict === TOL && gerp.conserved === false) {
      supported.push(crit('BP7', t(lang, 'acmgWhySilent', {
        type: varTypeLabel(v, lang), s: splice.score, g: gerp.score,
      }), t(lang, 'acmgNoteBP7')));
    }
  }

  return {
    supported,
    waiting,
    // La rubrique des prédictions est calculée après coup : elle dit, entre autres,
    // quel critère a été tiré de ces chiffres (voir `predictionsLine`).
    predictions: predictionsLine(ctx, v, supported, lang, answered),
  };
}

/**
 * Les critères qu'aucun chiffre d'ici ne peut poser — rangés selon le plan du
 * référentiel **ANPGM / Réseau NGS-Diag** (NGSDIAG_001, version 2), et non selon la
 * numérotation de l'article de 2015.
 *
 * C'est le plan dans lequel le compte rendu se rédige en France : la fréquence chez
 * les patients, les critères cliniques, la co-occurrence, la ségrégation, la longueur
 * de la protéine, le type et le contexte, la localisation, les prédictions, les données
 * fonctionnelles. Ranger les cases à cocher dans cet ordre-là, c'est les relire dans
 * l'ordre où le dossier se constitue, plutôt que dans celui d'une table de codes.
 *
 * Les prédictions bio-informatiques y gardent leur place sans aucune case : elles sont
 * déjà étayées plus haut, par les outils que l'application interroge. Un titre sans
 * case dit cela mieux qu'un titre absent, qui laisserait croire à un oubli.
 */
export const TO_SPECIFY = [
  { topic: 'acmgTopicPatientFreq', criteria: [{ code: 'PS4', label: 'acmgCritPS4', note: 'acmgNotePS4' }] },
  {
    topic: 'acmgTopicClinical',
    criteria: [
      { code: 'PP4', label: 'acmgCritPP4', note: 'acmgNotePP4' },
      { code: 'BP5', label: 'acmgCritBP5' },
    ],
  },
  {
    topic: 'acmgTopicCooccurrence',
    criteria: [
      { code: 'PM3', label: 'acmgCritPM3' },
      { code: 'BP2', label: 'acmgCritBP2' },
    ],
  },
  {
    topic: 'acmgTopicSegregation',
    criteria: [
      { code: 'PS2', label: 'acmgCritPS2' },
      { code: 'PM6', label: 'acmgCritPM6' },
      { code: 'PP1', label: 'acmgCritPP1' },
      { code: 'BS4', label: 'acmgCritBS4' },
    ],
  },
  { topic: 'acmgTopicLength', criteria: [{ code: 'BP3', label: 'acmgCritBP3' }] },
  {
    topic: 'acmgTopicTypeContext',
    criteria: [
      { code: 'PP2', label: 'acmgCritPP2' },
      { code: 'BP1', label: 'acmgCritBP1' },
    ],
  },
  {
    topic: 'acmgTopicLocation',
    criteria: [
      { code: 'PS1', label: 'acmgCritPS1' },
      { code: 'PM5', label: 'acmgCritPM5' },
    ],
  },
  { topic: 'acmgTopicPredictions', criteria: [], computed: 'predictions' },
  {
    topic: 'acmgTopicFunctional',
    criteria: [
      { code: 'PS3', label: 'acmgCritPS3', note: 'acmgNotePS3' },
      { code: 'BS3', label: 'acmgCritBS3' },
    ],
  },
];

/** « PVS1_Strong » → « PVS1 » : les règles de cumul portent sur le critère, pas sur sa force. */
export function acmgFamily(code) {
  return String(code).split('_')[0];
}

const isSplice = (v) => v.varType === 'splice_donor' || v.varType === 'splice_acceptor';

/**
 * Critères qui ne se cumulent pas, ou qui risquent de compter deux fois le même fait.
 *
 * `exclusive` : le référentiel ANPGM l'écrit. `check` : il ne l'interdit pas, mais les
 * deux critères peuvent reposer sur la même donnée — au biologiste de vérifier. La
 * distinction est affichée : présenter une déduction comme une règle du référentiel
 * serait pire que ne rien dire.
 *
 * PM2 n'y figure pas, et c'est voulu : aucune règle du document ne l'oppose aux données
 * fonctionnelles ni aux prédictions, et la p. 12 autorise même PM2 avec PS4.
 */
export const CLASHES = [
  { a: ['PVS1'], b: ['PP3'], level: 'exclusive', text: 'clashPvs1Pp3' },
  { a: ['PVS1'], b: ['PS3'], level: 'exclusive', text: 'clashPvs1Ps3Splice', when: isSplice },
  { a: ['PVS1'], b: ['PS3'], level: 'check', text: 'clashPvs1Ps3', when: (v) => !isSplice(v) },
  { a: ['PS4'], b: ['BS1', 'BA1'], level: 'exclusive', text: 'clashPs4Freq' },
  { a: ['PM3'], b: ['BS1', 'BA1'], level: 'exclusive', text: 'clashPm3Freq' },
  { a: ['PS2'], b: ['PM6'], level: 'check', text: 'clashPs2Pm6' },
  { a: ['PP4'], b: ['PS2', 'PM6'], level: 'check', text: 'clashPp4DeNovo' },
  { a: ['PP4'], b: ['PS3'], level: 'check', text: 'clashPp4Ps3' },
];

/**
 * Les incompatibilités présentes dans une sélection de critères cochés.
 *
 * @param {string[]} codes  codes cochés, force comprise
 * @param {object} variant  la variation : une règle ne vaut que pour l'épissage
 * @returns {Array<{codes: string[], level: string, text: string}>} les règles écrites
 *   d'abord ; `codes` garde les codes tels qu'ils sont affichés.
 */
export function acmgClashes(codes, variant = {}) {
  const pick = (families) => codes.filter((c) => families.includes(acmgFamily(c)));
  return CLASHES
    .filter((r) => !r.when || r.when(variant || {}))
    .map((r) => ({ a: pick(r.a), b: pick(r.b), level: r.level, text: r.text }))
    .filter((r) => r.a.length && r.b.length)
    .map(({ a, b, level, text }) => ({ codes: [...a, ...b], level, text }))
    .sort((x, y) => (x.level === y.level ? 0 : (x.level === 'exclusive' ? -1 : 1)));
}

/** Les codes seuls, pour la ligne qu'on recopie dans un dossier : « PVS1 PM2 PP3 ». */
export function acmgCodes(entries) {
  return entries.map((c) => c.code).join(' ');
}

/**
 * Le bloc d'évidence, une ligne par critère — ce que copie le bouton de l'encart.
 *
 * Il ne reçoit que les critères **cochés** : un critère conditionnel qui l'a été l'a
 * été par le biologiste, et n'a donc plus à porter de marque de doute.
 */
export function acmgText(entries) {
  return entries.map((c) => (c.fact ? `${c.code} — ${c.fact}` : c.code)).join('\n');
}
