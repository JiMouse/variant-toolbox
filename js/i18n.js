// Libellés de l'interface. Le texte du commentaire est dans comment.js.

export const UI = {
  fr: {
    tagline: 'Annotation de variations et rédaction du commentaire — version web de la ToolBox SNV',
    inputLabel: 'Variation',
    inputPlaceholder: 'NM_000546.6:c.524G>A   ou   chr17-7675088-C-T',
    inputHelp: 'HGVS sur transcrit RefSeq, GÈNE:c.… ou HGVS g. hg38 (transcrit MANE Select), '
      + 'ou pseudo-VCF hg38 (chr-pos-ref-alt)',
    examples: 'Exemples',
    exMissense: 'TP53, faux-sens',
    exInframe: 'CFTR, p.Phe508del',
    exSplice: 'BRCA1, site d’épissage',
    exNonsense: 'HBB, non-sens',
    exFrequent: 'MTHFR, variation fréquente',
    classLabel: 'Classe du biologiste',
    analyse: 'Analyser',
    analysing: 'Analyse…',
    progressNormalising: 'Normalisation de la variation… ({s} s)',
    progressFallback: 'Ensembl tarde à répondre — repli sur VariantValidator… ({s} s)',
    progressFallbackFailed: 'VariantValidator indisponible — dernière chance laissée '
      + 'à Ensembl… ({s} s)',
    progressAnnotating: 'Interrogation des bases… ({s} s)',
    errTimeout: 'Délai dépassé : aucune source n\u2019a répondu. Relancer l\u2019analyse.',
    settings: 'Paramètres',
    theme: 'Thème',
    themeAuto: 'Automatique (système)',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    themeBtn: 'Couleurs : ',
    themeBtn_auto: 'Automatique',
    themeBtn_light: 'Mode clair',
    themeBtn_dark: 'Mode sombre',
    settingsHelp: 'Clés API : stockées uniquement dans ce navigateur (localStorage). Jamais envoyées ailleurs qu’au service concerné.',
    omimKey: 'Clé OMIM',
    omimKeyHelp: 'Sans clé : phénotypes depuis Monarch (source libre). OMIM n’autorise pas les appels depuis une page web.',
    mobiKey: 'Clé MobiDetails',
    mobiKeyHelp: 'Sans clé : lien vers la page d’accueil MobiDetails.',
    save: 'Enregistrer',
    saved: 'Enregistré',
    clear: 'Effacer',
    gnomadForComment: 'Version gnomAD utilisée dans le commentaire',
    identity: 'Identité de la variation',
    gene: 'Gène',
    transcript: 'Transcrit',
    transcriptEns: 'Transcrit Ensembl',
    consequence: 'Conséquence',
    location: 'Localisation',
    exon: 'exon',
    intron: 'intron',
    hgvsc: 'HGVS c.',
    hgvscEns: 'HGVS c. (Ensembl)',
    hgvsp: 'HGVS p.',
    hgvsg: 'HGVS g.',
    pseudoVcf: 'pseudo-VCF hg38',
    nomenclature: 'Nomenclature complète',
    nomenclature19: 'Nomenclature complète hg19',
    hg19Checked: 'référence hg19 vérifiée',
    hg19_refDiffers: 'la séquence de référence hg19 diffère de hg38 autour de la variation : nomenclature hg19 à établir à la main',
    hg19_notCollinear: 'région non superposable d’un seul bloc entre hg38 et hg19 : nomenclature hg19 à établir à la main',
    hg19_unchecked: 'séquence de référence hg19 non vérifiable (service indisponible) : nomenclature hg19 non affichée',
    hg19_unavailable: 'conversion hg19 indisponible (Ensembl)',
    hg19_unsupported: 'non convertie (génome mitochondrial)',
    dbsnp: 'dbSNP',
    ensOther: 'autre transcrit : la numérotation c. n’est pas celle du transcrit retenu',
    copyHgvs: 'Copier la nomenclature',
    copyHgvsTitle: 'Copier la nomenclature complète',
    shareLink: 'Copier le lien',
    shareLinkTitle: 'Copier un lien qui rouvre cette variation, avec la classe et la langue',
    copyValue: 'Copier {what}',
    // Export DEFGEN : même fichier que MobiDetails, voir js/defgen.js.
    defgenExport: 'Export DEFGEN ({genome})',
    defgenTitle: 'Télécharger la variation en {genome} dans un fichier CSV à importer dans DEFGEN',
    defgenNone: 'export impossible : nomenclature c. ou position {genome} non établie',
    mane: 'MANE Select',
    maneYes: 'oui',
    maneNo: 'non',
    maneIs: 'MANE Select : {tx}',
    // Épisignature Epi2Diag : voir js/episignatures.js. L'étiquette dit qu'une
    // épisignature existe pour ce gène, la note ce qu'on peut en faire aujourd'hui.
    epi: 'Épisignature Epi2Diag',
    epiTitle: 'Ce gène figure dans la liste des épisignatures suivies par le projet Epi2Diag',
    epiResearch: 'analyse de VSI possible au titre de la recherche',
    epiControls: 'analyse de VSI possible, témoins positifs complémentaires requis',
    epiWanted: 'témoins positifs nécessaires',
    epiControlsCount: '{n} témoins positifs',
    epiOneControl: '{n} témoin positif',
    epiSensitivity: 'sensibilité {s} %',
    epiInternal: 'validation interne',
    epiShared: 'signature partagée par quelques gènes',
    epiPerimeter: 'Périmètre : {p}',
    epiRegionUnknown: 'Deux signatures pour ce gène selon la position c. ; '
      + 'elle n’est pas déterminable ici, les deux sont donc affichées.',
    epiAsOf: 'liste Epi2Diag, {d}',
    epiClass45: 'Le projet recherche des échantillons de classe 4 ou 5 dans ce gène.',
    numbers: 'Chiffres',
    intervar: 'InterVar',
    clinvar: 'ClinVar',
    clinvarCount: '{n} soumission(s)',
    gnomad: 'gnomAD',
    version: 'Version',
    ac: 'AC',
    het: 'Hétérozygotes',
    hom: 'Homozygotes',
    freq: 'Fréquence',
    predictions: 'Prédictions',
    tool: 'Outil',
    verdict: 'Verdict',
    score: 'Score',
    del: 'délétère',
    tol: 'toléré',
    na: 'n.a.',
    conservation: 'Conservation',
    gerp: 'GERP++ RS',
    phylop: 'phyloP 100way',
    phastcons: 'phastCons 100way',
    conserved: 'conservé',
    notConserved: 'peu conservé',
    domain: 'Domaine protéique',
    phenotypes: 'Phénotypes',
    source: 'source',
    links: 'Liens',
    comment: 'Commentaire',
    copy: 'Copier',
    copied: 'Copié',
    regenerate: 'Régénérer',
    errSources: 'Sources indisponibles pour cette variation',
    errEmpty: 'Saisir une variation.',
    errUnknown: 'Saisie non reconnue. Attendu : NM_…:c.…, GÈNE:c.…, chr1:g.… '
      + 'ou chr-pos-ref-alt (hg38).',
    // Saisies qui ne nomment aucun transcrit : c'est le MANE Select qui est annoté,
    // et l'interface doit le dire — la nomenclature c. rendue est la sienne.
    transcriptFromGene: 'Aucun transcrit saisi : la position c. est comptée sur le transcrit '
      + 'MANE Select de {gene}, {tx}. Pour un autre transcrit, l’écrire devant la nomenclature.',
    transcriptFromGenomic: 'Aucun transcrit saisi : l’annotation porte sur le transcrit '
      + 'MANE Select {tx}.',
    geneRenamed: 'Symbole « {asked} » remplacé par {gene} (HGNC).',
    errGeneUnknown: 'Gène inconnu : « {gene} ». Vérifier le symbole (HGNC), ou saisir la '
      + 'nomenclature sur un transcrit — NM_…:c.…',
    errGeneNoMane: '{gene} n’a pas de transcrit MANE Select : saisir la nomenclature sur le '
      + 'transcrit voulu (NM_…:c.… ou NR_…:n.…).',
    errGeneSourcesDown: 'Le transcrit MANE Select de {gene} n’a pas pu être obtenu : HGNC et '
      + 'VariantValidator sont tous deux muets. Réessayer, ou saisir la nomenclature sur un '
      + 'transcrit — NM_…:c.…',
    errVep: 'VEP n’a pas pu normaliser cette variation : {msg}',
    errSourcesDown: 'Les deux services de normalisation sont momentanément indisponibles '
      + '(Ensembl VEP et VariantValidator). Aucune analyse n’est possible sans eux : '
      + 'réessayer dans quelques minutes. Détail : {msg}',
    errRejected: 'Cette variation n’a pas pu être validée : {msg}. Vérifier le transcrit, '
      + 'la position et la base de référence (génome hg38).',
    errNoMane: 'Aucun transcrit MANE à cette position : le service de repli n’y a rien à '
      + 'annoter, et la variation elle-même n’est pas en cause. Relancer quand Ensembl '
      + 'répond, ou saisir la variation en nomenclature HGVS sur le transcrit voulu — '
      + 'le repli l’accepte alors. ({msg})',
    errNetwork: 'Service Ensembl momentanément indisponible (il renvoie des erreurs par salves). Relancer l’analyse.',
    fallbackSource: 'Normalisation faite par {src} : Ensembl trop lent ou indisponible. Vérifier le transcrit et le type de variation.',
    fallbackSourceTyped: 'Normalisation faite par {src} : Ensembl trop lent ou indisponible. '
      + 'Le type de variation est établi sur la structure exonique du transcrit (UCSC) ; vérifier le transcrit.',
    degradedConsequence: 'Type de variation non déterminé par la source de repli : la phrase correspondante est omise du commentaire.',
    varTypeConfirmed: 'Type de variation confirmé par l’annotation gnomAD.',
    varTypeMismatch: 'Type de variation : « {mine} » ici, « {theirs} » d’après l’annotation gnomAD. Vérifier le transcrit et la position.',
    normSource: 'Source de normalisation',
    errGeneric: 'Échec de l’analyse : {msg}',
    notFound: 'Variation absente de MyVariant.info : les prédictions et ClinVar restent à « n.a. ».',
    noLinkData: 'données manquantes',
    missense_only: 'faux-sens uniquement',
    openAll: 'Ouvrir les liens principaux',
    discordantNote: 'valeurs discordantes selon le transcrit : {v}',
    pending: '…',
    pendingTitle: 'en attente de la source',
    phenotypesPending: 'Interrogation de Monarch…',
    phenoUnreviewed: 'traduction non relue',
    phenoRepeated: 'déjà citée, omise du commentaire',
    commentPending: 'Le commentaire est rédigé quand toutes les sources ont répondu — '
      + 'une version partielle annoncerait des absences non vérifiées.\n\nEn attente de : {src}',
    waitingFor: 'en attente : {src}',
    /* Classification ACMG — voir js/acmg.js. L'encart rend les critères que les
     * chiffres étayent, chacun avec son fait et sa réserve, puis dit tout ce qu'il
     * ne peut pas étayer. Aucune classe n'y est calculée. */
    classShort: 'classe',
    acmg: 'Classification ACMG',
    acmgCopy: 'Copier les critères',
    acmgCopyTitle: 'Copier les critères étayés, un par ligne, avec le fait qui les porte',
    acmgSupportedTitle: 'Étayés par les chiffres',
    acmgNone: 'Aucun critère n’est étayé par les chiffres récupérés — ce qui ne veut pas '
      + 'dire qu’il n’y en a pas : voir ci-dessous.',
    acmgConditionalTitle: 'Suggérés par un chiffre, à trancher sur la maladie',
    acmgNoneFirm: 'Aucun critère n’est posé par un chiffre à lui seul.',
    acmgToSpecifyTitle: 'À préciser',
    acmgToSpecifyHelp: 'Ce qu’aucun chiffre récupéré ici ne peut poser — classé selon le '
      + 'plan du référentiel ANPGM. À cocher au vu du dossier.',
    // Plan du référentiel ANPGM / Réseau NGS-Diag (NGSDIAG_001 v2).
    acmgTopicPatientFreq: 'Données de fréquence des variants chez les patients',
    acmgTopicClinical: 'Critères cliniques',
    acmgTopicCooccurrence: 'Co-occurrence de variants',
    acmgTopicSegregation: 'Données de ségrégation',
    acmgTopicLength: 'Variation affectant la longueur de la protéine',
    acmgTopicTypeContext: 'Type et contexte de la variation',
    acmgTopicLocation: 'Localisation du variant',
    acmgTopicPredictions: 'Prédictions bio-informatiques',
    acmgTopicFunctional: 'Données fonctionnelles',
    // La seule rubrique du plan que l'application remplit elle-même : pas de case,
    // une phrase calculée (voir `predictionsLine`, js/acmg.js).
    acmgPredNA: 'Ne s’applique pas à ce type de variation ({type}) : SIFT, PolyPhen-2, '
      + 'REVEL, MetaLR et AlphaMissense ne notent que le changement d’acide aminé.',
    acmgPredDel: 'Verdict des outils qui l’ont notée : délétère ({list}).',
    acmgPredTol: 'Verdict des outils qui l’ont notée : toléré ({list}).',
    acmgPredDiscordant: 'Verdict des outils qui l’ont notée : discordant '
      + '(délétère : {del} ; toléré : {tol}).',
    acmgPredSingle: 'Un seul outil l’a notée ({tool}, {verdict}) : pas assez pour '
      + 'affirmer une direction.',
    acmgPredNoTool: 'Aucun outil n’a noté cette variation.',
    acmgPredPosted: '{code} est posé plus haut sur ces chiffres.',
    acmgPredHeld: '{code} est proposé plus haut sans être coché : il ne se cumule pas avec PVS1.',
    acmgPredNoCriterion: 'Aucun critère n’est posé sur ces chiffres.',
    // Les critères à cocher, dans la langue du référentiel.
    acmgCritPS4: 'prévalence significativement plus élevée chez les patients que dans '
      + 'les témoins',
    acmgCritPP4: 'phénotype ou histoire familiale très spécifiques du gène',
    acmgCritBP5: 'autre cause moléculaire trouvée chez le patient',
    acmgCritPM3: 'en trans d’une variation pathogène, maladie récessive',
    acmgCritBP2: 'en trans d’une pathogène en dominant, ou en cis avec une pathogène',
    acmgCritPS2: 'de novo, ascendance confirmée',
    acmgCritPM6: 'de novo, ascendance non confirmée',
    acmgCritPP1: 'ségrégation avec la maladie dans la famille',
    acmgCritBS2: 'observée chez un individu sain : homozygote ou hétérozygote composite '
      + '(récessif), hétérozygote (dominant), garçon hémizygote (lié à l’X)',
    acmgCritBS4: 'absence de ségrégation dans la famille',
    acmgCritBP3: 'variation sans décalage du cadre dans une région répétée, hors domaine '
      + 'fonctionnel',
    acmgCritPP2: 'faux-sens dans un gène où ils sont rares et un mécanisme connu de la '
      + 'maladie',
    acmgCritBP1: 'faux-sens dans un gène où seules les troncatures sont pathogènes',
    acmgCritPS1: 'même changement d’acide aminé qu’une variation pathogène connue',
    acmgCritPM5: 'autre changement pathogène connu au même acide aminé',
    acmgCritPS3: 'étude fonctionnelle montrant un effet délétère',
    acmgCritBS3: 'étude fonctionnelle ne montrant aucun effet',
    acmgControlTitle: 'Contrôle automatique',
    acmgNoVerdict: 'Aucune classe n’est calculée ici : pondérer ces critères demande la '
      + 'spécification du gène (VCEP ClinGen s’il en existe une), le mécanisme de la '
      + 'maladie et le contexte du patient. La classe reste celle que vous posez.',
    acmgRefIntro: 'Référentiel français pour la pondération et la classification : ',
    acmgRefLabel: 'ANPGM / Réseau NGS-Diag — Interprétation des variants '
      + '(NGSDIAG_001, version 2, 2021)',
    acmgNoPp5: 'PP5 et BP6 ne sont jamais posés ici : ClinGen les a retirés en 2018, parce '
      + 'qu’ils reclassent ClinVar avec ClinVar. InterVar, lui, les pose encore — d’où un '
      + 'verdict parfois plus tranché que les critères ci-dessus. La soumission ClinVar se '
      + 'lit à sa ligne, dans les chiffres.',
    acmgIntervarNote: 'InterVar ne traite que les substitutions : sur un indel, il ne '
      + 'rend rien.',
    // Les faits qui portent un critère.
    acmgWhyStartLost: 'perte du codon d’initiation',
    acmgWhyDomain: 'domaine InterPro : {d}',
    acmgWhyAbsent: 'absente de gnomAD {v}',
    acmgWhyAc0: 'AC 0 dans gnomAD {v}',
    acmgWhyFreq: 'fréquence {f} dans gnomAD {v}',
    acmgWhyDel: 'délétère pour {list}',
    acmgWhyTol: 'toléré pour {list}',
    acmgWhySilent: '{type}, SpliceAI {s}, GERP {g}',
    acmgSkipOfOne: 'de l’exon {n}',
    acmgSkipOfMany: 'des exons {list}',
    acmgSkipInFrame: 'saut {ex} en phase',
    acmgSkipOutFrame: 'saut {ex} hors phase',
    acmgSkipCarries: 'saut {ex} emportant {what}',
    // Les réserves qui restent, critère par critère.
    acmgNotePVS1: 'la perte de fonction doit être un mécanisme connu de la maladie pour ce '
      + 'gène : voir ClinGen Dosage et Gene2Phenotype (ANPGM p. 17).',
    acmgNoteStartLost: 'PVS1_Moderate si au moins une variation pathogène est connue entre '
      + 'ce codon et la méthionine suivante, PVS1_Supporting sinon ; ne s’applique pas si un '
      + 'autre transcrit utilise un autre codon d’initiation (ANPGM p. 18)',
    acmgNoteStopLost: 'PM4 convient si un codon stop alternatif existe dans le 3′UTR ; '
      + 'sinon l’ARNm est dégradé (NSD) et c’est PVS1 qui s’applique (ANPGM p. 19-20)',
    acmgNotePP3Held: 'ne se cumule pas avec PVS1 (ANPGM p. 18 et 21) : à cocher seulement si '
      + 'PVS1 est écarté',
    acmgNotePP4: 'pas si le phénotype est peu spécifique ou la maladie très hétérogène, sur '
      + 'grand panel ou exome (ANPGM p. 13-14)',
    acmgNotePS4: 'plutôt pour les maladies dominantes ; PM3 pour les récessives (ANPGM p. 12)',
    acmgNotePS3: 'étude portant sur le variant (minigène, RT-PCR) ; un résultat à l’échelle du '
      + 'gène, comme un Western blot chez le patient, relève de PP4. Un effet d’épissage '
      + 'confirmé, avec perte de fonction, relève de l’arbre PVS1 (ANPGM p. 23)',
    // L'arbre de décision PVS1 (js/pvs1.js) : la branche atteinte, puis ce qu'il reste à
    // vérifier.
    strengthLabel: 'Force de PVS1',
    strengthVeryStrong: 'très fort',
    strengthStrong: 'fort',
    strengthModerate: 'moyen',
    strengthSupporting: 'faible',
    strengthProposed: '{s} (proposé)',
    strengthChanged: 'force retenue par vous ; l’arbre propose « {s} »',
    pvs1NmdStop: 'NMD prédit (stop à {n} nt en amont de la dernière jonction)',
    pvs1NmdAssumed: 'NMD probable',
    pvs1NoNmd: 'NMD non prédit ({why}), {p} de la protéine touchés',
    pvs1WhySingleExon: 'transcrit à exon unique',
    pvs1WhyLastExon: 'stop dans le dernier exon',
    pvs1WhyNear: 'stop à {n} nt de la dernière jonction, moins de 50',
    pvs1WhyNearUnknown: 'stop à moins de 50 nt de la dernière jonction ou au-delà',
    pvs1WhyInFrame: 'saut d’exon en phase',
    pvs1WhySkipNearEnd: 'moins de 50 nt avant la dernière jonction',
    pvs1Unknown: 'force non évaluée : structure du transcrit ou position du stop '
      + 'indisponible. Arbre à parcourir à la main (ANPGM p. 18)',
    pvs1Noncoding: 'l’exon en cause n’a pas de partie codante : l’arbre PVS1 ne s’applique '
      + 'pas tel quel',
    pvs1Carries: 'le saut emporterait le codon d’initiation ou le codon stop : force à '
      + 'établir à la main (ANPGM p. 18)',
    pvs1AskTranscript: 'ne s’applique que si l’exon fait partie du transcrit pertinent pour '
      + 'la maladie (ANPGM p. 18 ; expression par exon : GTEx)',
    pvs1AskCritical: 'PVS1_Strong si la région touchée est critique pour la protéine '
      + '(ANPGM p. 18)',
    pvs1AskRegion: 'hors région critique, ne s’applique pas si les variations perte de '
      + 'fonction sont fréquentes dans cet exon, ou si l’exon est absent du transcrit '
      + 'pertinent (ANPGM p. 18)',
    pvs1AskStop: 'position du nouveau stop non calculée : vérifier qu’il tombe à plus de '
      + '50 nt en amont de la dernière jonction',
    pvs1AskCryptic: 'chercher un site cryptique fort à ±20 nt, qui changerait la '
      + 'conséquence (ANPGM p. 19)',
    pvs1NotMane: 'calculé sur un transcrit autre que le MANE Select ({mane})',
    pvs1Intolerant: 'gnomAD v2.1.1 : pLI {pli}, LOEUF {loeuf}, gène intolérant à la perte '
      + 'de fonction.',
    pvs1Tolerant: 'gnomAD v2.1.1 : pLI {pli}, LOEUF {loeuf}, aucun des deux seuils atteint '
      + '(≥ 0,9 ; < 0,35). Cela n’écarte pas PVS1, surtout si la maladie est récessive, '
      + 'tardive ou à pénétrance incomplète.',
    // Critères qui ne se cumulent pas (voir `CLASHES`, js/acmg.js).
    clashExclusive: 'non cumulables.',
    clashCheck: 'à vérifier.',
    clashRowExclusive: 'non cumulable avec {codes}',
    clashRowCheck: 'double compte possible avec {codes}',
    clashPvs1Pp3: 'Garder PVS1 et retirer PP3, ou l’inverse si PVS1 est écarté (ANPGM p. 18 '
      + 'et 21).',
    clashPvs1Ps3Splice: 'Sur une variation d’épissage, suivre l’arbre PVS1 au lieu de '
      + 'poser PS3 (ANPGM p. 23, écrit pour les sites non canoniques).',
    clashPvs1Ps3: 'L’ANPGM écarte ce cumul pour l’épissage (p. 23). Ici, vérifier que '
      + 'l’étude montre autre chose que la perte de fonction déjà comptée par PVS1.',
    clashPs4Freq: 'PS4 par comptage de patients suppose une fréquence compatible avec la '
      + 'maladie, donc pas de critère de fréquence bénin (ANPGM p. 12).',
    clashPm3Freq: 'PM3 suppose une fréquence compatible avec la maladie, donc pas de '
      + 'critère de fréquence bénin (ANPGM p. 14).',
    clashPs2Pm6: 'Ce sont deux niveaux d’un même score de novo : n’en garder qu’un (ANPGM '
      + 'p. 15, tableau 5).',
    clashPp4DeNovo: 'La spécificité du phénotype pèse déjà dans le score de novo (ANPGM '
      + 'p. 15, tableau 5). Le cumul n’est pas interdit par le texte, mais le phénotype '
      + 'risque de compter deux fois.',
    clashPp4Ps3: 'Une même analyse ne compte qu’une fois : PS3 si elle porte sur le variant, '
      + 'PP4 si elle porte sur le gène chez le patient (ANPGM p. 13 et 23).',
    acmgNotePM1: 'point chaud mutationnel et absence de variation bénigne dans le '
      + 'domaine : non vérifiés ici',
    acmgNotePM2: 'poids « moyen », selon l’ANPGM v2 (p. 9) ; ClinGen SVI le ramène à '
      + '« supporting ». Sur une maladie récessive, c’est une fréquence basse qui compte, pas '
      + 'l’absence',
    acmgNotePM4: 'hors région répétée : non vérifié ici',
    acmgNoteBA1: 'BA1 se juge sur une population précise, et c’est ici la fréquence '
      + 'globale ; ClinGen tient une liste d’exceptions par gène',
    acmgNoteBS1: 'le seuil dépend de la maladie (prévalence, pénétrance, hétérogénéité) : '
      + '1 % n’est qu’une convention',
    acmgNoteBS2: 'individu bien phénotypé, pénétrance complète et précoce attendue ; les '
      + 'homozygotes de gnomAD ne suffisent pas (ANPGM p. 16-17)',
    acmgNotePred: 'la force se lit sur un prédicteur calibré et ses seuils (REVEL, '
      + 'BayesDel), pas sur le décompte des outils',
    acmgNoteBP7: 'BP7 ne couvre pas une base de bordure d’exon : la position dans l’exon '
      + 'se lit sous « Structure exonique »',
    structure: 'Structure exonique',
    schemaGene: 'Transcrit',
    schemaZoom: 'Zoom sur la jonction la plus proche',
    schemaScaleNote: 'Exons à l’échelle compressée (racine carrée) et introns hors échelle : '
      + 'dans cette vue, seule la position de la variation à l’intérieur de son exon est '
      + 'proportionnelle. Le zoom, lui, est à l’échelle de la paire de bases.',
    schemaGeneAlt: 'Schéma de {gene} : {n} exons, avec la position de la variation.',
    schemaZoomAlt: 'Zoom à l’échelle de la base, sur {n} pb autour de la variation.',
    schemaDonor: 'exon {n} / intron {n}',
    schemaAcceptor: 'intron {p} / exon {n}',
    schemaVariant: 'variation',
    // La variation posée sur la jonction : une seule étiquette pour un seul repère.
    schemaVariantOn: 'variation — {j}',
    schemaOnJunction: 'jonction',
    bpShort: '{n} pb',
    siteDonor: 'donneur',
    siteAcceptor: 'accepteur',
    structPos: 'Position',
    structPosExon: 'exon {n}/{total} — {len} pb, base {i} de l’exon',
    structPosIntron: 'intron {n}/{total} — {len} pb',
    structPosJunction: 'à cheval sur une jonction de l’exon {n}/{total}',
    structDonor: 'Site donneur (3′)',
    structAcceptor: 'Site accepteur (5′)',
    structEdge: 'Bordure exonique',
    structSpliceSite: 'Site d’épissage',
    structFirstExon: 'premier exon : pas de jonction en 5′',
    structLastExon: 'dernier exon : pas de jonction en 3′',
    edgeExonOn: 'oui — sur la base de bordure elle-même, côté {site}',
    edgeExonEdge: 'oui — à {n} pb du site {site} (bases 1 à 3 de l’exon)',
    edgeExonNear: 'non, mais proche — à {n} pb du site {site}',
    edgeExonInside: 'non — jonction la plus proche à {n} pb (site {site})',
    edgeExonOnly: 'exon unique : aucune jonction d’épissage',
    edgeIntronCanonical: 'site {site} canonique ({sign}{n})',
    edgeIntronSplice: 'région d’épissage intronique ({sign}{n})',
    edgeIntronDeep: 'intron profond — à {n} pb du site {site}',
    edgeJunctionOn: 'la variation emporte la jonction elle-même',
    structHelp: 'Bordure exonique = les 3 premières ou 3 dernières bases de l’exon, '
      + 'définition de splice_region_variant chez VEP ; site canonique = ±1 et ±2 dans '
      + 'l’intron. Structure exonique RefSeq lue sur l’API UCSC (hg38).',
    structMismatch: 'Désaccord de numérotation : la normalisation annonce {expected}, la '
      + 'structure RefSeq donne {got}. Les distances ci-dessous sont celles de la structure.',
    structVersion: 'Structure lue sur {tx} : UCSC ne sert que la version courante du '
      + 'transcrit, et les bornes d’exons peuvent différer de celles de la version saisie.',
    structPending: 'Lecture de la structure exonique…',
    structNone: 'Structure exonique indisponible pour ce transcrit.',
    structOutside: 'La variation tombe hors du transcrit : aucune jonction à mesurer.',
    // Saut d'exon : la phase de l'exon dont le site est mis en cause (voir
    // exonSkipping, js/structure.js). Les verbes sont au conditionnel — le saut est
    // l'hypothèse de référence, pas un fait vérifié.
    structSkip: 'Saut d’exon',
    skipExonOne: 'l’exon {n}',
    skipExonMany: 'les exons {list}',
    skipSite: 'site {site}',
    skipCodingBp: '{n} pb codantes',
    skipAaOne: '{n} acide aminé',
    skipAaMany: '{n} acides aminés',
    skipInFrame: 'en phase — le saut de {ex} ({ctx}) retirerait {aa} sans décaler le '
      + 'cadre de lecture',
    skipOutFrame: 'hors phase — le saut de {ex} ({ctx}) décalerait le cadre de lecture',
    skipCarries: 'le saut de {ex} ({ctx}) emporterait {what} : la phase ne dit pas la '
      + 'conséquence',
    skipAtg: 'le codon d’initiation',
    skipStopCodon: 'le codon stop',
    skipAnd: ' et ',
    skipNoncoding: '{ex} ({ctx}) ne contient aucune base codante : le cadre de lecture '
      + 'n’est pas en cause',
    skipHelp: 'Saut d’exon : conséquence de référence d’une variation d’épissage, non '
      + 'vérifiée ici — une rétention d’intron ou l’usage d’un site cryptique en '
      + 'produiraient une autre. L’exon est dit en phase quand sa part codante est un '
      + 'multiple de 3. Sur le schéma du transcrit, il est encadré en pointillés.',
  },
  en: {
    tagline: 'Variant annotation and report comment — web version of the SNV ToolBox',
    inputLabel: 'Variant',
    inputPlaceholder: 'NM_000546.6:c.524G>A   or   chr17-7675088-C-T',
    inputHelp: 'HGVS on a RefSeq transcript, GENE:c.… or hg38 genomic HGVS (MANE Select '
      + 'transcript), or hg38 pseudo-VCF (chr-pos-ref-alt)',
    examples: 'Examples',
    exMissense: 'TP53, missense',
    exInframe: 'CFTR, p.Phe508del',
    exSplice: 'BRCA1, splice site',
    exNonsense: 'HBB, nonsense',
    exFrequent: 'MTHFR, common variant',
    classLabel: 'Reported class',
    analyse: 'Analyse',
    analysing: 'Analysing…',
    progressNormalising: 'Normalising the variant… ({s} s)',
    progressFallback: 'Ensembl is slow to answer — falling back to VariantValidator… ({s} s)',
    progressFallbackFailed: 'VariantValidator unavailable — giving Ensembl its last '
      + 'chance… ({s} s)',
    progressAnnotating: 'Querying the databases… ({s} s)',
    errTimeout: 'Timed out: no source answered. Run the analysis again.',
    settings: 'Settings',
    theme: 'Theme',
    themeAuto: 'Automatic (system)',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeBtn: 'Colours: ',
    themeBtn_auto: 'Automatic',
    themeBtn_light: 'Light mode',
    themeBtn_dark: 'Dark mode',
    settingsHelp: 'API keys: stored in this browser only (localStorage). Never sent anywhere but the service itself.',
    omimKey: 'OMIM key',
    omimKeyHelp: 'Without a key: phenotypes from Monarch (open source). OMIM does not allow calls from a web page.',
    mobiKey: 'MobiDetails key',
    mobiKeyHelp: 'Without a key: link to the MobiDetails home page.',
    save: 'Save',
    saved: 'Saved',
    clear: 'Clear',
    gnomadForComment: 'gnomAD version used in the comment',
    identity: 'Variant identity',
    gene: 'Gene',
    transcript: 'Transcript',
    transcriptEns: 'Ensembl transcript',
    consequence: 'Consequence',
    location: 'Location',
    exon: 'exon',
    intron: 'intron',
    hgvsc: 'HGVS c.',
    hgvscEns: 'HGVS c. (Ensembl)',
    hgvsp: 'HGVS p.',
    hgvsg: 'HGVS g.',
    pseudoVcf: 'hg38 pseudo-VCF',
    nomenclature: 'Full nomenclature',
    nomenclature19: 'Full nomenclature hg19',
    hg19Checked: 'hg19 reference checked',
    hg19_refDiffers: 'the hg19 reference sequence differs from hg38 around the variant: establish the hg19 nomenclature by hand',
    hg19_notCollinear: 'region does not map as a single block between hg38 and hg19: establish the hg19 nomenclature by hand',
    hg19_unchecked: 'hg19 reference sequence could not be checked (service unavailable): hg19 nomenclature not shown',
    hg19_unavailable: 'hg19 conversion unavailable (Ensembl)',
    hg19_unsupported: 'not converted (mitochondrial genome)',
    dbsnp: 'dbSNP',
    ensOther: 'different transcript: the c. numbering is not that of the selected transcript',
    copyHgvs: 'Copy nomenclature',
    copyHgvsTitle: 'Copy the full nomenclature',
    shareLink: 'Copy link',
    shareLinkTitle: 'Copy a link that reopens this variant, with its class and language',
    copyValue: 'Copy {what}',
    defgenExport: 'DEFGEN export ({genome})',
    defgenTitle: 'Download the variant in {genome} as a CSV file to import into DEFGEN',
    defgenNone: 'export not possible: c. nomenclature or {genome} position not established',
    mane: 'MANE Select',
    maneYes: 'yes',
    maneNo: 'no',
    maneIs: 'MANE Select: {tx}',
    epi: 'Epi2Diag episignature',
    epiTitle: 'This gene is on the list of episignatures tracked by the Epi2Diag project',
    epiResearch: 'VUS analysis available as research',
    epiControls: 'VUS analysis available, further positive controls needed',
    epiWanted: 'positive controls needed',
    epiControlsCount: '{n} positive controls',
    epiOneControl: '{n} positive control',
    epiSensitivity: '{s}% sensitivity',
    epiInternal: 'internal validation',
    epiShared: 'signature shared by a few genes',
    epiPerimeter: 'Perimeter: {p}',
    epiRegionUnknown: 'Two signatures for this gene depending on the c. position; '
      + 'it cannot be determined here, so both are shown.',
    epiAsOf: 'Epi2Diag list, {d}',
    epiClass45: 'The project is seeking class 4 or 5 samples in this gene.',
    numbers: 'Numbers',
    intervar: 'InterVar',
    clinvar: 'ClinVar',
    clinvarCount: '{n} submission(s)',
    gnomad: 'gnomAD',
    version: 'Version',
    ac: 'AC',
    het: 'Heterozygotes',
    hom: 'Homozygotes',
    freq: 'Frequency',
    predictions: 'Predictions',
    tool: 'Tool',
    verdict: 'Verdict',
    score: 'Score',
    del: 'deleterious',
    tol: 'tolerated',
    na: 'n.a.',
    conservation: 'Conservation',
    gerp: 'GERP++ RS',
    phylop: 'phyloP 100way',
    phastcons: 'phastCons 100way',
    conserved: 'conserved',
    notConserved: 'poorly conserved',
    domain: 'Protein domain',
    phenotypes: 'Phenotypes',
    source: 'source',
    links: 'Links',
    comment: 'Comment',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Regenerate',
    errSources: 'Sources unavailable for this variant',
    errEmpty: 'Enter a variant.',
    errUnknown: 'Input not recognised. Expected: NM_…:c.…, GENE:c.…, chr1:g.… '
      + 'or chr-pos-ref-alt (hg38).',
    transcriptFromGene: 'No transcript entered: the c. position is counted on the MANE Select '
      + 'transcript of {gene}, {tx}. For another transcript, write it before the nomenclature.',
    transcriptFromGenomic: 'No transcript entered: the annotation is on the MANE Select '
      + 'transcript {tx}.',
    geneRenamed: 'Symbol "{asked}" replaced with {gene} (HGNC).',
    errGeneUnknown: 'Unknown gene: "{gene}". Check the symbol (HGNC), or enter the '
      + 'nomenclature on a transcript — NM_…:c.…',
    errGeneNoMane: '{gene} has no MANE Select transcript: enter the nomenclature on the '
      + 'transcript you want (NM_…:c.… or NR_…:n.…).',
    errGeneSourcesDown: 'The MANE Select transcript of {gene} could not be obtained: HGNC and '
      + 'VariantValidator are both silent. Try again, or enter the nomenclature on a '
      + 'transcript — NM_…:c.…',
    errVep: 'VEP could not normalise this variant: {msg}',
    errSourcesDown: 'Both normalisation services are briefly unavailable '
      + '(Ensembl VEP and VariantValidator). No analysis is possible without them: '
      + 'try again in a few minutes. Detail: {msg}',
    errRejected: 'This variant could not be validated: {msg}. Check the transcript, '
      + 'the position and the reference base (hg38 genome).',
    errNoMane: 'No MANE transcript at this position: the fallback service has nothing to '
      + 'annotate here, and the variant itself is not at fault. Run the analysis again '
      + 'once Ensembl answers, or enter the variant as HGVS on the transcript you want — '
      + 'the fallback then accepts it. ({msg})',
    errNetwork: 'The Ensembl service is briefly unavailable (it returns errors in bursts). Run the analysis again.',
    fallbackSource: 'Normalisation done by {src}: Ensembl too slow or unavailable. Check the transcript and the variant type.',
    fallbackSourceTyped: 'Normalisation done by {src}: Ensembl too slow or unavailable. '
      + 'The variant type is established from the exon structure of the transcript (UCSC); check the transcript.',
    degradedConsequence: 'The fallback source could not determine the variant type: that sentence is omitted from the comment.',
    varTypeConfirmed: 'Variant type confirmed by the gnomAD annotation.',
    varTypeMismatch: 'Variant type: "{mine}" here, "{theirs}" according to the gnomAD annotation. Check the transcript and the position.',
    normSource: 'Normalisation source',
    errGeneric: 'Analysis failed: {msg}',
    notFound: 'Variant absent from MyVariant.info: predictions and ClinVar stay at "n.a.".',
    noLinkData: 'missing data',
    missense_only: 'missense only',
    openAll: 'Open the main links',
    discordantNote: 'values differ between transcripts: {v}',
    pending: '…',
    pendingTitle: 'waiting for the source',
    phenotypesPending: 'Querying Monarch…',
    phenoUnreviewed: 'unreviewed translation',
    phenoRepeated: 'already listed, left out of the comment',
    commentPending: 'The comment is written once every source has answered — '
      + 'a partial version would state absences that have not been checked.\n\nWaiting for: {src}',
    waitingFor: 'waiting: {src}',
    classShort: 'class',
    acmg: 'ACMG classification',
    acmgCopy: 'Copy the criteria',
    acmgCopyTitle: 'Copy the supported criteria, one per line, with the fact behind each',
    acmgSupportedTitle: 'Supported by the figures',
    acmgNone: 'No criterion is supported by the figures retrieved — which does not mean '
      + 'there is none: see below.',
    acmgConditionalTitle: 'Suggested by a figure, to be settled against the disease',
    acmgNoneFirm: 'No criterion is set by a figure on its own.',
    acmgToSpecifyTitle: 'To be specified',
    acmgToSpecifyHelp: 'What no figure retrieved here can set — ordered after the ANPGM '
      + 'reference document. To be ticked against the case file.',
    acmgTopicPatientFreq: 'Variant frequency in patients',
    acmgTopicClinical: 'Clinical criteria',
    acmgTopicCooccurrence: 'Co-occurrence of variants',
    acmgTopicSegregation: 'Segregation data',
    acmgTopicLength: 'Variant affecting protein length',
    acmgTopicTypeContext: 'Type and context of the variant',
    acmgTopicLocation: 'Location of the variant',
    acmgTopicPredictions: 'In silico predictions',
    acmgTopicFunctional: 'Functional data',
    acmgPredNA: 'Does not apply to this variant type ({type}): SIFT, PolyPhen-2, REVEL, '
      + 'MetaLR and AlphaMissense only score the amino acid change.',
    acmgPredDel: 'Verdict of the tools that scored it: deleterious ({list}).',
    acmgPredTol: 'Verdict of the tools that scored it: tolerated ({list}).',
    acmgPredDiscordant: 'Verdict of the tools that scored it: discordant '
      + '(deleterious: {del}; tolerated: {tol}).',
    acmgPredSingle: 'Only one tool scored it ({tool}, {verdict}): not enough to state a '
      + 'direction.',
    acmgPredNoTool: 'No tool scored this variant.',
    acmgPredPosted: '{code} is set above on these figures.',
    acmgPredHeld: '{code} is offered above but left unticked: it cannot be combined with PVS1.',
    acmgPredNoCriterion: 'No criterion is set on these figures.',
    acmgCritPS4: 'prevalence significantly higher in patients than in controls',
    acmgCritPP4: 'phenotype or family history highly specific to the gene',
    acmgCritBP5: 'alternate molecular cause found in the patient',
    acmgCritPM3: 'in trans with a pathogenic variant, recessive disease',
    acmgCritBP2: 'in trans with a pathogenic variant in a dominant gene, or in cis with one',
    acmgCritPS2: 'de novo, parentage confirmed',
    acmgCritPM6: 'de novo, parentage not confirmed',
    acmgCritPP1: 'cosegregation with disease in the family',
    acmgCritBS2: 'observed in a healthy individual: homozygous or compound heterozygous '
      + '(recessive), heterozygous (dominant), hemizygous male (X-linked)',
    acmgCritBS4: 'lack of segregation in the family',
    acmgCritBP3: 'in-frame variant in a repeat region, outside a functional domain',
    acmgCritPP2: 'missense in a gene where they are rare and a known disease mechanism',
    acmgCritBP1: 'missense in a gene where only truncating variants are pathogenic',
    acmgCritPS1: 'same amino acid change as a known pathogenic variant',
    acmgCritPM5: 'another pathogenic change known at the same amino acid',
    acmgCritPS3: 'functional study showing a deleterious effect',
    acmgCritBS3: 'functional study showing no effect',
    acmgControlTitle: 'Automated control',
    acmgNoVerdict: 'No class is computed here: weighting these criteria requires the '
      + 'gene specification (a ClinGen VCEP where one exists), the disease mechanism and '
      + 'the patient context. The class stays the one you set.',
    acmgRefIntro: 'French reference for weighting and classification: ',
    acmgRefLabel: 'ANPGM / Réseau NGS-Diag — Interprétation des variants '
      + '(NGSDIAG_001, version 2, 2021, in French)',
    acmgNoPp5: 'PP5 and BP6 are never set here: ClinGen retired them in 2018, because they '
      + 'reclassify ClinVar with ClinVar. InterVar still sets them — hence a verdict '
      + 'sometimes firmer than the criteria above. The ClinVar submission is on its own '
      + 'line, in the figures.',
    acmgIntervarNote: 'InterVar only handles substitutions: on an indel it returns '
      + 'nothing.',
    acmgWhyStartLost: 'initiation codon lost',
    acmgWhyDomain: 'InterPro domain: {d}',
    acmgWhyAbsent: 'absent from gnomAD {v}',
    acmgWhyAc0: 'AC 0 in gnomAD {v}',
    acmgWhyFreq: 'frequency {f} in gnomAD {v}',
    acmgWhyDel: 'deleterious for {list}',
    acmgWhyTol: 'tolerated for {list}',
    acmgWhySilent: '{type}, SpliceAI {s}, GERP {g}',
    acmgSkipOfOne: 'of exon {n}',
    acmgSkipOfMany: 'of exons {list}',
    acmgSkipInFrame: 'skip {ex} in frame',
    acmgSkipOutFrame: 'skip {ex} out of frame',
    acmgSkipCarries: 'skip {ex} carrying {what}',
    acmgNotePVS1: 'loss of function must be a known disease mechanism for this gene: see '
      + 'ClinGen Dosage and Gene2Phenotype (ANPGM p. 17).',
    acmgNoteStartLost: 'PVS1_Moderate if at least one pathogenic variant is known between '
      + 'this codon and the next methionine, PVS1_Supporting otherwise; not applicable if '
      + 'another transcript uses a different initiation codon (ANPGM p. 18)',
    acmgNoteStopLost: 'PM4 fits if there is an alternative stop codon in the 3′UTR; '
      + 'otherwise the mRNA is degraded (NSD) and PVS1 applies instead (ANPGM p. 19-20)',
    acmgNotePP3Held: 'cannot be combined with PVS1 (ANPGM p. 18 and 21): tick it only if '
      + 'PVS1 is ruled out',
    acmgNotePP4: 'not if the phenotype is unspecific or the disease highly heterogeneous, '
      + 'on a large panel or exome (ANPGM p. 13-14)',
    acmgNotePS4: 'mainly for dominant diseases; PM3 for recessive ones (ANPGM p. 12)',
    acmgNotePS3: 'study of the variant itself (minigene, RT-PCR); a gene-level result, such '
      + 'as a Western blot in the patient, belongs to PP4. A confirmed splicing effect with '
      + 'loss of function belongs to the PVS1 tree (ANPGM p. 23)',
    strengthLabel: 'PVS1 strength',
    strengthVeryStrong: 'very strong',
    strengthStrong: 'strong',
    strengthModerate: 'moderate',
    strengthSupporting: 'supporting',
    strengthProposed: '{s} (suggested)',
    strengthChanged: 'strength set by you; the tree suggests “{s}”',
    pvs1NmdStop: 'NMD predicted (stop {n} nt upstream of the last junction)',
    pvs1NmdAssumed: 'NMD likely',
    pvs1NoNmd: 'NMD not predicted ({why}), {p} of the protein affected',
    pvs1WhySingleExon: 'single-exon transcript',
    pvs1WhyLastExon: 'stop in the last exon',
    pvs1WhyNear: 'stop {n} nt from the last junction, less than 50',
    pvs1WhyNearUnknown: 'stop less than 50 nt from the last junction, or beyond it',
    pvs1WhyInFrame: 'in-frame exon skipping',
    pvs1WhySkipNearEnd: 'less than 50 nt before the last junction',
    pvs1Unknown: 'strength not assessed: transcript structure or stop position '
      + 'unavailable. Go through the tree by hand (ANPGM p. 18)',
    pvs1Noncoding: 'the exon involved has no coding part: the PVS1 tree does not apply as '
      + 'it stands',
    pvs1Carries: 'skipping would remove the initiation or stop codon: strength to be set by '
      + 'hand (ANPGM p. 18)',
    pvs1AskTranscript: 'only applies if the exon is part of the transcript relevant to the '
      + 'disease (ANPGM p. 18; per-exon expression: GTEx)',
    pvs1AskCritical: 'PVS1_Strong if the affected region is critical to the protein '
      + '(ANPGM p. 18)',
    pvs1AskRegion: 'outside a critical region, not applicable if loss-of-function variants '
      + 'are frequent in this exon, or if the exon is absent from the relevant transcript '
      + '(ANPGM p. 18)',
    pvs1AskStop: 'position of the new stop not computed: check that it falls more than '
      + '50 nt upstream of the last junction',
    pvs1AskCryptic: 'look for a strong cryptic site within ±20 nt, which would change the '
      + 'consequence (ANPGM p. 19)',
    pvs1NotMane: 'computed on a transcript other than the MANE Select ({mane})',
    pvs1Intolerant: 'gnomAD v2.1.1: pLI {pli}, LOEUF {loeuf}, gene intolerant to loss of '
      + 'function.',
    pvs1Tolerant: 'gnomAD v2.1.1: pLI {pli}, LOEUF {loeuf}, neither threshold reached '
      + '(≥ 0.9; < 0.35). This does not rule out PVS1, especially if the disease is '
      + 'recessive, late-onset or incompletely penetrant.',
    clashExclusive: 'cannot be combined.',
    clashCheck: 'to be checked.',
    clashRowExclusive: 'cannot be combined with {codes}',
    clashRowCheck: 'possible double counting with {codes}',
    clashPvs1Pp3: 'Keep PVS1 and drop PP3, or the reverse if PVS1 is ruled out (ANPGM p. 18 '
      + 'and 21).',
    clashPvs1Ps3Splice: 'For a splicing variant, follow the PVS1 tree instead of setting '
      + 'PS3 (ANPGM p. 23, written for non-canonical sites).',
    clashPvs1Ps3: 'The ANPGM rules this out for splicing (p. 23). Here, check that the '
      + 'study shows something other than the loss of function PVS1 already counts.',
    clashPs4Freq: 'PS4 by patient count requires a frequency compatible with the disease, '
      + 'hence no benign frequency criterion (ANPGM p. 12).',
    clashPm3Freq: 'PM3 requires a frequency compatible with the disease, hence no benign '
      + 'frequency criterion (ANPGM p. 14).',
    clashPs2Pm6: 'These are two levels of one de novo score: keep only one (ANPGM p. 15, '
      + 'table 5).',
    clashPp4DeNovo: 'Phenotype specificity already weighs in the de novo score (ANPGM '
      + 'p. 15, table 5). The text does not forbid the combination, but the phenotype may '
      + 'be counted twice.',
    clashPp4Ps3: 'One analysis counts only once: PS3 if it addresses the variant, PP4 if it '
      + 'addresses the gene in the patient (ANPGM p. 13 and 23).',
    acmgNotePM1: 'mutational hot spot and absence of benign variation in the domain: not '
      + 'checked here',
    acmgNotePM2: 'moderate weight, following ANPGM v2 (p. 9); ClinGen SVI downgrades it to '
      + 'supporting. For a recessive disease what counts is a low frequency, not absence',
    acmgNotePM4: 'outside a repeat region: not checked here',
    acmgNoteBA1: 'BA1 is judged on a specific population, and this is the global '
      + 'frequency; ClinGen maintains a per-gene exception list',
    acmgNoteBS1: 'the threshold depends on the disease (prevalence, penetrance, '
      + 'heterogeneity): 1 % is only a convention',
    acmgNoteBS2: 'well-phenotyped individual, full and early penetrance expected; gnomAD '
      + 'homozygotes are not enough (ANPGM p. 16-17)',
    acmgNotePred: 'strength comes from one calibrated predictor and its thresholds '
      + '(REVEL, BayesDel), not from counting tools',
    acmgNoteBP7: 'BP7 does not cover a base at an exon border: the position within the '
      + 'exon is shown under "Exon structure"',
    structure: 'Exon structure',
    schemaGene: 'Transcript',
    schemaZoom: 'Zoom on the nearest junction',
    schemaScaleNote: 'Exon lengths on a compressed (square-root) scale and introns not to '
      + 'scale: in this view only the position of the variant inside its own exon is '
      + 'proportional. The zoom below is at base-pair scale.',
    schemaGeneAlt: 'Diagram of {gene}: {n} exons, with the position of the variant.',
    schemaZoomAlt: 'Base-scale zoom over {n} bp around the variant.',
    schemaDonor: 'exon {n} / intron {n}',
    schemaAcceptor: 'intron {p} / exon {n}',
    schemaVariant: 'variant',
    schemaVariantOn: 'variant — {j}',
    schemaOnJunction: 'junction',
    bpShort: '{n} bp',
    siteDonor: 'donor',
    siteAcceptor: 'acceptor',
    structPos: 'Position',
    structPosExon: 'exon {n}/{total} — {len} bp, base {i} of the exon',
    structPosIntron: 'intron {n}/{total} — {len} bp',
    structPosJunction: 'straddling a junction of exon {n}/{total}',
    structDonor: 'Donor site (3′)',
    structAcceptor: 'Acceptor site (5′)',
    structEdge: 'At an exon border',
    structSpliceSite: 'Splice site',
    structFirstExon: 'first exon: no junction at the 5′ end',
    structLastExon: 'last exon: no junction at the 3′ end',
    edgeExonOn: 'yes — on the border base itself, {site} side',
    edgeExonEdge: 'yes — {n} bp from the {site} site (bases 1 to 3 of the exon)',
    edgeExonNear: 'no, but close — {n} bp from the {site} site',
    edgeExonInside: 'no — nearest junction {n} bp away ({site} site)',
    edgeExonOnly: 'single-exon transcript: no splice junction',
    edgeIntronCanonical: 'canonical {site} site ({sign}{n})',
    edgeIntronSplice: 'intronic splice region ({sign}{n})',
    edgeIntronDeep: 'deep intronic — {n} bp from the {site} site',
    edgeJunctionOn: 'the variant removes the junction itself',
    structHelp: 'An exon border means the first or last 3 bases of the exon, the definition '
      + 'of splice_region_variant in VEP; a canonical site means ±1 and ±2 inside the '
      + 'intron. RefSeq exon structure read from the UCSC API (hg38).',
    structMismatch: 'Numbering disagreement: normalisation reports {expected}, the RefSeq '
      + 'structure gives {got}. The distances below come from the structure.',
    structVersion: 'Structure read from {tx}: UCSC only serves the current version of a '
      + 'transcript, and exon boundaries may differ from the version you entered.',
    structPending: 'Reading the exon structure…',
    structNone: 'No exon structure available for this transcript.',
    structOutside: 'The variant falls outside the transcript: no junction to measure.',
    structSkip: 'Exon skipping',
    skipExonOne: 'exon {n}',
    skipExonMany: 'exons {list}',
    skipSite: '{site} site',
    skipCodingBp: '{n} coding bp',
    skipAaOne: '{n} amino acid',
    skipAaMany: '{n} amino acids',
    skipInFrame: 'in frame — skipping {ex} ({ctx}) would remove {aa} without shifting '
      + 'the reading frame',
    skipOutFrame: 'out of frame — skipping {ex} ({ctx}) would shift the reading frame',
    skipCarries: 'skipping {ex} ({ctx}) would remove {what}: the frame does not '
      + 'describe the consequence',
    skipAtg: 'the initiation codon',
    skipStopCodon: 'the stop codon',
    skipAnd: ' and ',
    skipNoncoding: '{ex} ({ctx}) contains no coding base: the reading frame is not at stake',
    skipHelp: 'Exon skipping is the reference consequence of a splice variant, and is '
      + 'not verified here — intron retention or the use of a cryptic site would '
      + 'produce another. An exon is in frame when its coding length is a multiple of '
      + '3. It is outlined with a dashed box in the transcript diagram.',
  },
};

export function t(lang, key, vars = {}) {
  const s = (UI[lang] && UI[lang][key]) || (UI.fr[key] || key);
  return String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? '' : String(vars[k])));
}

/** Langue initiale : choix mémorisé, sinon langue du navigateur, sinon français. */
export function initialLang() {
  try {
    const saved = localStorage.getItem('vt.lang');
    if (saved === 'fr' || saved === 'en') return saved;
  } catch (e) { /* localStorage indisponible */ }
  const nav = (typeof navigator !== 'undefined' && (navigator.language || '')) || '';
  return /^fr/i.test(nav) ? 'fr' : 'en';
}
