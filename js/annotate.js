// Récupère les chiffres affichés par l'UserForm et applique les seuils de la macro.
// Seuils : CADD > 15, REVEL > 0,5, SpliceAI > 0,5, GERP >= 2 = conservé,
// AlphaMissense pred B = toléré, SIFT/PolyPhen/MetaLR : T/B = toléré, D/P/A = délétère.

import {
  myVariant, gnomad4, gnomadConstraint, spliceai, intervar, mygene, ncbiGeneId, genenames,
  monarchDiseases, monarchDisease, monarchInheritance, omimGeneMap, mobiDetailsId,
} from './sources.js';
import {
  exonTotal, ensemblTranscript, consequenceFromStructure, isNullVariant, mapConsequence,
  soTerms, hg19GenomicHgvs,
} from './variant.js';
import { fetchStructure } from './structure.js';
import { NA, first, distinct, get, round, isNum, settleAll } from './util.js';

export const DEL = 'del';
export const TOL = 'tol';

/** Un outil de prédiction : verdict (del/tol/null), score, et valeurs discordantes éventuelles. */
function entry(name, verdict, score, extra = {}) {
  return { name, verdict, score: score === null ? NA : score, ...extra };
}

/** T/B = toléré ; D/P/N/A = délétère — règle MyLabel de la macro. */
function predFromLetter(pred) {
  if (!pred) return null;
  const p = String(pred).toUpperCase();
  if (p.includes('T') || p.includes('B')) return TOL;
  if (p.includes('D') || p.includes('P') || p.includes('N') || p.includes('A')) return DEL;
  return null;
}

function letterEntry(name, mv, predPath, scorePath) {
  const predRaw = get(mv, predPath);
  const pred = first(predRaw);
  const values = distinct(predRaw);
  return entry(name, predFromLetter(pred), round(first(get(mv, scorePath)), 2), {
    raw: pred,
    discordant: values.length > 1 ? values : null,
  });
}

/** Seuil numérique : au-dessus = délétère. */
function thresholdEntry(name, value, threshold, decimals = 2) {
  const v = first(value);
  if (!isNum(v)) return entry(name, null, NA);
  return entry(name, Number(v) > threshold ? DEL : TOL, round(v, decimals), { raw: Number(v) });
}

/** Construit les prédictions dans l'ordre d'affichage de l'UserForm. */
export function buildPredictions(mv, spliceaiRes) {
  const preds = [];
  preds.push(letterEntry('SIFT', mv, 'dbnsfp.sift.pred', 'dbnsfp.sift.score'));
  preds.push(letterEntry('PolyPhen-2', mv, 'dbnsfp.polyphen2.hdiv.pred', 'dbnsfp.polyphen2.hdiv.score'));
  preds.push(thresholdEntry('CADD', get(mv, 'dbnsfp.cadd.phred') ?? get(mv, 'cadd.phred'), 15));
  preds.push(thresholdEntry('REVEL', get(mv, 'dbnsfp.revel.score'), 0.5));
  preds.push(letterEntry('MetaLR', mv, 'dbnsfp.metalr.pred', 'dbnsfp.metalr.score'));

  // AlphaMissense : seul « B » est toléré, tout le reste est délétère.
  const amPredRaw = get(mv, 'dbnsfp.alphamissense.pred');
  const amPred = first(amPredRaw);
  preds.push(entry('AlphaMissense',
    amPred ? (String(amPred).toUpperCase() === 'B' ? TOL : DEL) : null,
    round(first(get(mv, 'dbnsfp.alphamissense.score')), 2),
    { raw: amPred, discordant: distinct(amPredRaw).length > 1 ? distinct(amPredRaw) : null }));

  preds.push(spliceaiEntry(spliceaiRes));
  return preds;
}

/** SpliceAI : score retenu = maximum des quatre delta scores (gain/perte, accepteur/donneur). */
export function spliceaiEntry(res) {
  const scores = res && res.scores && res.scores.length ? res.scores[0] : null;
  if (!scores) return entry('SpliceAI', null, NA);
  const ds = ['DS_AG', 'DS_AL', 'DS_DG', 'DS_DL']
    .map((k) => Number(scores[k]))
    .filter((x) => !Number.isNaN(x));
  if (!ds.length) return entry('SpliceAI', null, NA);
  const max = Math.max(...ds);
  return entry('SpliceAI', max > 0.5 ? DEL : TOL, round(max, 2), {
    raw: max,
    detail: { DS_AG: scores.DS_AG, DS_AL: scores.DS_AL, DS_DG: scores.DS_DG, DS_DL: scores.DS_DL },
  });
}

/** Conservation : GERP (seuil 2), phyloP100way et phastCons100way. */
export function buildConservation(mv) {
  const gerpRaw = first(get(mv, 'dbnsfp.gerp++.rs'));
  const phylop = first(get(mv, 'dbnsfp.phylop.100way_vertebrate.score'));
  const phastcons = first(get(mv, 'dbnsfp.phastcons.100way_vertebrate.score'));
  return {
    gerp: {
      score: round(gerpRaw, 2),
      raw: isNum(gerpRaw) ? Number(gerpRaw) : null,
      conserved: isNum(gerpRaw) ? Number(gerpRaw) >= 2 : null,
    },
    phylop: { score: round(phylop, 2), raw: isNum(phylop) ? Number(phylop) : null, range: '-20–30' },
    phastcons: { score: round(phastcons, 2), raw: isNum(phastcons) ? Number(phastcons) : null, range: '0–1' },
  };
}

/** Domaine InterPro : premier domaine, découpé sur « | » comme dans la macro. */
export function buildDomain(mv) {
  const d = first(get(mv, 'dbnsfp.interpro.domain'));
  if (!d) return null;
  return first(String(d).split('|').map((x) => x.trim()));
}

const SIG_ORDER = ['pathogenic', 'likely pathogenic', 'uncertain significance', 'likely benign', 'benign'];

/**
 * Signification ClinVar agrégée à partir des RCV (MyVariant ne fournit pas le champ agrégé
 * que lisait la macro dans la colonne SOPHiA clinvar_significance).
 */
export function buildClinvar(mv) {
  const rcvRaw = get(mv, 'clinvar.rcv');
  // VariationID : la page ClinVar de la variation elle-même (voir clinvarUrl, js/links.js).
  const variationId = first(get(mv, 'clinvar.variant_id')) || null;
  if (!rcvRaw) return { count: 0, accessions: [], significance: null, significances: [], variationId };
  const rcvs = Array.isArray(rcvRaw) ? rcvRaw : [rcvRaw];
  const accessions = rcvs.map((r) => r.accession).filter(Boolean);
  const sigs = [...new Set(rcvs
    .map((r) => String(r.clinical_significance || '').trim())
    .filter(Boolean))];

  const norm = sigs.map((s) => s.toLowerCase().replace(/_/g, ' '));
  const hasP = norm.some((s) => s === 'pathogenic');
  const hasLP = norm.some((s) => s === 'likely pathogenic');
  const hasB = norm.some((s) => s === 'benign');
  const hasLB = norm.some((s) => s === 'likely benign');
  const hasVUS = norm.some((s) => s.includes('uncertain'));

  let significance = null;
  const pathSide = hasP || hasLP;
  const benignSide = hasB || hasLB;
  if (pathSide && (benignSide || hasVUS)) significance = 'Conflicting classifications of pathogenicity';
  else if (benignSide && hasVUS) significance = 'Conflicting classifications of pathogenicity';
  else if (hasP && hasLP) significance = 'Pathogenic/Likely pathogenic';
  else if (hasP) significance = 'Pathogenic';
  else if (hasLP) significance = 'Likely pathogenic';
  else if (hasB && hasLB) significance = 'Benign/Likely benign';
  else if (hasB) significance = 'Benign';
  else if (hasLB) significance = 'Likely benign';
  else if (hasVUS) significance = 'Uncertain significance';
  else significance = sigs[0] || null;

  // Nombre de soumissions = nombre d'accessions RCV, comme CompteOccurrences dans la macro.
  return {
    count: accessions.length,
    accessions,
    significance,
    significances: sigs.sort((a, b) => SIG_ORDER.indexOf(a.toLowerCase()) - SIG_ORDER.indexOf(b.toLowerCase())),
    submitters: rcvs.reduce((n, r) => n + (Number(r.number_submitters) || 0), 0),
    variationId,
  };
}

/** gnomAD v4.1 (exomes + génomes) et v2.1.1 exomes (MyVariant), aux formats de l'UserForm. */
export function buildGnomad(g4, mv) {
  const v = g4 && g4.data && g4.data.variant ? g4.data.variant : null;
  const part = (p) => (p ? {
    ac: p.ac, an: p.an, af: p.af, hom: p.homozygote_count,
    het: typeof p.ac === 'number' ? p.ac - 2 * (p.homozygote_count || 0) : null,
  } : null);

  const exome = part(v && v.exome);
  const genome = part(v && v.genome);
  const ac = (exome ? exome.ac : 0) + (genome ? genome.ac : 0);
  const an = (exome ? exome.an : 0) + (genome ? genome.an : 0);
  const hom = (exome ? exome.hom : 0) + (genome ? genome.hom : 0);
  const combined = (exome || genome)
    ? { ac, an, hom, het: ac - 2 * hom, af: an ? ac / an : null }
    : null;

  // gnomAD v2.1.1 exomes : ac.ac / hom.hom / af.af, comme lisait la macro.
  const v2ac = get(mv, 'gnomad_exome.ac.ac');
  const v2hom = get(mv, 'gnomad_exome.hom.hom');
  const v2af = get(mv, 'gnomad_exome.af.af');
  const v2 = v2ac !== null && v2ac !== undefined
    ? {
      ac: Number(v2ac),
      hom: v2hom === null || v2hom === undefined ? null : Number(v2hom),
      af: v2af === null || v2af === undefined ? null : Number(v2af),
      het: Number(v2ac) - 2 * (Number(v2hom) || 0),
    }
    : null;

  return {
    'v4.1': combined ? { ...combined, exome, genome } : null,
    'v2.1.1': v2,
    rsids: v && v.rsids ? v.rsids : null,
  };
}

const INTERVAR_CLASS = {
  Benign: 1, 'Likely benign': 2, 'Uncertain significance': 3,
  'Likely pathogenic': 4, Pathogenic: 5,
};

export function buildIntervar(res) {
  if (!res || !res.Intervar) return null;
  const label = String(res.Intervar).trim();
  const criteria = Object.entries(res)
    .filter(([k, val]) => /^(PVS1|PS\d|PM\d|PP\d|BA1|BS\d|BP\d)$/.test(k) && Number(val) > 0)
    .map(([k]) => k);
  return { label, class: INTERVAR_CLASS[label] || null, criteria, gene: res.Gene || null };
}

const INHERITANCE_HPO = {
  'HP:0000006': 'AD', 'HP:0000007': 'AR', 'HP:0001417': 'XL',
  'HP:0001419': 'XLR', 'HP:0001423': 'XLD', 'HP:0001427': 'MT',
  'HP:0010985': 'AD',
};

const MALADIES_FR = 'https://jimouse.github.io/maladies-genes-fr/maladies-genes-fr.js';

/** Charge la base des noms français. L'appli l'appelle dès l'ouverture, pour ne pas retarder l'analyse. */
export async function chargeMaladiesFr() {
  const module = await import(MALADIES_FR);
  return { base: await module.charger(), franciser: module.franciser };
}

/** Nom français et description Orphanet, par MIM ou identifiant Mondo. Base injoignable : les noms anglais restent. */
async function francise(resultat) {
  try {
    const { base, franciser } = await chargeMaladiesFr();
    return { ...resultat, phenotypes: franciser(base, resultat.phenotypes) };
  } catch (e) {
    return resultat;
  }
}

/** Phénotypes : OMIM si une clé est fournie et passe, sinon Monarch (nom + MIM + transmission). */
export async function buildPhenotypes({ hgncId, geneMim, omimKey, maxPhenotypes = 12 }) {
  if (omimKey && geneMim) {
    try {
      const r = await omimGeneMap(geneMim, omimKey);
      const list = get(r, 'omim.entryList');
      const pml = list && list[0] && get(list[0], 'entry.geneMap.phenotypeMapList');
      if (pml && pml.length) {
        const phenos = pml.map((p) => {
          const pm = p.phenotypeMap || p;
          return {
            name: pm.phenotype,
            mim: pm.phenotypeMimNumber,
            inheritance: normaliseInheritance(pm.phenotypeInheritance),
          };
        }).filter((p) => p.name);
        if (phenos.length) return { source: 'OMIM', phenotypes: phenos };
      }
    } catch (e) {
      // OMIM n'envoie pas d'en-tête CORS : échec attendu depuis un navigateur, on continue.
    }
  }

  if (!hgncId) return { source: null, phenotypes: [], note: 'NO_HGNC' };

  const assoc = await monarchDiseases(hgncId, maxPhenotypes);
  const items = (assoc && assoc.items) || [];
  const seen = new Set();
  const unique = [];
  for (const it of items) {
    if (!it.object || seen.has(it.object)) continue;
    if (/^obsolete\b/i.test(String(it.object_label || ''))) continue;
    seen.add(it.object);
    unique.push(it);
    if (unique.length >= maxPhenotypes) break;
  }
  if (!unique.length) return { source: 'Monarch', phenotypes: [] };

  // Le numéro MIM est déjà dans l'association : `original_object` vaut « OMIM:114480 »
  // pour les associations issues d'OMIM. Il manque pour les autres (Orphanet…), et
  // une fiche /entity n'est alors demandée **que** pour celles-là — 0 appel sur TP53,
  // CFTR et DMD, 1 sur BRCA1, là où il y en avait un par maladie.
  const mimFromAssoc = unique.map((it) => (/^OMIM:\d+$/.test(String(it.original_object || ''))
    ? String(it.original_object).replace('OMIM:', '')
    : null));

  const [inheritance, entities] = await Promise.all([
    inheritanceMap(unique.map((it) => it.object)),
    Promise.all(unique.map((it, i) => (mimFromAssoc[i] ? null : entityDetail(it.object)))),
  ]);

  const out = unique.map((it, i) => ({
    name: it.object_label,
    mim: mimFromAssoc[i] || (entities[i] && entities[i].mim) || null,
    ...(inheritance[it.object]
      || { inheritance: (entities[i] && entities[i].inheritance) || null }),
    mondo: it.object,
  }));
  return { source: 'Monarch', phenotypes: out };
}

/**
 * Modes de transmission par maladie : { 'MONDO:…': { inheritance: 'AD', inheritances: ['AD'] } }.
 *
 * `inheritance` reste nul quand Monarch en donne plusieurs (la rétinite pigmentaire est
 * AD, AR ou liée à l'X) : en retenir un au hasard écrirait une erreur dans le commentaire.
 */
export function inheritanceModes(items) {
  const map = {};
  for (const it of items || []) {
    // Une maladie porte plusieurs termes HPO (« mosaïcisme somatique » à côté de
    // « autosomique dominant ») : on ne retient que ceux de la table de transmission.
    const code = INHERITANCE_HPO[it.object];
    if (!code) continue;
    const m = map[it.subject] || (map[it.subject] = { inheritance: null, inheritances: [] });
    if (!m.inheritances.includes(code)) m.inheritances.push(code);
  }
  for (const m of Object.values(map)) {
    // « liée à l'X » sans précision n'ajoute rien à « récessive liée à l'X ».
    if (m.inheritances.some((c) => c === 'XLR' || c === 'XLD')) {
      m.inheritances = m.inheritances.filter((c) => c !== 'XL');
    }
    if (m.inheritances.length === 1) [m.inheritance] = m.inheritances;
  }
  return map;
}

/** Modes de transmission de toutes les maladies en un appel. */
async function inheritanceMap(mondoIds) {
  try {
    const r = await monarchInheritance(mondoIds);
    return inheritanceModes(r && r.items);
  } catch (e) {
    return {}; // transmission inconnue : le commentaire l'omet, comme avant
  }
}

/** Fiche maladie Monarch — repli pour le MIM absent de l'association. */
async function entityDetail(mondoId) {
  try {
    const d = await monarchDisease(mondoId);
    const mapping = ((d && d.mappings) || []).find((m) => String(m.id).startsWith('OMIM:'));
    const inh = d && d.inheritance;
    return {
      mim: mapping ? String(mapping.id).replace('OMIM:', '') : null,
      inheritance: inh && inh.id ? (INHERITANCE_HPO[inh.id] || null) : null,
    };
  } catch (e) {
    return { mim: null, inheritance: null }; // une maladie sans fiche ne bloque pas les autres
  }
}

/** « Autosomal dominant », « AD », « X-linked recessive »… → AD / AR / XLR / XLD. */
export function normaliseInheritance(text) {
  if (!text) return null;
  const t = String(text).toLowerCase();
  if (/x-linked recessive|xlr/.test(t)) return 'XLR';
  if (/x-linked dominant|xld/.test(t)) return 'XLD';
  if (/x-linked|\bxl\b/.test(t)) return 'XL';
  if (/autosomal dominant|\bad\b/.test(t)) return 'AD';
  if (/autosomal recessive|\bar\b/.test(t)) return 'AR';
  if (/mitochondrial/.test(t)) return 'MT';
  return null;
}

/**
 * Identité du gène — HGNC, UniProt, MIM et GeneID NCBI.
 *
 * genenames.org rend les quatre en un appel de ~40 ms. mygene.info (~1,5 s) et
 * E-utilities (~300 ms, limité à 3 req/s sans clé) restent en repli : la paire
 * d'origine, inchangée.
 */
async function geneInfo(variant) {
  const sym = variant.gene;
  const acc = variant.transcript ? String(variant.transcript).split('.')[0] : null;
  // Le symbole d'abord ; l'accession RefSeq rattrape les symboles que HGNC ne
  // connaît que comme alias.
  for (const path of [sym && `symbol/${encodeURIComponent(sym)}`,
    acc && `refseq_accession/${encodeURIComponent(acc)}`].filter(Boolean)) {
    try {
      const d = await genenames(path);
      if (d && d.hgnc_id) {
        return {
          hgncId: String(d.hgnc_id).replace('HGNC:', ''),
          uniprot: first(d.uniprot_ids),
          mim: first(d.omim_id),
          ncbiGeneId: d.entrez_id ? String(d.entrez_id) : null,
          lookup: 'genenames',
        };
      }
    } catch (e) { /* forme suivante, puis mygene */ }
  }

  const [mg, gid] = await Promise.all([
    acc ? mygene(variant.transcript).catch(() => null) : null,
    sym ? ncbiGeneId(sym).catch(() => null) : null,
  ]);
  const hit = mg && mg.hits && mg.hits[0] ? mg.hits[0] : null;
  return {
    hgncId: hit && hit.HGNC ? String(hit.HGNC) : null,
    uniprot: hit ? first(get(hit, 'uniprot.Swiss-Prot')) : null,
    mim: hit ? first(hit.MIM) : null,
    ncbiGeneId: gid || null,
    lookup: 'mygene',
  };
}

/**
 * Assemble le contexte depuis les réponses **obtenues**, `out` pouvant être incomplet.
 *
 * C'est ce qui permet l'affichage progressif : le même assemblage sert au rendu
 * intermédiaire et au rendu final. `pending` liste les sources encore en vol —
 * l'interface s'en sert pour afficher une attente là où un « n.a. », qui affirme
 * l'absence de donnée, serait mensonger.
 */
/**
 * Type de variation établi sur la structure exonique, quand il n'était que déduit.
 *
 * Le repli VariantValidator ne donne pas de terme de conséquence : la normalisation
 * le lit d'abord sur les seules nomenclatures (`inferConsequence`), ce qui suffit à
 * l'affichage immédiat de l'identité mais reste un pari sur les cas de bordure. Dès
 * qu'UCSC a rendu la structure du transcrit — un appel déjà fait pour les schémas,
 * donc sans coût — le type est **calculé** : bornes du CDS pour les UTR, bornes des
 * exons pour l'épissage, nomenclature protéique pour le reste.
 *
 * Ne touche jamais au chemin VEP, qui donne le terme lui-même.
 */
function withStructuralType(variant, struct) {
  if (variant.varTypeFrom !== 'hgvs' || !struct || !struct.structure || !struct.location) {
    return variant;
  }
  const varType = consequenceFromStructure(struct.structure, struct.location, variant.hgvsp);
  if (!varType) return variant;
  return {
    ...variant,
    varType,
    varTypeNull: isNullVariant(varType),
    consequenceTerms: soTerms(varType, {
      location: struct.location, ref: variant.ref, alt: variant.alt,
    }),
    varTypeFrom: 'structure',
    // La phrase de type n'est plus omise : le motif de dégradation disparaît avec elle.
    degraded: variant.degraded === 'CONSEQUENCE_UNKNOWN' ? null : variant.degraded,
  };
}

/**
 * Transcrit MANE Select du gène, quand la normalisation ne l'a pas nommé.
 *
 * Sur une saisie HGVS portant un transcrit **non**-MANE, VEP rend toujours le MANE
 * Select du gène à côté ; VariantValidator, jamais — l'encart affichait « non-MANE,
 * MANE = ? », là où VEP affichait « MANE = NM_000546.6 ». Le nom est lu dans la table
 * MANE d'UCSC, par l'appel que la ligne Ensembl fait déjà (voir `ensemblTranscript`).
 *
 * `isMane` n'est pas touché : le transcrit retenu n'est pas devenu MANE pour autant.
 */
function withManeTranscript(variant, ens) {
  if (variant.maneTranscript || !ens || !ens.maneRefSeq) return variant;
  return { ...variant, maneTranscript: ens.maneRefSeq };
}

/**
 * Contrôle du type de variation par l'annotation VEP que publie gnomAD.
 *
 * gnomAD porte le terme de conséquence de chaque variation qu'il contient, apparié au
 * transcrit RefSeq. Comparé au type retenu ici, il confirme — ou contredit — un type
 * établi sans Ensembl. C'est un **contrôle**, jamais une source : une variation absente
 * de gnomAD, cas de la plupart de celles qu'on analyse, ne renvoie rien, et ce silence
 * ne dit rien du type.
 *
 * Le rapprochement se fait sur l'accession sans version : `refseq_id` ne la porte pas,
 * et une version de transcrit différente n'empêche pas la comparaison du terme.
 *
 * @returns {{source: string, term: string, agrees: boolean}|null}
 */
export function buildVarTypeCheck(g4, variant) {
  const tcs = get(g4, 'data.variant.transcript_consequences');
  if (!Array.isArray(tcs) || !tcs.length || !variant || !variant.transcript) return null;
  const acc = String(variant.transcript).split('.')[0];
  const hit = tcs.find((t) => String(t.refseq_id || '').split(',')
    .some((id) => id.trim().split('.')[0] === acc));
  if (!hit) return null;
  const term = mapConsequence(hit.consequence_terms || []);
  if (!term) return null;
  return { source: 'gnomAD', term, agrees: term === variant.varType };
}

/** pLI et LOEUF du gène, ou `null` si gnomAD v2.1.1 n'en donne pas. */
export function buildConstraint(raw) {
  const c = get(raw, 'data.gene.gnomad_constraint');
  if (!c) return null;
  const n = (x) => (isNum(x) ? Number(x) : null);
  return { pli: n(c.pli), loeuf: n(c.oe_lof_upper) };
}

function assemble(variant, out, errors, pending) {
  const mv = out.mv && !out.mv.__notFound ? out.mv : null;
  const g = out.gene || {};
  const hgncId = g.hgncId || variant.hgncId || null;
  const geneMim = g.mim || null;
  const phenotypes = out.phenotypes || { source: null, phenotypes: [] };

  // « 5 » → « 5/11 ». Un transcrit à n exons compte n−1 introns.
  const struct = out.struct || null;
  const exons = struct ? struct.total : null;
  const total = exons && variant.loc === 'intron' ? exons - 1 : exons;
  const withExons = total && variant.locNum && !String(variant.locField || '').includes('/')
    ? { ...variant, locField: `${variant.locNum}/${total}` }
    : variant;
  const typed = withManeTranscript(withStructuralType(withExons, struct), out.ens);

  /* La structure exonique n'alimente le commentaire que lorsqu'elle porte le total
   * d'exons que la normalisation n'a pas donné — « exon 5 » → « exon 5/11 », le cas du
   * repli VariantValidator. Dans ce cas seul, le commentaire l'attend. Sinon elle n'est
   * que **dessinée** (voir js/schema.js), et la faire attendre retarderait le
   * commentaire de la latence d'UCSC sans changer un mot de son texte. */
  const structFeedsComment = Boolean((variant.loc && variant.locNum
    && !String(variant.locField || '').includes('/'))
    // Elle porte aussi le **type** de variation quand il n'est encore que déduit des
    // nomenclatures : la première phrase du commentaire l'attend donc.
    || variant.varTypeFrom === 'hgvs');

  return {
    variant: typed,
    source: variant.source || 'VEP',
    degraded: typed.degraded || null,
    pending: [...pending],
    // `constraint` ne sert qu'à la réserve de PVS1 ;
    // `ens` n'entre jamais dans le commentaire : le transcrit Ensembl et sa
    // nomenclature c. ne sont affichés que dans l'encart d'identité.
    pendingComment: [...pending]
      .filter((k) => k !== 'ens' && k !== 'hg19' && k !== 'constraint' && (k !== 'struct' || structFeedsComment)),
    complete: pending.size === 0,
    notFoundInMyVariant: Boolean(out.mv && out.mv.__notFound),
    predictions: buildPredictions(mv, out.splice),
    conservation: buildConservation(mv),
    domain: buildDomain(mv) || (variant.domains || []).map((d) => d.name).find(Boolean) || null,
    clinvar: buildClinvar(mv),
    gnomad: buildGnomad(out.g4, mv),
    // Comparé au type **retenu**, donc après la structure exonique.
    varTypeCheck: buildVarTypeCheck(out.g4, typed),
    intervar: buildIntervar(out.iv),
    constraint: buildConstraint(out.constraint),
    gene: {
      symbol: variant.gene,
      uniprot: g.uniprot || null,
      hgncId,
      mim: geneMim,
      ncbiGeneId: g.ncbiGeneId || variant.ncbiGeneId || null,
    },
    phenotypes,
    structure: struct,
    ensembl: out.ens || null,
    // { hgvs, reason } : nomenclature hg19 vérifiée, ou la raison de son absence.
    hg19: out.hg19 || null,
    mobiDetailsId: out.mobi || null,
    rsid: variant.rsid || (out.g4 && get(out.g4, 'data.variant.rsids') ? first(get(out.g4, 'data.variant.rsids')) : null)
      || first(get(mv, 'dbsnp.rsid')) || null,
    errors,
  };
}

/**
 * Interroge toutes les sources en parallèle et assemble le contexte complet du variant.
 * Une source en panne laisse « n.a. » dans son champ et une entrée dans `errors`.
 *
 * `onPartial` reçoit un contexte **à chaque** source qui arrive, le premier étant émis
 * avant tout appel : l'identité du variant est déjà connue à ce moment-là, et
 * l'interface peut l'afficher sans attendre les bases.
 */
export async function annotate(variant, {
  omimKey = null, mobiKey = null, maxPhenotypes = 12, onPartial = null,
} = {}) {
  const id = variant.gnomadId;

  // Le gène est connu dès la normalisation : la chaîne des phénotypes
  // (genenames → associations Monarch → transmission) est donc lancée **avec** les
  // sources indexées sur les coordonnées, et non après elles. Elle attendait jusque-là
  // la fin de settleAll — donc la plus lente des sources — et ajoutait ses ~1,2 s
  // en fin d'analyse ; elle tient maintenant sous le temps de MyVariant.
  const genePromise = geneInfo(variant);
  const phenoPromise = genePromise.then((g) => buildPhenotypes({
    // VariantValidator fournit HGNC : utile en repli si genenames et mygene tombent.
    hgncId: g.hgncId || variant.hgncId || null,
    geneMim: g.mim,
    omimKey,
    maxPhenotypes,
  })).then(francise);

  const tasks = {
    mv: () => myVariant(variant.myVariantId),
    g4: () => (id ? gnomad4(id) : Promise.resolve(null)),
    splice: () => (id ? spliceai(id) : Promise.resolve(null)),
    iv: () => (variant.ref ? intervar(variant.chr, variant.pos, variant.ref, variant.alt) : Promise.resolve(null)),
    gene: () => genePromise,
    // pLI et LOEUF ne servent qu'à PVS1 : rien n'est demandé hors d'une variation nulle,
    // ou d'un type encore à établir sur la structure.
    constraint: () => (variant.gene && (variant.varTypeNull || variant.varType === 'start_lost'
      || variant.varTypeFrom === 'hgvs') ? gnomadConstraint(variant.gene) : Promise.resolve(null)),
    phenotypes: () => phenoPromise,
    // Structure exonique du transcrit (UCSC) : les deux schémas, et au passage le
    // total d'exons que le repli VariantValidator ne donne pas. `gene2transcripts`
    // reste le repli pour ce seul total — 203 KiB pour un entier, à n'appeler que
    // lorsque la structure elle-même a échoué.
    struct: async () => {
      try {
        const st = await fetchStructure(variant);
        if (st) return st;
      } catch (e) {
        if (!variant.exonTotalFor) throw e;
      }
      const n = variant.exonTotalFor ? await exonTotal(variant.exonTotalFor) : null;
      return n ? { structure: null, location: null, total: n } : null;
    },
    // Transcrit Ensembl et nomenclature c. correspondante. Immédiat sur un transcrit
    // MANE Select — l'ENST apparié est déjà dans la réponse VEP — et un second appel à
    // VEP sinon (voir ensemblTranscript, js/variant.js).
    ens: () => ensemblTranscript(variant),
    // Coordonnées hg19, base de référence vérifiée, pour la seule nomenclature
    // complète hg19 de l'encart.
    hg19: () => hg19GenomicHgvs(variant.genomicHgvs),
    mobi: () => (mobiKey && variant.hgvsc ? mobiDetailsId(variant.hgvsc, mobiKey) : Promise.resolve(null)),
  };

  // Premier rendu : rien n'est encore parti, mais le variant est normalisé.
  if (onPartial) onPartial(assemble(variant, {}, {}, new Set(Object.keys(tasks))));

  const { out, errors } = await settleAll(tasks, onPartial
    ? (partialOut, partialErrors, pending) => onPartial(assemble(variant, partialOut, partialErrors, pending))
    : null);

  return assemble(variant, out, errors, new Set());
}
