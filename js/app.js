// Câblage de l'interface : saisie → chiffres → liens → commentaire, en FR ou EN.

import { normalize, parseInput, HG19_FLANK } from './variant.js';
import { annotate, chargeMaladiesFr, DEL, TOL } from './annotate.js';
import { buildComment, buildNomenclature, varTypeLabel } from './comment.js';
import { buildAcmg, acmgClashes, acmgFamily, acmgText, PVS1_STRENGTHS, TO_SPECIFY } from './acmg.js';
import { buildLinks, LINK_GROUPS, clinvarUrl, uniprotDomainsUrl } from './links.js';
import { buildDefgen, defgenPending } from './defgen.js';
import { geneSchema, zoomSchema } from './schema.js';
import { intronBounds, exonSkipping } from './structure.js';
import {
  findEpisignatures, describeEpisignature, STATE_LABEL, RESEARCH, CONTROLS, WANTED,
} from './episignatures.js';
import { UI, t, initialLang } from './i18n.js';
import { NA, decimal, isNum, round } from './util.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, fallback = '') {
    try { const v = localStorage.getItem(k); return v === null ? fallback : v; } catch (e) { return fallback; }
  },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* mode privé */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

let lang = initialLang();
let ctx = null;        // dernier résultat d'annotate()
let busy = false;
const exampleButtons = document.querySelectorAll('[data-example]');
let sharedQuery = ''; // saisie de la dernière analyse lancée : ce que le lien partage

/* ---------- partage par l'URL ---------- */

/**
 * Lien qui rouvre la variation analysée : la saisie telle que tapée (le même
 * transcrit sera retenu), la classe cochée et la langue. Lu au démarrage — voir
 * « Partage d'un variant par l'URL » en fin de fichier.
 */
function shareUrl() {
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  if (sharedQuery) {
    const cls = document.querySelector('input[name=vclass]:checked');
    url.searchParams.set('v', sharedQuery);
    if (cls) url.searchParams.set('class', cls.value);
    url.searchParams.set('lang', lang);
  }
  return url.toString();
}

/**
 * La barre d'adresse suit la variation affichée : un rechargement ou un lien copié
 * depuis le navigateur rouvre la même analyse. `replaceState` plutôt que
 * `pushState` : l'historique ne s'allonge pas d'une entrée par recherche.
 */
function syncUrl() {
  try { history.replaceState(null, '', shareUrl()); } catch (e) { /* file:// */ }
}

/* ---------- thème ---------- */

const THEMES = ['auto', 'light', 'dark'];
const THEME_ICONS = {
  auto: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5A8.5 8.5 0 0 1 12 20.5Z" fill="currentColor"/>',
  light: '<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2V4.5M12 19.5V22M2 12H4.5M19.5 12H22M4.9 4.9L6.7 6.7M17.3 17.3L19.1 19.1M4.9 19.1L6.7 17.3M17.3 6.7L19.1 4.9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  dark: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4A7 7 0 0 0 20 14.5Z" fill="currentColor"/>',
};

const currentTheme = () => document.documentElement.dataset.theme || 'auto';

/** Le bouton de l'en-tête et la liste des paramètres montrent toujours le même choix. */
function showTheme() {
  const theme = currentTheme();
  const name = t(lang, `themeBtn_${theme}`);
  const b = $('themeToggle');
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${THEME_ICONS[theme]}</svg><span>${name}</span>`;
  b.title = t(lang, 'themeBtn') + name;
  b.setAttribute('aria-label', b.title);
  $('themeSelect').value = theme;
}

/**
 * « Automatique » efface l'attribut : c'est la feuille de style qui suit alors le
 * système, y compris s'il change en cours de route.
 */
function applyTheme(theme) {
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  showTheme();
}

/** Appliqué et mémorisé dès le choix. */
function chooseTheme(theme) {
  if (theme === 'auto') store.del('vt.theme');
  else store.set('vt.theme', theme);
  applyTheme(theme);
}

/* ---------- langue ---------- */

function applyLang() {
  document.documentElement.lang = lang;
  $('langLabel').textContent = lang.toUpperCase();
  $('langToggle').setAttribute('aria-label', lang === 'fr' ? 'Passer en anglais' : 'Switch to French');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(lang, el.dataset.i18n);
  });
  $('variantInput').placeholder = t(lang, 'inputPlaceholder');
  $('copyIdBtn').title = t(lang, 'copyHgvsTitle');
  $('shareBtn').title = t(lang, 'shareLinkTitle');
  $('copyAcmgBtn').title = t(lang, 'acmgCopyTitle');
  showTheme();
  $('footNote').textContent = lang === 'fr'
    ? 'Aucune donnée patient n’est transmise : seules les coordonnées de la variation sont envoyées aux services interrogés.'
    : 'No patient data leaves the page: only the variant coordinates are sent to the queried services.';
  if (ctx) render();
}

/* ---------- rendu ---------- */

/**
 * Liste clé/valeur. Un **quatrième** champ dans la paire — le texte à copier — pose un
 * bouton de copie au bout de la ligne : une nomenclature se recopie seule, dans un
 * champ de compte rendu ou dans la barre de recherche d'une base.
 */
function kv(dl, pairs) {
  dl.textContent = '';
  for (const [key, value, cls, copy] of pairs) {
    if (value === null || value === undefined || value === '') continue;
    const dt = document.createElement('dt');
    if (key instanceof Node) dt.append(key);
    else dt.textContent = key;
    const dd = document.createElement('dd');
    if (copy) {
      // La valeur passe dans un span : le bouton garde ainsi sa place à droite, qu'elle
      // tienne sur une ligne ou se replie (voir .kv dd.has-copy, css/app.css).
      const box = document.createElement('span');
      if (value instanceof Node) box.append(value);
      else box.textContent = value;
      if (cls) box.className = cls;
      dd.className = 'has-copy';
      dd.append(box, copyMini(copy, key));
    } else {
      if (value instanceof Node) dd.append(value);
      else dd.textContent = value;
      if (cls) dd.className = cls;
    }
    dl.append(dt, dd);
  }
}

/**
 * Lien vers la source d'une valeur, sur le libellé comme sur la valeur : on clique
 * là où l'on lit. Sans URL, le contenu est rendu tel quel, sans lien mort.
 */
function sourceLink(content, url) {
  if (!url || content === null || content === undefined || content === '') return content;
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.className = 'src-link';
  if (content instanceof Node) a.append(content);
  else a.textContent = content;
  return a;
}

/** Glyphes du bouton de copie d'une ligne : au repos, puis une fois la copie faite. */
const COPY_GLYPH = '⧉';
const COPIED_GLYPH = '✓';

/** Bouton de copie d'une **seule** valeur, posé au bout de sa ligne. */
function copyMini(text, what) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'copy-mini';
  b.textContent = COPY_GLYPH;
  // Un glyphe seul ne dit pas ce qu'il copie : le libellé de la ligne le nomme, pour
  // le survol comme pour un lecteur d'écran.
  const label = t(lang, 'copyValue', { what });
  b.title = label;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', () => copyToClipboard(text, b, COPY_GLYPH, COPIED_GLYPH));
  return b;
}

function table(el, headers, rows) {
  el.textContent = '';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  headers.forEach((h) => {
    const th = document.createElement('th');
    th.textContent = h;
    htr.append(th);
  });
  thead.append(htr);
  const tbody = document.createElement('tbody');
  rows.forEach((cells) => {
    const tr = document.createElement('tr');
    cells.forEach((c) => {
      const td = document.createElement('td');
      if (c instanceof Node) td.append(c);
      else if (c && typeof c === 'object') { td.textContent = c.text; td.className = c.cls || ''; }
      else td.textContent = c === null || c === undefined ? NA : String(c);
      tr.append(td);
    });
    tbody.append(tr);
  });
  el.append(thead, tbody);
}

function verdictCell(verdict) {
  if (verdict === DEL) return { text: t(lang, 'del'), cls: 'del' };
  if (verdict === TOL) return { text: t(lang, 'tol'), cls: 'tol' };
  return { text: t(lang, 'na'), cls: 'na' };
}

/** Valeur suivie d'une note grise — « autre transcrit : la numérotation c. … ». */
function withNote(value, note) {
  const span = document.createElement('span');
  span.textContent = value;
  if (note) {
    const n = document.createElement('span');
    n.className = 'note';
    n.textContent = `  ${note}`;
    span.append(n);
  }
  return span;
}

function badge(text, kind) {
  const s = document.createElement('span');
  s.className = `badge ${kind}`;
  s.textContent = text;
  return s;
}

/* ---------- attente par source ----------
 *
 * Une donnée qui n'est pas encore arrivée ne doit **jamais** s'afficher « n.a. » : en
 * clinique, « n.a. » affirme que la base a répondu et ne connaît pas ce variant.
 * `pending` (voir annotate) dit ce qui est encore en vol, et chaque champ est rattaché
 * à la source qui le fournit.
 */

/** Source MyVariant pour toutes les prédictions sauf SpliceAI, qui a son propre service. */
const PRED_SOURCE = { SpliceAI: 'splice' };

function isPending(...sources) {
  const p = ctx && ctx.pending;
  return Boolean(p && p.length) && sources.some((src) => p.includes(src));
}

/** Texte d'attente, à la place d'un « n.a. » qui serait faux. */
function waitText() {
  return t(lang, 'pending');
}

/** Cellule de tableau en attente. */
function waitCell() {
  return { text: t(lang, 'pending'), cls: 'na pending' };
}

/** Valeur, ou attente si la source n'a pas répondu, ou n.a. si elle a répondu sans rien. */
function orWait(value, ...sources) {
  if (value !== null && value !== undefined && value !== '') return value;
  return isPending(...sources) ? waitText() : NA;
}

/* ---------- épisignature Epi2Diag ---------- */

/** Une ligne de détail sous l'étiquette : une information par ligne. */
function epiLine(text, cls = '') {
  const p = document.createElement('span');
  p.className = `epi-line note ${cls}`.trim();
  p.textContent = text;
  return p;
}

/**
 * L'étiquette « Épisignature Epi2Diag » et ce qu'elle vaut pour cette variation.
 *
 * Posée sur la ligne du gène, elle répond à une question que ni ClinVar ni les
 * prédicteurs ne tranchent : **cette VSI peut-elle être départagée par une
 * épisignature, et dans quel délai ?** Le détail vient de describeEpisignature
 * (js/episignatures.js) ; ici, on ne fait que le poser dans le DOM.
 *
 * Renvoie `null` quand le gène n'est pas dans la liste : aucune étiquette, aucune
 * place prise. Une absence n'affirme rien — la liste est celle d'un projet, pas
 * celle de la littérature entière.
 */
function episignatureBox() {
  const v = ctx.variant;
  const hits = findEpisignatures(v.gene, v.hgvsc);
  if (!hits.length) return null;

  // L'étiquette reste sur la ligne du gène ; le détail passe en dessous, en bloc.
  // Une seule étiquette, même quand deux lignes s'appliquent (ADNP) : elle prend
  // l'état le plus favorable des deux, et le détail suit ligne par ligne.
  const order = [RESEARCH, CONTROLS, WANTED];
  const best = hits.map((e) => e.state).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
  const tag = badge(t(lang, 'epi'), `epi ${STATE_LABEL[best].cls}`);
  tag.title = t(lang, 'epiTitle');

  const detail = document.createElement('span');
  detail.className = 'epi-detail';

  if (hits.length > 1) detail.append(epiLine(t(lang, 'epiRegionUnknown'), 'caution'));

  hits.forEach((e) => {
    const d = describeEpisignature(e, lang);
    const facts = epiLine(d.facts);
    // La publication de référence au bout des chiffres : c'est elle qui dit sur quelle
    // signature ils portent, et la liste ne la donne pas pour toutes les lignes.
    if (e.pmid) {
      const a = document.createElement('a');
      a.href = `https://pubmed.ncbi.nlm.nih.gov/${e.pmid}/`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `PMID ${e.pmid}`;
      facts.append(' · ', a);
    }
    detail.append(epiLine(d.state, `epi-state ${d.cls}`), facts);
    if (d.perimeter) detail.append(epiLine(d.perimeter, 'caution'));
  });

  // Le projet cherche des témoins positifs : c'est à la lecture d'une classe 4 ou 5
  // que l'information devient actionnable — c'est cet échantillon-là qui manque.
  const needs = hits.some((e) => e.state === WANTED || e.state === CONTROLS);
  if (needs && currentClass() >= 4) detail.append(epiLine(t(lang, 'epiClass45')));

  const frag = document.createDocumentFragment();
  frag.append(tag, detail);
  return frag;
}

function renderIdentity() {
  const v = ctx.variant;
  const maneBox = document.createElement('span');
  maneBox.append(badge(v.isMane ? t(lang, 'maneYes') : t(lang, 'maneNo'), v.isMane ? 'yes' : 'no'));
  if (!v.isMane && v.maneTranscript) {
    const n = document.createElement('span');
    n.className = 'note';
    n.textContent = ` ${t(lang, 'maneIs', { tx: v.maneTranscript })}`;
    maneBox.append(n);
  }
  // Le transcrit Ensembl : immédiat sur un transcrit MANE Select, demandé à VEP
  // sinon. Quand l'ENST retenu n'est l'équivalent d'aucun transcrit RefSeq retenu, sa
  // nomenclature compte depuis un autre point de départ : l'avertissement est posé sur
  // la ligne du c., la valeur qu'on recopie.
  // `ctx.ensembl` peut n'apporter que le nom du transcrit MANE du gène, sans ENST à
  // montrer (voir ensemblTranscript) : la ligne doit alors rester « n.a. ».
  const ens = ctx.ensembl && ctx.ensembl.transcript ? ctx.ensembl : null;
  const ensNote = ens && ens.matched === 'other' ? t(lang, 'ensOther') : null;
  const ensWait = !ens && isPending('ens');
  const nomen = buildNomenclature(v);
  const h19 = ctx.hg19 || null;
  const nomen19 = h19 && h19.hgvs ? buildNomenclature(v, 'hg19', h19.hgvs) : null;
  const h19Wait = !h19 && isPending('hg19');
  // Jamais de ligne hg19 sans base de référence vérifiée : sinon « n.a. », et la
  // raison en note (voir liftGenomicHgvs, js/variant.js).
  let row19;
  if (nomen19) row19 = withNote(nomen19, t(lang, 'hg19Checked'));
  else if (h19Wait) row19 = waitText();
  else row19 = withNote(NA, h19 && h19.reason ? t(lang, `hg19_${h19.reason}`) : null);

  // La ligne du gène porte l'étiquette Epi2Diag quand le gène en a une : c'est une
  // propriété du gène, elle se lit donc à côté de son nom.
  const epi = v.gene ? episignatureBox() : null;
  let geneCell = v.gene;
  if (epi) {
    geneCell = document.createElement('span');
    const name = document.createElement('span');
    name.textContent = v.gene;
    geneCell.append(name, epi);
  }

  kv($('identity'), [
    [t(lang, 'gene'), geneCell],
    [t(lang, 'transcript'), v.transcript, 'mono'],
    [t(lang, 'transcriptEns'), ens
      ? ens.transcript
      : (ensWait ? waitText() : NA), ens ? 'mono' : (ensWait ? 'na pending' : 'na')],
    [t(lang, 'mane'), maneBox],
    [t(lang, 'consequence'), (v.consequenceTerms || []).join(', ')],
    // « exon 5 (5/11) » ; tant que le total manque (repli VariantValidator), « exon 5 … ».
    [t(lang, 'location'), v.loc
      ? `${t(lang, v.loc)} ${v.locNum}`
        + (v.locField && v.locField !== v.locNum ? ` (${v.locField})`
          : (isPending('struct') ? ` (${waitText()})` : ''))
      : null],
    [t(lang, 'hgvsc'), v.hgvsc, 'mono', v.hgvsc],
    [t(lang, 'hgvscEns'), ens && ens.hgvsc
      ? withNote(ens.hgvsc, ensNote)
      : (ensWait ? waitText() : NA), ens && ens.hgvsc ? 'mono' : (ensWait ? 'na pending' : 'na'),
    ens && ens.hgvsc],
    [t(lang, 'hgvsp'), v.hgvsp, 'mono', v.hgvsp],
    // « hg38 » est l'assemblage, pas la nomenclature : il passe en note, pour que la
    // valeur affichée soit exactement celle que le bouton copie. Un
    // « hg38 chr17:g.7675088C>T » collé dans la recherche d'une base n'y entre pas.
    [t(lang, 'hgvsg'), v.genomicHgvs ? withNote(v.genomicHgvs, 'hg38') : null, 'mono', v.genomicHgvs],
    [t(lang, 'pseudoVcf'), v.pseudoVcf, 'mono', v.pseudoVcf],
    [t(lang, 'dbsnp'), ctx.rsid, 'mono'],
    [t(lang, 'normSource'), ctx.source && ctx.source !== 'VEP' ? ctx.source : null],
    // En dernier, la ligne que le compte rendu recopie telle quelle : c'est aussi
    // la première ligne du commentaire (voir buildNomenclature, js/comment.js).
    [t(lang, 'nomenclature'), nomen, 'mono', nomen],
    // La même ligne en hg19, juste en dessous : seule la position génomique change.
    // « … » tant que la conversion et le contrôle de la référence ne sont pas finis.
    [t(lang, 'nomenclature19'), row19,
      nomen19 ? 'mono' : (h19Wait ? 'na pending' : 'na'), nomen19],
  ]);
  $('copyIdBtn').disabled = false;
  $('shareBtn').disabled = !sharedQuery;
}

/** Les deux boutons d'export DEFGEN, un par assemblage, comme sur MobiDetails. */
const DEFGEN_BUTTONS = { hg38: 'defgenHg38Btn', hg19: 'defgenHg19Btn' };

/**
 * État des boutons d'export : inactifs tant qu'une colonne du fichier peut encore se
 * remplir, puis quand le fichier ne peut pas être établi — l'infobulle dit lequel des
 * deux, et en hg19 la raison déjà affichée sur la ligne de nomenclature.
 */
function renderDefgen() {
  for (const [genome, id] of Object.entries(DEFGEN_BUTTONS)) {
    const b = $(id);
    const waiting = defgenPending(ctx, genome);
    const file = waiting.length ? null : buildDefgen(ctx, genome, HG19_FLANK);
    const why19 = genome === 'hg19' && ctx.hg19 && ctx.hg19.reason;
    b.textContent = t(lang, 'defgenExport', { genome });
    b.disabled = !file;
    if (waiting.length) b.title = t(lang, 'waitingFor', { src: pendingLabels(waiting) });
    else if (file) b.title = t(lang, 'defgenTitle', { genome });
    else b.title = why19 ? t(lang, `hg19_${why19}`) : t(lang, 'defgenNone', { genome });
  }
}

function renderNumbers() {
  const cv = ctx.clinvar;
  const cvNode = document.createElement('span');
  if (cv.count) {
    // La signification d'abord, à part : côté pathogène (Pathogenic, Likely pathogenic
    // et leur combinaison), elle se lit en gras rouge — c'est le constat qui compte.
    // « Conflicting classifications of pathogenicity » contient le mot mais reste neutre.
    const sig = document.createElement('span');
    sig.textContent = cv.significance || NA;
    if (cv.significance && /^(likely )?pathogenic/i.test(cv.significance)) sig.className = 'del';
    // Signification et nombre de soumissions mènent à la variation dans ClinVar ; les
    // accessions RCV restent du texte, à recopier.
    const head = document.createElement('span');
    head.append(sig, ` — ${t(lang, 'clinvarCount', { n: cv.count })}`);
    cvNode.append(sourceLink(head, clinvarUrl(ctx)));
    const n = document.createElement('span');
    n.className = 'note mono';
    n.textContent = `  ${cv.accessions.join(', ')}`;
    cvNode.append(n);
  } else {
    cvNode.textContent = isPending('mv') ? waitText() : NA;
    cvNode.className = isPending('mv') ? 'na pending' : 'na';
  }

  kv($('numbers'), [
    // InterVar n'est plus ici : sa classe et ses critères sont une classification
    // ACMG, et se lisent donc dans l'encart qui en parle (voir renderAcmg).
    [sourceLink(t(lang, 'clinvar'), clinvarUrl(ctx)), cvNode],
    [sourceLink(t(lang, 'domain'), ctx.domain ? uniprotDomainsUrl(ctx) : null),
      ctx.domain ? sourceLink(ctx.domain, uniprotDomainsUrl(ctx)) : orWait(ctx.domain, 'mv'),
      !ctx.domain && isPending('mv') ? 'na pending' : null],
  ]);

  const rows = [];
  for (const version of ['v4.1', 'v2.1.1']) {
    const g = ctx.gnomad[version];
    // v4.1 vient de l'API gnomAD, v2.1.1 de MyVariant : deux attentes distinctes.
    const src = version === 'v4.1' ? 'g4' : 'mv';
    const cell = (value) => (value === null || value === undefined
      ? (isPending(src) ? waitCell() : NA)
      : value);
    rows.push([
      version,
      cell(g ? g.ac : null),
      cell(g ? g.het : null),
      cell(g ? g.hom : null),
      cell(g && isNum(g.af) ? `${decimal(round(Number(g.af) * 100, 4), lang)} %` : null),
    ]);
  }
  table($('gnomadTable'),
    [t(lang, 'version'), t(lang, 'ac'), t(lang, 'het'), t(lang, 'hom'), t(lang, 'freq')], rows);
}

function renderPredictions() {
  const rows = ctx.predictions.map((p) => {
    const waiting = isPending(PRED_SOURCE[p.name] || 'mv');
    const scoreNode = document.createElement('span');
    scoreNode.textContent = waiting ? waitText() : decimal(p.score, lang);
    if (waiting) scoreNode.className = 'na pending';
    if (!waiting && p.discordant) {
      const n = document.createElement('span');
      n.className = 'note';
      n.textContent = `  ${t(lang, 'discordantNote', { v: p.discordant.join('/') })}`;
      scoreNode.append(n);
    }
    return [p.name, waiting ? waitCell() : verdictCell(p.verdict), scoreNode];
  });
  table($('predTable'), [t(lang, 'tool'), t(lang, 'verdict'), t(lang, 'score')], rows);

  const c = ctx.conservation;
  const consWaiting = isPending('mv'); // les trois scores viennent de dbNSFP
  const consScore = (v) => (consWaiting ? waitCell() : decimal(v, lang));
  table($('consTable'), [t(lang, 'tool'), t(lang, 'verdict'), t(lang, 'score')], [
    [t(lang, 'gerp'),
      consWaiting
        ? waitCell()
        : (c.gerp.conserved === null
          ? { text: t(lang, 'na'), cls: 'na' }
          : { text: t(lang, c.gerp.conserved ? 'conserved' : 'notConserved'), cls: c.gerp.conserved ? 'tol' : 'del' }),
      consScore(c.gerp.score)],
    [t(lang, 'phylop'), { text: `(${c.phylop.range})`, cls: 'na' }, consScore(c.phylop.score)],
    [t(lang, 'phastcons'), { text: `(${c.phastcons.range})`, cls: 'na' }, consScore(c.phastcons.score)],
  ]);
}

/**
 * Saut d'exon de la variation courante — calculé une fois, lu deux fois : par le
 * schéma du transcrit et par PVS1, dont il est l'entrée de l'arbre de décision.
 */
function currentSkip() {
  const s = ctx && ctx.structure;
  if (!s || !s.structure || !s.location) return null;
  return exonSkipping(s.structure, s.location);
}

/** Un titre de sous-liste dans l'encart ACMG. */
function acmgTitle(key, tag = 'h3') {
  const h = document.createElement(tag);
  h.textContent = t(lang, key);
  return h;
}

/* ---------- critères ACMG : les cases cochées ----------
 *
 * L'état appartient à l'**analyse**, pas au rendu : `render()` est rappelé à chaque
 * source qui arrive et à chaque changement de langue, et une case cochée ne doit pas
 * se décocher sous les doigts du biologiste parce que gnomAD vient de répondre. Il est
 * remis à zéro par `clearResults`, avec le reste de l'écran.
 *
 * Seules les cases **touchées** y sont gardées, sous le critère sans sa force : une case
 * laissée telle quelle suit ce que l'application propose, et un PVS1 décoché le reste si
 * la structure du transcrit en change la force.
 *
 * `acmgRows` garde, dans l'ordre affiché, ce que chaque case recopie : le bouton de
 * copie n'a ainsi rien à recalculer, et ne rend jamais autre chose que ce qui est à
 * l'écran.
 */
/** Force de PVS1 retenue par le biologiste ; `null` tant qu'il suit l'arbre. */
let pvs1Chosen = null;
let acmgTouched = new Map();
let acmgRows = [];

/** Une ligne à cocher : la case, le code, le fait ou l'intitulé, et les réserves. */
function critRow(entry, caveat) {
  const { code, fact } = entry;
  const row = document.createElement('label');
  row.className = 'crit';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = entry.on;
  box.addEventListener('change', () => {
    entry.on = box.checked;
    acmgTouched.set(acmgFamily(code), box.checked);
    refreshAcmgSelection();
  });
  const name = document.createElement('span');
  name.className = 'crit-code';
  name.textContent = code;
  const body = document.createElement('span');
  body.className = 'crit-body';
  body.textContent = fact;
  for (const note of [].concat(caveat || [])) {
    const n = document.createElement('span');
    n.className = 'crit-note';
    n.textContent = note;
    body.append(n);
  }
  entry.row = row;
  entry.name = name;
  entry.body = body;
  row.append(box, name, body);
  return row;
}

/**
 * Case d'un critère, avec son état.
 *
 * Les critères que les chiffres posent arrivent cochés : c'est ce que l'application
 * affirme, et le biologiste a besoin de pouvoir les **décocher** — un PM1 sans point
 * chaud vérifié, par exemple. Les critères conditionnels et ceux à préciser arrivent
 * décochés : personne ne les a encore posés.
 */
function critLine(code, text, caveat, byDefault) {
  const key = acmgFamily(code);
  const entry = { code, fact: text, on: acmgTouched.has(key) ? acmgTouched.get(key) : byDefault };
  acmgRows.push(entry);
  return critRow(entry, caveat);
}

/**
 * Le choix de la force de PVS1, sous sa ligne — hors du `<label>` de la case, qui n'a
 * droit qu'à un seul champ.
 *
 * L'arbre ne tranche pas tout : BRCA1 c.5467+1G>A ne touche que 3,3 % de la protéine, d'où
 * « moyen », mais ces 3,3 % sont dans le domaine BRCT et la force devient « fort ». Le
 * code choisi est celui qui s'affiche, qui se copie et que nomment les avertissements.
 *
 * `proposed` est `null` quand l'arbre n'a rien tranché : aucune force n'est alors dite
 * proposée.
 */
function strengthLine(entry, proposed) {
  const wrap = document.createElement('div');
  wrap.className = 'crit-strength';
  const label = document.createElement('label');
  label.htmlFor = 'pvs1Strength';
  label.textContent = t(lang, 'strengthLabel');
  const select = document.createElement('select');
  select.id = 'pvs1Strength';
  for (const s of PVS1_STRENGTHS) {
    const name = t(lang, s.label);
    select.append(new Option(
      s.code === proposed ? t(lang, 'strengthProposed', { s: name }) : name, s.code,
    ));
  }
  const note = document.createElement('span');
  note.className = 'help';
  const show = () => {
    select.value = entry.code;
    entry.name.textContent = entry.code;
    const p = PVS1_STRENGTHS.find((s) => s.code === proposed);
    note.textContent = p && entry.code !== proposed
      ? t(lang, 'strengthChanged', { s: t(lang, p.label) }) : '';
  };
  select.addEventListener('change', () => {
    entry.code = select.value;
    pvs1Chosen = select.value === proposed ? null : select.value;
    show();
    refreshAcmgSelection();
  });
  show();
  wrap.append(label, select, note);
  return wrap;
}

/**
 * Ce qui dépend des cases cochées : le bouton de copie et les avertissements de cumul.
 *
 * L'avertissement est écrit deux fois, et c'est voulu : en tête d'encart, où la
 * sélection se relit en entier, et sous chaque critère en cause, parce que PS3 est tout
 * en bas de la liste et que la tête n'est alors plus à l'écran. Rien n'est décoché
 * d'office : choisir lequel des deux garder revient au biologiste.
 */
function refreshAcmgSelection() {
  const picked = acmgRows.filter((r) => r.on);
  $('copyAcmgBtn').disabled = !picked.length;

  const clashes = acmgClashes(picked.map((r) => r.code), ctx.variant);
  for (const r of acmgRows) {
    r.row.classList.remove('clash-exclusive', 'clash-check');
    r.body.querySelectorAll('.crit-clash').forEach((n) => n.remove());
  }
  const box = $('acmgClash');
  box.textContent = '';
  box.hidden = !clashes.length;
  if (!clashes.length) return;

  const list = document.createElement('ul');
  for (const c of clashes) {
    const label = t(lang, c.level === 'exclusive' ? 'clashExclusive' : 'clashCheck');
    const li = document.createElement('li');
    li.className = `clash-${c.level}`;
    const head = document.createElement('strong');
    head.textContent = `${c.codes.join(' + ')} — ${label}`;
    li.append(head, ` ${t(lang, c.text)}`);
    list.append(li);
    for (const r of picked.filter((x) => c.codes.includes(x.code))) {
      const mark = document.createElement('span');
      mark.className = `crit-clash clash-${c.level}`;
      mark.textContent = t(lang, c.level === 'exclusive' ? 'clashRowExclusive' : 'clashRowCheck', {
        codes: c.codes.filter((x) => x !== r.code).join(', '),
      });
      r.row.classList.add(`clash-${c.level}`);
      r.body.append(mark);
    }
  }
  box.append(list);
}

/** Une ligne libre de l'encart : texte gris, éventuellement en avertissement. */
function acmgNote(text, cls = 'help') {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = text;
  return p;
}

/**
 * Le référentiel français sur lequel ces critères se pondèrent.
 *
 * Le panneau rend des critères et refuse d'en tirer une classe : il doit donc dire où
 * se trouve la doctrine qui, elle, la tire — seuils de fréquence, usage des données
 * prédictives, ségrégation, puis classification. C'est le document du Réseau NGS-Diag
 * (ANPGM), celui qui s'applique aux comptes rendus que cette page sert à écrire.
 */
const ANPGM_URL = 'https://anpgm.fr/media/documents/BP-NGSDiag_001_Interpretation_Variants_v2.pdf';

function acmgRefLine() {
  const p = document.createElement('p');
  p.className = 'help';
  const a = document.createElement('a');
  a.href = ANPGM_URL;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = t(lang, 'acmgRefLabel');
  p.append(t(lang, 'acmgRefIntro'), a);
  return p;
}

/**
 * Encart « Classification ACMG ».
 *
 * Trois listes et un contrôle, dans cet ordre, et c'est l'ordre qui porte le sens :
 * ce que les chiffres étayent, ce que seul le biologiste peut poser, ce qu'aucune
 * source interrogée ici ne sait dire — puis le verdict automatique d'InterVar, à
 * titre de contrôle et non de conclusion.
 *
 * Aucune classe n'est calculée (voir js/acmg.js) : la seule classe de l'application
 * reste celle du formulaire, et les deux notes du bas disent pourquoi.
 */
function renderAcmg() {
  const box = $('acmg');
  box.textContent = '';
  acmgRows = [];
  const { supported, waiting, predictions } = buildAcmg(ctx, {
    lang,
    gnomadVersion: $('gnomadVersion').value,
    skip: currentSkip(),
  });

  // Deux listes, et la frontière compte autant que leur contenu : ce qu'un chiffre
  // suffit à poser, puis ce qu'il ne fait que suggérer tant que la maladie n'a pas
  // tranché (voir `crit`, js/acmg.js).
  const firm = supported.filter((c) => !c.conditional);
  const conditional = supported.filter((c) => c.conditional);
  const critList = (list, byDefault) => {
    const wrap = document.createElement('div');
    wrap.className = 'crit-list';
    list.forEach((c) => {
      const isPvs1 = acmgFamily(c.code) === 'PVS1';
      wrap.append(critLine((isPvs1 && pvs1Chosen) || c.code, c.fact, c.caveat, byDefault));
      if (isPvs1) {
        wrap.append(strengthLine(acmgRows[acmgRows.length - 1], c.conditional ? null : c.code));
      }
    });
    return wrap;
  };

  box.append(acmgTitle('acmgSupportedTitle'));
  if (firm.length) {
    box.append(critList(firm, true));
  } else if (conditional.length) {
    box.append(acmgNote(t(lang, 'acmgNoneFirm')));
  } else {
    // Rien d'étayé : dire si c'est parce qu'on attend encore, ou parce que les
    // chiffres sont là et ne portent aucun critère. Les deux ne se valent pas.
    box.append(acmgNote(waiting.length
      ? t(lang, 'waitingFor', { src: pendingLabels(waiting) })
      : t(lang, 'acmgNone'), waiting.length ? 'help pending' : 'help'));
  }
  if (conditional.length) {
    box.append(acmgTitle('acmgConditionalTitle'), critList(conditional, false));
  }
  // Des critères sont posés mais une source manque encore : le dire, sinon la liste
  // paraît close alors qu'elle peut encore s'allonger.
  if (supported.length && waiting.length) {
    box.append(acmgNote(t(lang, 'waitingFor', { src: pendingLabels(waiting) }), 'help pending'));
  }

  /* Tout le reste, dans le plan du référentiel ANPGM : une rubrique par titre, et des
   * cases que le biologiste coche au vu du dossier. Les prédictions y figurent sans
   * case, parce qu'elles sont déjà étayées plus haut (voir TO_SPECIFY, js/acmg.js). */
  box.append(acmgTitle('acmgToSpecifyTitle'), acmgNote(t(lang, 'acmgToSpecifyHelp')));
  for (const section of TO_SPECIFY) {
    box.append(acmgTitle(section.topic, 'h4'));
    // La rubrique des prédictions n'a pas de case : l'application l'a remplie, et sa
    // phrase dit quel critère elle en a tiré (voir `predictionsLine`, js/acmg.js).
    if (section.computed === 'predictions') {
      const late = ['mv', 'splice'].filter((k) => isPending(k));
      box.append(predictions
        ? acmgNote(predictions)
        : acmgNote(t(lang, 'waitingFor', { src: pendingLabels(late) }), 'help pending'));
    }
    if (section.note) box.append(acmgNote(t(lang, section.note)));
    if (!section.criteria.length) continue;
    const wrap = document.createElement('div');
    wrap.className = 'crit-list';
    section.criteria.forEach((c) => wrap.append(
      critLine(c.code, t(lang, c.label), c.note ? t(lang, c.note) : null, false),
    ));
    box.append(wrap);
  }

  box.append(acmgTitle('acmgControlTitle'));
  const iv = ctx.intervar;
  const ivDl = document.createElement('dl');
  ivDl.className = 'kv';
  const ivValue = iv
    ? withNote(`${iv.label}${iv.class ? ` — ${t(lang, 'classShort')} ${iv.class}` : ''}`,
      iv.criteria.length ? iv.criteria.join(' ') : null)
    : (isPending('iv') ? waitText() : NA);
  kv(ivDl, [[t(lang, 'intervar'), ivValue, iv ? null : (isPending('iv') ? 'na pending' : 'na')]]);
  box.append(ivDl);
  // Pas de critère InterVar sur un indel : le service répond un corps vide, et une
  // ligne « n.a. » sans explication laisserait croire à une panne.
  if (!iv && !isPending('iv') && ctx.variant.ref && ctx.variant.ref.length !== ctx.variant.alt.length) {
    box.append(acmgNote(t(lang, 'acmgIntervarNote')));
  }

  box.append(acmgNote(t(lang, 'acmgNoVerdict'), 'help warn-note'));
  box.append(acmgRefLine());
  box.append(acmgNote(t(lang, 'acmgNoPp5')));
  refreshAcmgSelection();
}

function renderPhenotypes() {
  const box = $('phenotypes');
  box.textContent = '';
  const list = ctx.phenotypes.phenotypes || [];
  if (!list.length) {
    if (isPending('phenotypes', 'gene')) {
      const p = document.createElement('p');
      p.className = 'help pending';
      p.textContent = t(lang, 'phenotypesPending');
      box.append(p);
      return;
    }
    box.textContent = NA;
    return;
  }
  const src = document.createElement('p');
  src.className = 'help';
  src.textContent = `${t(lang, 'source')} : ${ctx.phenotypes.source}`;
  const ul = document.createElement('ul');
  ul.className = 'phenos';
  list.forEach((p) => {
    const li = document.createElement('li');
    const modes = p.inheritance || (p.inheritances || []).join(' / ');
    li.textContent = `${(lang === 'fr' && p.nameFr) || p.name}${p.mim ? ` (MIM #${p.mim})` : ''}${modes ? ` — ${modes}` : ''}`;
    const notes = lang !== 'fr' ? [] : [
      p.sourceFr === 'traduction' && t(lang, 'phenoUnreviewed'),
      p.repete && t(lang, 'phenoRepeated'),
    ].filter(Boolean);
    if (notes.length) {
      const note = document.createElement('small');
      note.className = 'help';
      note.textContent = ` (${notes.join(', ')})`;
      li.append(note);
    }
    ul.append(li);
  });
  box.append(src, ul);
}

/* ---------- structure exonique ---------- */

/**
 * Où tombe la variation dans la structure du gène, et à combien de paires de bases
 * de la jonction la plus proche.
 *
 * La conséquence rendue par VEP ne répond pas à cette question : « faux-sens » ne dit
 * pas si le nucléotide touché est le dernier de son exon, et « exon 5/11 » ne dit pas
 * où dans l'exon. Les chiffres sont donc écrits avant les schémas — ce sont eux la
 * réponse, le dessin ne fait que la rendre lisible d'un coup d'œil.
 */
function renderStructure() {
  const box = $('structure');
  box.textContent = '';
  const s = ctx.structure;

  // Rien à dessiner : soit la source est encore en vol, soit UCSC ne connaît pas ce
  // transcrit. Le panneau le dit plutôt que de disparaître — un panneau absent
  // laisserait croire que la question de la bordure ne se pose pas.
  if (!s || !s.structure || !s.location) {
    const waiting = isPending('struct');
    const p = document.createElement('p');
    p.className = waiting ? 'help pending' : 'help';
    p.textContent = t(lang, waiting ? 'structPending' : 'structNone');
    box.append(p);
    return;
  }

  const st = s.structure;
  const loc = s.location;
  const site = (k) => t(lang, k === 'donor' ? 'siteDonor' : 'siteAcceptor');
  const bp = (n) => t(lang, 'bpShort', { n: decimal(String(n), lang) });

  // Les avertissements d'abord : ils disent de quoi parle le schéma.
  for (const [cond, key, vars] of [
    [s.mismatch, 'structMismatch', s.mismatch || {}],
    [s.versionMismatch, 'structVersion', { tx: s.versionMismatch }],
  ]) {
    if (!cond) continue;
    const p = document.createElement('p');
    p.className = 'help warn-note';
    p.textContent = t(lang, key, vars);
    box.append(p);
  }

  const rows = [];
  let edgeLabel = null;
  let edgeText = '';
  let edgeKind = '';

  if (loc.kind === 'exon') {
    rows.push([t(lang, 'structPos'), t(lang, 'structPosExon', {
      n: loc.exon, total: st.total, len: decimal(String(loc.exonLength), lang), i: loc.offsetInExon,
    })]);
    rows.push([t(lang, 'structAcceptor'),
      loc.dist5 === null ? t(lang, 'structFirstExon') : bp(loc.dist5),
      loc.dist5 !== null && loc.dist5 < 3 ? 'del' : null]);
    rows.push([t(lang, 'structDonor'),
      loc.dist3 === null ? t(lang, 'structLastExon') : bp(loc.dist3),
      loc.dist3 !== null && loc.dist3 < 3 ? 'del' : null]);
    edgeLabel = t(lang, 'structEdge');
    if (!loc.nearest) edgeText = t(lang, 'edgeExonOnly');
    else {
      const vars = { n: decimal(String(loc.nearest.dist), lang), site: site(loc.nearest.side) };
      // « à 0 pb du site donneur » se lit mal pour ce qui est le cas le plus net :
      // la variation est posée sur la base de bordure.
      const key = loc.edge !== 'edge' ? (loc.edge === 'near' ? 'edgeExonNear' : 'edgeExonInside')
        : (loc.nearest.dist === 0 ? 'edgeExonOn' : 'edgeExonEdge');
      edgeText = t(lang, key, vars);
      edgeKind = loc.edge === 'edge' ? 'alert' : (loc.edge === 'near' ? 'no' : '');
    }
  } else if (loc.kind === 'intron') {
    const b = intronBounds(st, loc.intron);
    rows.push([t(lang, 'structPos'), t(lang, 'structPosIntron', {
      n: loc.intron, total: st.total - 1,
      len: decimal(String(b ? b.end - b.start + 1 : 0), lang),
    })]);
    rows.push([t(lang, 'structDonor'), `+${decimal(String(loc.offsetDonor), lang)}`,
      loc.offsetDonor <= 2 ? 'del' : null]);
    rows.push([t(lang, 'structAcceptor'), `−${decimal(String(loc.offsetAcceptor), lang)}`,
      loc.offsetAcceptor <= 2 ? 'del' : null]);
    edgeLabel = t(lang, 'structSpliceSite');
    const vars = {
      n: decimal(String(loc.nearest.offset), lang),
      site: site(loc.nearest.side),
      sign: loc.nearest.side === 'donor' ? '+' : '−',
    };
    edgeText = t(lang, loc.edge === 'canonical' ? 'edgeIntronCanonical'
      : (loc.edge === 'splice' ? 'edgeIntronSplice' : 'edgeIntronDeep'), vars);
    edgeKind = loc.edge === 'canonical' ? 'alert' : (loc.edge === 'splice' ? 'no' : '');
  } else if (loc.kind === 'junction') {
    rows.push([t(lang, 'structPos'), t(lang, 'structPosJunction', {
      n: loc.exon, total: st.total,
    })]);
    edgeLabel = t(lang, 'structEdge');
    edgeText = t(lang, 'edgeJunctionOn');
    edgeKind = 'alert';
  } else {
    rows.push([t(lang, 'structPos'), t(lang, 'structOutside')]);
  }

  if (edgeLabel) {
    const node = document.createElement('span');
    node.append(badge(edgeText, edgeKind));
    rows.push([edgeLabel, node]);
  }

  /* Saut d'exon : la phase, quand un site d'épissage est en cause.
   *
   * Sa place est ici et non plus haut : les lignes précédentes disent *où* est la
   * variation, celle-ci ce qu'il adviendrait du cadre de lecture si le site atteint
   * faisait sauter son exon. L'exon concerné est nommé parce qu'il n'est pas toujours
   * celui des lignes du dessus — côté accepteur, c'est l'exon suivant. */
  const skip = currentSkip();
  if (skip) {
    const ex = t(lang, skip.exons.length === 1 ? 'skipExonOne' : 'skipExonMany',
      { n: skip.exons[0], list: skip.exons.join(', ') });
    const context = [
      skip.side && skip.side !== 'both' ? t(lang, 'skipSite', { site: site(skip.side) }) : null,
      skip.coding ? t(lang, 'skipCodingBp', { n: decimal(String(skip.coding), lang) }) : null,
    ].filter(Boolean).join(', ');
    const vars = {
      ex,
      ctx: context,
      aa: skip.residues === null ? '' : t(lang, skip.residues === 1 ? 'skipAaOne' : 'skipAaMany',
        { n: decimal(String(skip.residues), lang) }),
      what: skip.carries
        .map((c) => t(lang, c === 'start' ? 'skipAtg' : 'skipStopCodon'))
        .join(t(lang, 'skipAnd')),
    };
    // Hors d'un site canonique ou d'une jonction emportée, l'atteinte du site n'est que
    // possible : la conséquence se signale en avertissement, pas en alerte.
    const severe = skip.certain ? 'alert' : 'no';
    const [key, kind] = !skip.coding ? ['skipNoncoding', '']
      : skip.carries.length ? ['skipCarries', severe]
        : skip.inFrame ? ['skipInFrame', '']
          : ['skipOutFrame', severe];
    const node = document.createElement('span');
    node.append(badge(t(lang, key, vars), kind));
    rows.push([t(lang, 'structSkip'), node]);
  }

  const dl = document.createElement('dl');
  dl.className = 'kv';
  kv(dl, rows);
  box.append(dl);

  // Les deux schémas, chacun dans un conteneur qui défile : sur un écran étroit, un
  // SVG mis à l'échelle de la largeur rendrait ses étiquettes illisibles.
  const figure = (titleKey, node) => {
    const h = document.createElement('h3');
    h.textContent = t(lang, titleKey);
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap sch-wrap';
    wrap.append(node);
    box.append(h, wrap);
  };
  figure('schemaGene', geneSchema(st, loc, { lang, skip }));
  if (loc.kind === 'exon' || loc.kind === 'intron' || loc.kind === 'junction') {
    figure('schemaZoom', zoomSchema(st, loc, { lang }));
  }

  for (const key of ['schemaScaleNote', 'structHelp', skip && 'skipHelp'].filter(Boolean)) {
    const p = document.createElement('p');
    p.className = 'help';
    p.textContent = t(lang, key);
    box.append(p);
  }
}

function renderLinks() {
  const box = $('links');
  box.textContent = '';
  const links = buildLinks(ctx, { lang });
  const groups = LINK_GROUPS[lang];
  for (const [key, title] of Object.entries(groups)) {
    const items = links.filter((l) => l.group === key);
    if (!items.length) continue;
    const wrap = document.createElement('div');
    wrap.className = 'link-group';
    const h = document.createElement('h3');
    h.textContent = title;
    const list = document.createElement('div');
    list.className = 'link-list';
    items.forEach((l) => {
      const el = document.createElement(l.url ? 'a' : 'span');
      if (l.url) {
        el.href = l.url;
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
      }
      el.textContent = l.label;
      // Un lien sans URL parce que sa source n'a pas encore répondu ne doit pas
      // annoncer « données manquantes » : uniprot, MIM et GeneID viennent de
      // genenames, le rsid de gnomAD ou MyVariant, l'identifiant de MobiDetails.
      const waiting = !l.url && isPending('gene', 'mobi', 'mv', 'g4');
      const note = l.url ? l.note : (waiting ? waitText() : t(lang, 'noLinkData'));
      if (note) {
        const n = document.createElement('span');
        n.className = waiting ? 'note pending' : 'note';
        n.textContent = note;
        el.append(n);
      }
      list.append(el);
    });
    wrap.append(h, list);
    box.append(wrap);
  }
}

function currentClass() {
  const el = document.querySelector('input[name=vclass]:checked');
  return el ? Number(el.value) : 3;
}

/** Nom lisible des sources, pour dire ce qui manque encore. */
const SOURCE_LABELS = {
  mv: 'MyVariant', g4: 'gnomAD', splice: 'SpliceAI', iv: 'InterVar',
  gene: 'genenames', phenotypes: 'Monarch', struct: 'UCSC', mobi: 'MobiDetails',
  ens: 'Ensembl', hg19: 'Ensembl (hg19)', constraint: 'gnomAD (pLI, LOEUF)',
};

function pendingLabels(keys = ctx.pending) {
  return (keys || []).map((k) => SOURCE_LABELS[k] || k).join(', ');
}

/**
 * Le commentaire n'est **pas** rédigé tant qu'une source manque.
 *
 * C'est le seul bloc qui ne s'affiche pas progressivement, et c'est volontaire : une
 * version partielle écrirait « absente des bases de données de populations contrôle »
 * simplement parce que gnomAD n'a pas encore répondu. Le bouton Copier reste donc
 * désactivé jusqu'à ce que tout soit arrivé.
 */
function renderComment() {
  // `pendingComment` et non `pending` : la structure exonique n'est que dessinée, et
  // la faire attendre retarderait le commentaire sans changer un mot de son texte
  // (voir assemble, dans js/annotate.js).
  const waiting = Boolean(ctx.pendingComment && ctx.pendingComment.length);
  $('comment').value = waiting
    ? t(lang, 'commentPending', { src: pendingLabels(ctx.pendingComment) })
    : buildComment(ctx, {
      lang,
      variantClass: currentClass(),
      gnomadVersion: $('gnomadVersion').value,
    });
  $('comment').classList.toggle('awaiting', waiting);
  $('copyBtn').disabled = waiting;
  $('regenBtn').disabled = waiting;
}

function render() {
  renderIdentity();
  renderDefgen();
  renderStructure();
  renderNumbers();
  renderPredictions();
  renderAcmg();
  renderPhenotypes();
  renderLinks();
  renderComment();
  $('results').hidden = false;
}

/**
 * Efface l'écran de résultats.
 *
 * Appelé au début de **chaque** analyse. Sans cela, les panneaux du variant
 * précédent restaient affichés pendant toute la normalisation du suivant — une
 * seconde quand tout va bien, dix quand une source tarde — et rien ne disait
 * qu'ils ne décrivaient pas le variant que l'on venait de saisir. Le commentaire
 * du variant précédent restait même copiable. En diagnostic, cette confusion est
 * inacceptable : l'écran ne doit jamais montrer les chiffres d'un variant sous
 * l'identité d'un autre.
 */
function clearResults() {
  ctx = null;
  acmgTouched = new Map();
  pvs1Chosen = null;
  acmgRows = [];
  $('acmgClash').textContent = '';
  $('acmgClash').hidden = true;
  $('results').hidden = true;
  ['identity', 'structure', 'numbers', 'gnomadTable', 'predTable', 'consTable', 'acmg',
    'phenotypes', 'links']
    .forEach((id) => { $(id).textContent = ''; });
  $('comment').value = '';
  $('comment').classList.remove('awaiting');
  $('copyIdBtn').disabled = true;
  $('shareBtn').disabled = true;
  Object.values(DEFGEN_BUTTONS).forEach((id) => { $(id).disabled = true; });
  $('copyBtn').disabled = true;
  $('copyAcmgBtn').disabled = true;
  $('regenBtn').disabled = true;
}

/* ---------- messages ---------- */

function message(text, kind = 'info') {
  const el = $('message');
  if (!text) { el.hidden = true; el.textContent = ''; return; }
  el.hidden = false;
  el.textContent = text;
  el.className = `message${kind === 'error' ? ' error' : ''}${kind === 'progress' ? ' progress' : ''}`;
}

function setBusy(on) {
  busy = on;
  $('submitBtn').disabled = on;
  $('submitBtn').textContent = t(lang, on ? 'analysing' : 'analyse');
  exampleButtons.forEach((b) => { b.disabled = on; });
}

// Compteur d'avancement : une analyse peut durer quelques secondes, et plus encore
// quand une source tarde. Sans retour visible, la page paraît figée.
let progressTimer = null;
let progressStage = 'progressNormalising';
let progressStart = 0;
let progressDetail = '';

function progressText() {
  const secs = Math.round((Date.now() - progressStart) / 1000);
  return t(lang, progressStage, { s: secs }) + (progressDetail ? ` — ${progressDetail}` : '');
}

function startProgress() {
  progressStart = Date.now();
  progressStage = 'progressNormalising';
  progressDetail = '';
  const tick = () => message(progressText(), 'progress');
  tick();
  progressTimer = setInterval(tick, 1000);
}

function setProgressStage(stage) {
  progressStage = stage;
  if (progressTimer) message(progressText(), 'progress');
}

/** Détail de l'attente : les sources qui n'ont pas encore répondu. */
function setProgressDetail(text) {
  progressDetail = text || '';
  if (progressTimer) message(progressText(), 'progress');
}

function stopProgress() {
  if (progressTimer) clearInterval(progressTimer);
  progressTimer = null;
  progressDetail = '';
}

/** Garde-fou global : une analyse ne doit jamais rester suspendue indéfiniment. */
function withDeadline(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('DEADLINE')), ms)),
  ]);
}

/* ---------- analyse ---------- */

async function run() {
  if (busy) return;
  const query = $('variantInput').value.trim();
  // Toute nouvelle soumission efface l'écran — y compris quand la saisie est
  // refusée d'emblée : un message d'erreur posé au-dessus des résultats du variant
  // précédent laisse croire qu'ils décrivent celui que l'on vient de taper.
  clearResults();
  const parsed = parseInput(query);
  if (parsed.kind === 'empty') { message(t(lang, 'errEmpty'), 'error'); return; }
  if (parsed.kind === 'unknown') { message(t(lang, 'errUnknown'), 'error'); return; }
  sharedQuery = query;
  syncUrl();

  setBusy(true);
  message('');
  startProgress();
  try {
    const variant = await withDeadline(
      normalize(parsed, {
        onProgress: (what) => setProgressStage(what === 'fallbackFailed'
          ? 'progressFallbackFailed'
          : 'progressFallback'),
      }),
      60000,
    );
    setProgressStage('progressAnnotating');

    // Affichage progressif : le premier `onPartial` est émis avant tout appel aux
    // bases, donc l'identité du variant — gène, transcrit, HGVS, exon — s'affiche dès
    // la normalisation (~40 ms avec VEP). Chaque source qui arrive complète le tableau.
    ctx = await withDeadline(annotate(variant, {
      omimKey: store.get('vt.omimKey') || null,
      mobiKey: store.get('vt.mobiKey') || null,
      onPartial: (partial) => {
        ctx = partial;
        render();
        if (partial.pending && partial.pending.length) {
          setProgressDetail(t(lang, 'waitingFor', { src: pendingLabels() }));
        }
      },
    }), 60000);
    stopProgress();
    render();

    const notes = [];
    // Le transcrit n'a pas été saisi : le dire d'abord, car tout le reste — la
    // nomenclature c., l'exon, le commentaire — est écrit sur celui-là.
    const assumed = ctx.variant && ctx.variant.transcriptAssumed;
    if (assumed) {
      if (assumed.asked && assumed.gene && assumed.asked !== assumed.gene.toUpperCase()) {
        notes.push(t(lang, 'geneRenamed', { asked: assumed.asked, gene: assumed.gene }));
      }
      notes.push(t(lang, assumed.from === 'gene' ? 'transcriptFromGene' : 'transcriptFromGenomic',
        { tx: assumed.transcript, gene: assumed.gene }));
    }
    if (ctx.source && ctx.source !== 'VEP') {
      // Deux messages, parce que le repli a deux qualités : le type de variation est
      // soit établi sur la structure exonique, soit encore déduit des nomenclatures.
      const typed = ctx.variant && ctx.variant.varTypeFrom === 'structure';

      // Le contrôle gnomAD n'est rapporté que sur le chemin de repli : sur le chemin
      // normal il comparerait l'annotation VEP d'Ensembl à celle, plus ancienne, que
      // gnomAD en a tirée — un écart ne dirait alors rien de la variation.
      const chk = ctx.varTypeCheck;

      // Rien à vérifier : transcrit saisi par l'utilisateur, type établi sur la
      // structure exonique et confirmé par gnomAD. Le bandeau ne parlerait que de la
      // mécanique (quel service a gagné la course contre VEP, souvent pour quelques
      // centaines de ms) ; la source reste lisible dans « Source de normalisation ».
      const nothingToCheck = typed && chk && chk.agrees && !assumed;
      if (!nothingToCheck) {
        notes.push(t(lang, typed ? 'fallbackSourceTyped' : 'fallbackSource', { src: ctx.source }));
      }

      if (chk && chk.agrees) {
        if (!nothingToCheck) notes.push(t(lang, 'varTypeConfirmed'));
      } else if (chk) {
        notes.push(t(lang, 'varTypeMismatch', {
          mine: varTypeLabel(ctx.variant, lang) || ctx.variant.varType,
          theirs: varTypeLabel({ varType: chk.term }, lang) || chk.term,
        }));
      }
    }
    if (ctx.degraded === 'CONSEQUENCE_UNKNOWN') notes.push(t(lang, 'degradedConsequence'));
    if (ctx.notFoundInMyVariant) notes.push(t(lang, 'notFound'));
    const failed = Object.keys(ctx.errors);
    if (failed.length) notes.push(`${t(lang, 'errSources')} : ${failed.join(', ')}`);
    message(notes.join(' · '));
  } catch (e) {
    stopProgress();
    const msg = String(e && e.message ? e.message : e);
    const code = e && e.code;
    // Délai global dépassé mais des sources ont répondu : on garde ce qui est affiché
    // plutôt que de tout effacer — l'utilisateur voit au moins l'identité et les
    // chiffres arrivés, et le commentaire reste volontairement non rédigé.
    if (msg === 'DEADLINE' && ctx && ctx.variant) {
      message(t(lang, 'errTimeout'), 'error');
      setBusy(false);
      return;
    }
    // Les codes d'abord : le message d'une panne de normalisation agrège les causes
    // des deux services et contient donc parfois « Failed to fetch » ou « VEP: … »,
    // qui ne doivent pas détourner le diagnostic vers une branche moins précise.
    if (code === 'GENE_UNKNOWN') message(t(lang, 'errGeneUnknown', { gene: e.gene }), 'error');
    else if (code === 'GENE_NO_MANE') message(t(lang, 'errGeneNoMane', { gene: e.gene }), 'error');
    else if (code === 'GENE_SOURCES_DOWN') message(t(lang, 'errGeneSourcesDown', { gene: e.gene }), 'error');
    else if (code === 'SOURCES_UNAVAILABLE') message(t(lang, 'errSourcesDown', { msg }), 'error');
    else if (code === 'NO_MANE_TRANSCRIPT') message(t(lang, 'errNoMane', { msg }), 'error');
    else if (code === 'VARIANT_REJECTED') message(t(lang, 'errRejected', { msg }), 'error');
    else if (msg === 'DEADLINE') message(t(lang, 'errTimeout'), 'error');
    else if (msg === 'EMPTY_INPUT') message(t(lang, 'errEmpty'), 'error');
    else if (msg === 'UNRECOGNISED_INPUT') message(t(lang, 'errUnknown'), 'error');
    else if (/Failed to fetch|NetworkError|load failed/i.test(msg)) message(t(lang, 'errNetwork'), 'error');
    else if (msg.startsWith('VEP')) message(t(lang, 'errVep', { msg }), 'error');
    else message(t(lang, 'errGeneric', { msg }), 'error');
    clearResults();
  } finally {
    stopProgress();
    setBusy(false);
  }
}

/* ---------- événements ---------- */

/**
 * Ouvre les connexions TLS vers les services au premier contact avec le champ de
 * saisie — donc pendant que le variant est tapé, et non pendant l'analyse.
 *
 * Un `preconnect` posé dans le `<head>` serait inutile : les navigateurs ferment une
 * connexion préouverte restée inutilisée au bout d'une dizaine de secondes, bien
 * avant qu'un variant soit saisi. Les origines ne sont retenues que si elles sont
 * interrogées à **chaque** analyse : ouvrir une connexion vers un repli qui ne sert
 * presque jamais coûterait plus qu'elle ne rapporte.
 */
const WARM_ORIGINS = [
  'https://rest.ensembl.org',
  'https://myvariant.info',
  'https://rest.genenames.org',
  'https://api.monarchinitiative.org',
  'https://gnomad.broadinstitute.org',
  'https://wintervar.wglab.org',
  'https://api.genome.ucsc.edu',
];
let warmed = false;

function warmUp() {
  if (warmed) return;
  warmed = true;
  for (const origin of WARM_ORIGINS) {
    const l = document.createElement('link');
    l.rel = 'preconnect';
    l.href = origin;
    l.crossOrigin = 'anonymous'; // les appels sont des requêtes CORS : même pool de connexions
    document.head.append(l);
  }
}

// Un échec est sans conséquence ici : l'analyse réessaie, puis garde les noms anglais.
chargeMaladiesFr().catch(() => {});

$('variantInput').addEventListener('focus', warmUp, { once: true });
$('variantInput').addEventListener('input', warmUp, { once: true });

$('queryForm').addEventListener('submit', (e) => { e.preventDefault(); run(); });

// Exemples : la saisie est remplie et analysée d'un clic. La classe cochée n'est pas
// touchée — une classe 5 posée par un exemple resterait cochée pour la variation
// suivante, et passerait dans son commentaire.
exampleButtons.forEach((b) => {
  b.addEventListener('pointerenter', warmUp, { once: true });
  b.addEventListener('click', () => {
    $('variantInput').value = b.dataset.example;
    run();
  });
});

$('langToggle').addEventListener('click', () => {
  lang = lang === 'fr' ? 'en' : 'fr';
  store.set('vt.lang', lang);
  applyLang();
  if (sharedQuery) syncUrl();
});

$('settingsToggle').addEventListener('click', () => {
  const p = $('settings');
  p.hidden = !p.hidden;
  if (!p.hidden) $('themeSelect').focus();
});

$('themeSelect').addEventListener('change', () => chooseTheme($('themeSelect').value));
$('themeToggle').addEventListener('click', () => {
  chooseTheme(THEMES[(THEMES.indexOf(currentTheme()) + 1) % THEMES.length]);
});
// Choix fait dans un autre onglet.
window.addEventListener('storage', (e) => {
  if (e.key === 'vt.theme' || e.key === null) applyTheme(store.get('vt.theme'));
});

$('saveKeys').addEventListener('click', () => {
  store.set('vt.omimKey', $('omimKey').value.trim());
  store.set('vt.mobiKey', $('mobiKey').value.trim());
  store.set('vt.gnomadVersion', $('gnomadVersion').value);
  $('keysStatus').textContent = t(lang, 'saved');
  setTimeout(() => { $('keysStatus').textContent = ''; }, 2000);
});

$('clearKeys').addEventListener('click', () => {
  ['vt.omimKey', 'vt.mobiKey'].forEach(store.del);
  $('omimKey').value = '';
  $('mobiKey').value = '';
  $('keysStatus').textContent = t(lang, 'saved');
  setTimeout(() => { $('keysStatus').textContent = ''; }, 2000);
});

$('gnomadVersion').addEventListener('change', () => {
  store.set('vt.gnomadVersion', $('gnomadVersion').value);
  if (ctx) renderComment();
});

// L'étiquette Epi2Diag ne dit « le projet recherche des échantillons de classe 4 ou 5 »
// qu'en face d'une classe 4 ou 5 : l'identité se redessine donc avec le commentaire.
$('classGroup').addEventListener('change', () => {
  if (sharedQuery) syncUrl();
  if (ctx) { renderIdentity(); renderComment(); }
});
$('regenBtn').addEventListener('click', () => { if (ctx) renderComment(); });

/**
 * Copie, avec repli sur `execCommand` : l'API presse-papier demande un contexte
 * sécurisé, et la page s'ouvre aussi en `file://` pendant les essais.
 */
async function copyToClipboard(text, btn, idle, done) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy'); } finally { ta.remove(); }
  }
  btn.textContent = done;
  setTimeout(() => { btn.textContent = idle; }, 1500);
}

$('copyBtn').addEventListener('click', () => copyToClipboard(
  $('comment').value, $('copyBtn'), t(lang, 'copy'), t(lang, 'copied'),
));
$('copyAcmgBtn').addEventListener('click', () => {
  if (!ctx) return;
  // Ce qui est coché, et dans l'ordre affiché : le presse-papier ne doit jamais rendre
  // autre chose que ce que le biologiste a sous les yeux.
  const picked = acmgRows.filter((r) => r.on);
  copyToClipboard(acmgText(picked), $('copyAcmgBtn'), t(lang, 'acmgCopy'), t(lang, 'copied'));
});
$('shareBtn').addEventListener('click', () => {
  if (sharedQuery) copyToClipboard(shareUrl(), $('shareBtn'), t(lang, 'shareLink'), t(lang, 'copied'));
});
$('copyIdBtn').addEventListener('click', () => {
  // Exactement la valeur du bouton ⧉ de la ligne « Nomenclature complète » : la
  // ligne que le compte rendu recopie (voir buildNomenclature, js/comment.js).
  if (ctx && ctx.variant) {
    copyToClipboard(buildNomenclature(ctx.variant), $('copyIdBtn'), t(lang, 'copyHgvs'), t(lang, 'copied'));
  }
});

/** Remet un fichier texte au navigateur, sans passer par un serveur. */
function downloadText(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  // Révoquée plus tard : certains navigateurs lisent l'URL après le clic.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

Object.entries(DEFGEN_BUTTONS).forEach(([genome, id]) => {
  $(id).addEventListener('click', () => {
    const file = ctx && buildDefgen(ctx, genome, HG19_FLANK);
    if (file) downloadText(file.name, file.content, 'text/csv;charset=utf-8');
  });
});

/* ---------- démarrage ---------- */

// Le thème est déjà posé par le script de l'en-tête (index.html) : applyLang() n'en montre
// que le choix.
$('omimKey').value = store.get('vt.omimKey');
$('mobiKey').value = store.get('vt.mobiKey');
$('gnomadVersion').value = store.get('vt.gnomadVersion', 'v4.1');
// La saisie n'est pas conservée d'une visite à l'autre : une page rouverte part
// vide, sans variation d'un dossier précédent. L'ancienne clé est effacée chez ceux
// qui l'avaient encore. Partager une variation passe par l'URL (?v=…).
store.del('vt.lastQuery');
// Aucun résultat à l'ouverture : Copier et Régénérer n'ont rien à opérer.
clearResults();
applyLang();

// Partage d'un variant par l'URL : ?v=chr17-7675088-C-T&class=5&lang=fr
const params = new URLSearchParams(location.search);
if (params.get('lang') === 'fr' || params.get('lang') === 'en') {
  lang = params.get('lang');
  applyLang();
}
if (params.get('class')) {
  const el = document.querySelector(`input[name=vclass][value="${params.get('class')}"]`);
  if (el) el.checked = true;
}
if (params.get('v')) {
  $('variantInput').value = params.get('v');
  run();
}
