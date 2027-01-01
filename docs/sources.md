# Sources des chiffres, repli et temps d'analyse

## Sources

| Donnée | Source |
|---|---|
| Gène, transcrit, conséquence, exon/intron, HGVS c./p./g., MANE | Ensembl VEP REST (`refseq=1`) |
| Les mêmes, Ensembl en panne | VariantValidator (`mane_select`), le type de variation étant **calculé** sur la structure UCSC |
| Transcrit Ensembl et nomenclature c. correspondante | apparié par VEP (`mane_select`), sinon table MANE d'UCSC (piste `mane`), sinon Ensembl VEP REST sur le cache Ensembl |
| Contrôle du type de variation | annotation VEP publiée par gnomAD, dans la requête de fréquence déjà émise |
| gnomAD v4.1 exomes + génomes (AC, htz, hmz, AF) | API GraphQL gnomAD |
| gnomAD v2.1.1 exomes | MyVariant.info (`gnomad_exome`) |
| SIFT, PolyPhen-2, AlphaMissense, REVEL, MetaLR, CADD, GERP++, phyloP, phastCons, InterPro | MyVariant.info (`dbnsfp`) |
| SpliceAI | services Cloud Run de SpliceAI-lookup (hg38) |
| ClinVar (signification agrégée + accessions RCV, VariationID pour le lien vers la variation) | MyVariant.info (`clinvar`) |
| InterVar + critères ACMG | API wInterVar |
| UniProt, HGNC, MIM du gène, NCBI GeneID | genenames.org (HGNC), repli mygene.info + E-utilities |
| Phénotypes, MIM, transmission | OMIM (avec clé) ou Monarch |
| Noms français et descriptions des maladies | [maladies-genes-fr](https://github.com/JiMouse/maladies-genes-fr) (Orphanet, CC BY 4.0, et traductions) ; à défaut, noms anglais |
| Structure exonique du transcrit (bornes des exons, CDS, brin) | API UCSC, piste `ncbiRefSeq` (hg38) |

Le détail des tests CORS — et la liste de ce qui reste en **lien seul** — est dans
[cors.md](cors.md). En résumé : seuls **CADD**, **OMIM** et **Orphanet**
refusent les appels depuis une page web. Le score CADD phred vient donc de MyVariant
(le même champ que lisait la macro).

**Ensembl** : les deux formes de saisie passent par `GET /vep/human/hgvs`, mesuré à
14/14 là où `GET /vep/human/region` échoue 8 fois sur 14. Ensembl ne tombe pas
franchement, il **laisse pendre la connexion** : VEP est donc lancé avec un délai de
8 s et sans réessai, et si rien n'est revenu au bout de 200 ms **VariantValidator est
lancé en parallèle**, la première réponse gagnant la course. La séquence de référence
bascule de même sur l'**API REST d'UCSC**. Une analyse qui prenait 103 s pendant un
épisode de lenteur en prend 1,4. L'interface affiche un compteur d'avancement et
plafonne chaque étape à 60 s. Mesures et limites : [ensembl.md](ensembl.md).

**Le type de variation du repli n'est pas deviné.** VariantValidator donne tout sauf le
terme de conséquence. Il était jusqu'ici lu sur les seules nomenclatures, ce qui tenait
du pari sur les cas de bordure : `c.-28C>T` passait pour intronique alors que son `-28`
compte depuis l'ATG, et `p.(Ter394TrpextTer9)` pour un non-sens alors que c'est son
contraire — le codon stop **perdu** —, ce qui ajoutait au commentaire une perte de
fonction imaginaire. Il est maintenant **calculé** : bornes du CDS pour les UTR, bornes
des exons pour l'épissage, nomenclature protéique pour le reste. La structure vient
d'UCSC, déjà demandée pour les schémas — donc sans appel supplémentaire, et sans
Ensembl. Sur les 15 variations d'épreuve, le type rendu est **identique à celui de
VEP**, bordures d'exon comprises ([validation.md](validation.md#5-panne-ensembl--repli-vérifié)).

**Le transcrit Ensembl ne demande plus Ensembl non plus**, quand le transcrit retenu
est un transcrit MANE. La piste `mane` d'UCSC *est* la table d'appariement de MANE :
997 octets et ~0,2 s à chaud donnent l'ENST versionné en face du NM, là où il fallait
un second appel à VEP sur le cache Ensembl — celui dont le délai est à 20 s parce qu'un
gène à beaucoup de transcrits y coûte 13 à 14 s. La garantie de numérotation c. est la
même que pour l'appariement rendu par VEP : c'est la définition de MANE. Un transcrit
**non**-MANE continue de passer par VEP, faute d'appariement publié.

**Le type de variation est contrôlé par gnomAD**, sans requête de plus : gnomAD publie
l'annotation VEP de chaque variation qu'il contient, apparié au transcrit RefSeq, et
trois champs ajoutés à la requête de fréquence suffisent à la lire. Sur les 12
variations d'épreuve présentes dans gnomAD, le terme est **concordant 12 fois sur 12**.
Ce n'est pas une source de repli : une variation absente de gnomAD — la plupart de
celles qu'on analyse — ne renvoie rien, et ce silence ne dit rien du type. L'écart,
s'il arrive, est signalé en nommant les deux termes et leur origine.

**Ce qui reste différent, et ce que l'avertissement dit donc.** Le type de variation,
lui, ne l'est plus : il est établi, concordant avec VEP sur les 15 variations d'épreuve
et confirmé par gnomAD quand il la connaît. L'encart nomme aussi le MANE Select du gène
sur un transcrit non-MANE — VEP le rendait toujours, VariantValidator jamais, et la
ligne affichait « MANE = ? » — et la ligne « Conséquence » parle le même vocabulaire SO
des deux côtés, `splice_region_variant` compris. Il reste **le transcrit**, et une
limite précise : là où le gène n'a pas de transcrit MANE — ARN long non codant, locus
intergénique —, le repli n'a rien à annoter. Il le dit alors pour ce qu'il est, sans
envoyer corriger une saisie correcte, et la variation reste analysable en la saisissant
en HGVS sur le transcrit voulu. C'est pourquoi l'avertissement du repli se réduit
désormais à « vérifier le transcrit » : c'est la seule chose qui puisse encore différer
de ce que VEP aurait choisi.

Quand les **deux** sources tombent ensemble — c'est arrivé, Ensembl en HTTP 500 et
VariantValidator en maintenance — aucune analyse n'est possible : sans gène ni
coordonnées, aucune base n'est interrogeable. L'interface le dit alors explicitement,
avec le détail par service, et distingue deux cas qu'il ne faut pas confondre : les
services sont **tombés** (délai, 503) et il faut réessayer plus tard, ou l'un d'eux a
**répondu en refusant** la variation (base de référence qui ne correspond pas, transcrit
inconnu) et c'est la saisie qu'il faut corriger. Un refus l'emporte sur une panne : il
renseigne, là où réessayer ne changerait rien. Le repli est borné à 12 s, car la page
« 503 » de VariantValidator met elle-même 15 s à arriver et la réessayer portait la
panne à 31 s.

## Temps d'analyse

| Situation | Durée |
|---|---|
| VEP répond (cas normal, ~39 ms) | **380–620 ms** |
| Ensembl **en panne**, repli VariantValidator | **801 ms** de médiane, 16 analyses sur 24 sous la seconde |

L'affichage est **progressif** : l'identité de la variation (gène, transcrit, MANE,
conséquence, HGVS, exon) apparaît dès la normalisation, puis chaque bloc se remplit à
mesure que les sources répondent. Une valeur encore en vol s'affiche « … » et non
« n.a. » — en clinique, « n.a. » affirme que la base a répondu sans connaître la variation.
Le **commentaire n'est pas rédigé tant qu'une source manque**, et les boutons Copier et
Régénérer restent désactivés : un commentaire partiel annoncerait des absences non
vérifiées.

Chaque nouvelle analyse **efface l'écran** avant de commencer — y compris quand la
saisie est refusée d'emblée. Les panneaux de la variation précédente ne restent donc
jamais affichés pendant la normalisation de la suivante, et son commentaire n'est plus
copiable : l'écran ne doit jamais montrer les chiffres d'une variation sous l'identité
d'une autre.

Profil détaillé, latence mesurée de chaque service et les huit corrections qui ont fait
passer l'analyse de 7,8–8,9 s à moins d'une seconde : [latence.md](latence.md).

Trois d'entre elles pèsent le plus : la course VEP/VariantValidator ne perd plus 2,5 s
en attente morte, la chaîne des phénotypes tourne **en parallèle** des autres sources
au lieu de les suivre, et `genenames.org` remplace en un appel de 38 ms la paire
mygene.info + E-utilities qui coûtait 1,4 s. La page ouvre aussi ses connexions TLS
**pendant la saisie** (`warmUp`) : la seule poignée de main de MyVariant coûte 1,3 s.

## Seuils

Ceux de la macro : CADD > 15, REVEL > 0,5, SpliceAI > 0,5, GERP ≥ 2 = conservé,
AlphaMissense `B` = toléré, SIFT/PolyPhen-2/MetaLR `T`/`B` = toléré et `D`/`P`/`A` = délétère.
Vert = toléré, rouge = délétère.
