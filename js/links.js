// Liens : boutons de l'UserForm et liens cachés (module Liens du VBA).
// Un lien dont les données manquent (rs absent, pas de clé MobiDetails…) est
// renvoyé avec url = null : l'interface l'affiche désactivé plutôt que de le cacher.

const enc = encodeURIComponent;

/** Nomenclature complète `NM_…(GÈNE):c.…`, celle qu'on cherche dans ClinVar. */
function fullNomen(v) {
  const cPart = v.hgvsc ? v.hgvsc.split(':').slice(1).join(':') : null;
  return cPart && v.transcript ? `${v.transcript}(${v.gene}):${cPart}` : v.hgvsc;
}

/**
 * La variation dans ClinVar : sa page propre quand MyVariant donne le VariationID,
 * sinon une recherche sur la nomenclature complète.
 */
export function clinvarUrl(ctx) {
  const id = ctx.clinvar && ctx.clinvar.variationId;
  if (id) return `https://www.ncbi.nlm.nih.gov/clinvar/variation/${enc(id)}/`;
  const nomen = ctx.variant ? fullNomen(ctx.variant) : null;
  return nomen ? `https://www.ncbi.nlm.nih.gov/clinvar/?term=${enc(nomen)}` : null;
}

/** La section « Family & Domains » de l'entrée UniProt du gène. */
export function uniprotDomainsUrl(ctx) {
  const acc = ctx.gene && ctx.gene.uniprot;
  return acc ? `https://www.uniprot.org/uniprotkb/${enc(acc)}/entry#family_and_domains` : null;
}

/**
 * La variation dans ExonPrimer batch, par son paramètre `?v=`.
 *
 * Ses amorces sont établies sur le transcrit MANE Select, et sa recherche ne lit que
 * les positions c. du CDS et des introns. La nomenclature c. n'est donc transmise que
 * dans ce cas. Pour un autre transcrit (dont la numérotation demanderait une conversion)
 * et pour les UTR (refusées en c.), c'est la position génomique, précédée du gène, qui
 * mène au même amplicon. Sans l'une ni l'autre, la page du gène.
 */
export function exonprimerUrl(ctx) {
  const v = ctx.variant || {};
  const c = v.isMane && /:c\.\d/.test(v.hgvsc || '') ? v.hgvsc : null;
  const g = v.genomicHgvs ? String(v.genomicHgvs).split(':').pop() : null;
  const query = c || (v.gene && g ? `${v.gene}:${g}` : v.gene);
  return `https://jimouse.github.io/exonprimer-batch/${query ? `?v=${enc(query)}` : ''}`;
}

/** Lien UCSC : fenêtre de ±250 pb, variant surligné (Annotation.UCSC_link). */
function ucscLink(chr, pos, session) {
  const c = `chr${chr}`;
  const base = session
    ? `http://genome-euro.ucsc.edu/s/JeanMarieRavel/${session}?`
    : 'https://genome-euro.ucsc.edu/cgi-bin/hgTracks?db=hg38'
      + '&hideTracks=1&hgt.out0=submit&ignoreCookie=1'
      + '&ncbiRefSeqSelect=full&clinvarMain=pack&clinvarSubLolly=pack'
      + '&omimGene2=full&orphadata=full'
      + '&knownGene=pack&multiz100way=pack&unipDomain=pack&unipFullSeq=pack&';
  return `${base}position=${c}%3A${pos - 250}%2D${pos + 250}`
    + `&highlight=hg38.${c}%3A${pos}%2D${pos}`;
}

/**
 * @param {object} ctx  résultat de annotate()
 * @param {object} opts { lang, mobiKey }
 * @returns {Array<{id,label,url,group,note}>}
 */
export function buildLinks(ctx, opts = {}) {
  const lang = opts.lang === 'en' ? 'en' : 'fr';
  const v = ctx.variant;
  const gene = v.gene;
  const vcf = v.pseudoVcf;
  const { chr, pos, ref, alt } = v;
  const cPart = v.hgvsc ? v.hgvsc.split(':').slice(1).join(':') : null;
  const rs = ctx.rsid;
  const hgnc = ctx.gene.hgncId;
  const geneId = ctx.gene.ncbiGeneId;
  const mim = ctx.gene.mim;

  const L = (id, label, url, group, note = null) => ({ id, label, url: url || null, group, note });

  return [
    // — Gène et maladie
    L('omim', 'OMIM', mim
      ? `https://omim.org/entry/${mim}`
      : `https://www.omim.org/search?index=entry&search=${enc(gene || '')}`,
    'gene', mim ? null : (lang === 'fr' ? 'recherche par gène' : 'gene search')),
    L('orphanet', 'Orphanet', gene
      ? `https://www.orpha.net/${lang}/disease/gene/${enc(gene)}`
      : null, 'gene'),
    L('clingen', 'ClinGen', hgnc
      ? `https://search.clinicalgenome.org/kb/genes/HGNC:${enc(hgnc)}`
      : null, 'gene'),
    L('panelapp', 'PanelApp', gene
      ? `https://panelapp.genomicsengland.co.uk/panels/entities/${enc(gene)}`
      : null, 'gene'),
    L('lovd', 'LOVD', gene
      ? `https://databases.lovd.nl/shared/genes/${enc(gene)}`
      : null, 'gene'),
    L('uniprot', 'UniProt', uniprotDomainsUrl(ctx), 'gene'),

    // — Variant : bases cliniques
    L('clinvar', 'ClinVar', clinvarUrl(ctx), 'variant'),
    L('decipher', 'Decipher', vcf && gene
      ? `https://www.deciphergenomics.org/sequence-variant/${vcf}/genes/${enc(gene)}/protein-genomic-info`
      : null, 'variant'),
    L('varsome', 'Varsome', vcf
      ? `https://varsome.com/variant/hg38/${vcf}`
      : null, 'variant'),
    L('franklin', 'Franklin', vcf
      ? `https://franklin.genoox.com/clinical-db/variant/snp/${vcf}-hg38?app=assessment-tools`
      : null, 'variant'),
    L('mobidetails', 'MobiDetails', ctx.mobiDetailsId
      ? `https://mobidetails.chu-montpellier.fr/api/variant/${ctx.mobiDetailsId}/browser/`
      : 'https://mobidetails.chu-montpellier.fr/',
    'variant', ctx.mobiDetailsId ? null : (lang === 'fr' ? "page d'accueil (pas de clé)" : 'home page (no key)')),
    L('intervar', 'InterVar', ref
      ? `https://wintervar.wglab.org/results.pos.php?queryType=position&chr=${chr}&pos=${pos}&ref=${ref}&alt=${alt}&build=hg38`
      : null, 'variant'),

    // — Populations
    L('gnomad4', 'gnomAD r4', vcf
      ? `https://gnomad.broadinstitute.org/variant/${vcf}?dataset=gnomad_r4`
      : null, 'pop'),
    L('dbsnp', 'dbSNP', rs
      ? `https://www.ncbi.nlm.nih.gov/snp/${enc(rs)}`
      : null, 'pop'),

    // — Prédiction et annotation
    L('myvariant', 'MyVariant.info', v.myVariantId
      ? `https://myvariant.info/v1/variant/${enc(v.myVariantId)}?assembly=hg38`
      : null, 'pred'),
    L('ucscSnv', 'UCSC — SNV', pos ? ucscLink(chr, pos, 'SNV_hg38') : null, 'pred'),
    L('ucscPcr', 'UCSC — Design PCR', pos ? ucscLink(chr, pos, 'DesignPCR_hg38') : null, 'pred'),

    // — Littérature
    L('pubmed', 'PubMed', gene
      ? 'https://www.ncbi.nlm.nih.gov/pubmed/?term='
        + enc(`"${gene}"[tiab] AND (variant OR mutation OR mutant) NOT (somatic OR tumour)`)
        + '&size=100'
      : null, 'lit'),
    L('pubtator', 'PubTator', geneId
      ? `https://www.ncbi.nlm.nih.gov/research/pubtator/?view=docsum&query=@gene@${enc(geneId)}`
      : null, 'lit'),
    L('litvar', 'LitVar2', rs
      ? `https://www.ncbi.nlm.nih.gov/research/litvar2/docsum?variant=litvar@${enc(rs)}%23%23&query=${enc(rs)}`
      : null, 'lit'),
    L('mastermind', 'Mastermind', gene && cPart
      ? `https://mastermind.genomenon.com/detail?gene=${enc(gene)}&mutation=${enc(`${gene}:${cPart}`)}`
        + '&boolean=true&gene_op=and&mutation_op=and&cnv_op=and&disease_op=or&hpo_op=or&unii_op=or&keyword_op=and'
      : null, 'lit'),

    // — Outils
    L('exonprimer', 'ExonPrimer batch', exonprimerUrl(ctx), 'tools'),
  ];
}

export const LINK_GROUPS = {
  fr: { gene: 'Gène et maladie', variant: 'Variation', pop: 'Populations', pred: 'Prédiction et annotation', lit: 'Littérature', tools: 'Outils' },
  en: { gene: 'Gene and disease', variant: 'Variant', pop: 'Populations', pred: 'Prediction and annotation', lit: 'Literature', tools: 'Tools' },
};
