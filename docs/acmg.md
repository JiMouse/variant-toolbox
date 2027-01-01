# Classification ACMG

Un panneau **Classification ACMG** reprend les chiffres déjà affichés et dit quels
critères ACMG/AMP ils étayent — avec, à chaque fois, **le chiffre qui les porte et la
réserve qui reste**. Il ne calcule **aucune classe** : la seule classe de l'application
est celle que vous posez dans le formulaire.

Quatre listes, et la frontière entre elles porte autant que leur contenu.

1. **Étayés par les chiffres** — le chiffre suffit à poser le critère.

   | Critère | Ce qui le déclenche |
   |---|---|
   | `PVS1`, `PVS1_Strong`, `PVS1_Moderate` | variation nulle (non-sens, frameshift, site ±1/±2), avec la force que donne l'arbre de décision (voir « PVS1 : la force » plus bas) |
   | `PM1` | domaine protéique InterPro, sur un faux-sens ou un inframe |
   | `PM2` | absente de gnomAD, ou AC 0 — poids « moyen » du référentiel ANPGM v2 (p. 9), et non « supporting » (ClinGen SVI 2020) |
   | `PM4` | inframe ou perte du codon stop |
   | `PP3` / `BP4` | verdict des prédicteurs, celui-là même qui écrit la phrase du commentaire — `PP3` non coché à côté de `PVS1` |
   | `BA1` | fréquence ≥ 5 % — le seul seuil autonome de l'article de 2015 |
   | `BP7` | synonyme ou intronique profond, SpliceAI sous le seuil **et** base peu conservée |

2. **Suggérés par un chiffre, à trancher sur la maladie** — `BS1` (fréquence ≥ 1 %). Il n'est
   **pas** posé, et la séparation vient d'un cas : CFTR `p.Phe508del`, la variation de
   classe 5 la plus fréquente de la mucoviscidose, affiche 1,19 % d'allèles dans gnomAD
   v4.1. Au seuil conventionnel de 1 %, BS1 se déclenche. Le chiffre reste affiché — il
   mesure la fréquence des porteurs — sous une étiquette qui dit ce qu'il vaut.
   S'y ajoutent `PP3` quand `PVS1` est proposé, `PVS1_Moderate` sur une perte du codon
   d'initiation, et `PVS1` quand sa force n'a pas pu être évaluée.

3. **À préciser** — tout ce qu'aucun chiffre récupéré ici ne peut poser, rangé selon le
   plan du **référentiel ANPGM**, c'est-à-dire dans l'ordre où le dossier se constitue
   et non dans celui d'une table de codes :

   | Rubrique ANPGM | Critères |
   |---|---|
   | Données de fréquence des variants chez les patients | `PS4` |
   | Critères cliniques | `PP4`, `BP5` |
   | Co-occurrence de variants | `PM3`, `BP2` |
   | Données de ségrégation | `PS2`, `PM6`, `PP1`, `BS2`, `BS4` |
   | Variation affectant la longueur de la protéine | `BP3` |
   | Type et contexte de la variation | `PP2`, `BP1` |
   | Localisation du variant | `PS1`, `PM5` |
   | Prédictions bio-informatiques | *(aucune case : rubrique calculée, voir plus bas)* |
   | Données fonctionnelles | `PS3`, `BS3` |

   `BS2` est ici, et non suggéré sur les homozygotes de gnomAD : le référentiel (p. 17) le
   réserve à des individus bien phénotypés et écarte les données de population. Le nombre
   d'homozygotes reste dans le tableau gnomAD.

   La rubrique des prédictions garde sa place **sans aucune case** : c'est la seule du
   plan que l'application remplit elle-même, et elle le dit en une phrase calculée sur
   la variation en cours :

   - **hors faux-sens et inframe** — « Ne s'applique pas à ce type de variation
     (*variation au niveau du site accepteur d'épissage*) : SIFT, PolyPhen-2, REVEL,
     MetaLR et AlphaMissense ne notent que le changement d'acide aminé. » Ces cinq-là
     sont des prédicteurs de faux-sens ; CADD et SpliceAI, eux, notent tous les types,
     et la phrase continue donc avec ce qu'ils disent ;
   - **le verdict des outils qui ont noté** — « délétère (CADD, SpliceAI) », « toléré
     (…) », « discordant (délétère : … ; toléré : …) », ou « un seul outil l'a notée
     (SpliceAI, toléré) : pas assez pour affirmer une direction » — ce dernier cas
     étant le garde-fou du verdict (`MIN_TOOLS_FOR_DIRECTION`), rencontré sur
     `p.Phe508del` ;
   - **ce qui en est tiré** — « PP3 est posé plus haut sur ces chiffres », ou « aucun
     critère n'est posé sur ces chiffres ».

   Tant que MyVariant ou SpliceAI n'ont pas répondu, la rubrique affiche l'attente : un
   verdict qui peut encore changer de camp ne vaut pas mieux qu'une case vide.

Puis un **contrôle automatique** : la classe et les critères d'InterVar, qui étaient
jusqu'ici dans l'encart « Chiffres ». Contrôle et non conclusion — et InterVar ne traite
que les substitutions, ce que le panneau dit quand il ne rend rien sur un indel.

**`PP5` et `BP6` ne sont jamais posés** : ClinGen les a retirés en 2018 parce qu'ils
reclassent ClinVar avec ClinVar. InterVar, lui, les pose encore — c'est une bonne part
de l'écart quand son verdict est plus tranché que les critères de la première liste.

Un critère n'est posé **que si sa source a répondu** : gnomAD en panne ne doit jamais
produire un « absente de gnomAD », qui serait PM2 posé sur une panne. Tant qu'une source
est en vol, le panneau dit laquelle.

## Cocher, décocher

Chaque critère porte une **case**, y compris ceux que l'application pose elle-même. Les
critères étayés arrivent **cochés** — c'est ce que l'application affirme, et il faut
pouvoir le lui retirer : un `PM1` dont le point chaud n'est pas vérifié, par exemple.
Les critères conditionnels et ceux à préciser arrivent décochés : personne ne les a
encore posés.

L'état appartient à l'analyse en cours : une case cochée ne se décoche pas parce qu'une
source vient de répondre, ni parce qu'on passe en anglais. Une nouvelle analyse le remet
à zéro, avec le reste de l'écran.

Le bouton **Copier les critères** rend une ligne par critère **coché**, avec le fait qui
le porte quand il y en a un. Un critère conditionnel coché l'a été par le biologiste : il
ne porte donc plus de marque de doute.

## PVS1 : la force

`js/pvs1.js` parcourt l'arbre du référentiel ANPGM (figure 3, p. 18) aussi loin que la
structure du transcrit le permet :

| Situation | Critère |
|---|---|
| nouveau stop à 50 nt ou plus en amont de la dernière jonction : NMD prédit | `PVS1` |
| saut d'exon hors phase, avec au moins 50 nt avant la dernière jonction | `PVS1`, NMD « probable » : le stop n'est pas localisé |
| NMD non prédit, ou saut en phase, plus de 10 % de la protéine touchés | `PVS1_Strong` |
| NMD non prédit, ou saut en phase, 10 % ou moins | `PVS1_Moderate` |
| perte du codon d'initiation | `PVS1_Moderate` **non coché** : l'arbre va de « moyen » à « ne s'applique pas » |
| structure ou position du stop inconnue, exon non codant, saut emportant l'ATG ou le stop | `PVS1` **non coché**, avec la raison |

Le stop d'un décalage est lu sur la nomenclature protéique (`fsTer23`), et non supposé à
la position de la variation. Ce que la géométrie ne tranche pas est écrit en réserve :
exon présent dans le transcrit pertinent, région critique, site cryptique à ±20 nt,
transcrit non MANE. `PVS1` attend la structure d'UCSC, pour ne pas changer de force à
l'écran.

**La force se change** dans le menu placé sous la ligne de `PVS1` : très fort, fort, moyen
ou faible. L'arbre ne sait pas si la région perdue est critique : BRCA1 `c.5467+1G>A` ne
touche que 3,3 % de la protéine, donc « moyen », mais ces 3,3 % sont dans le domaine BRCT,
ce qui mène à « fort ». La force retenue est celle que recopie le bouton, et le panneau
rappelle celle que l'arbre proposait.

La condition de mécanisme est accompagnée du pLI et du LOEUF de **gnomAD v2.1.1**, la
version pour laquelle les seuils du référentiel ont été écrits (≥ 0,9 ; < 0,35). C'est un
indice, jamais un verdict : TP53 lui-même n'atteint aucun des deux (0,532 et 0,469).

## Critères qui ne se cumulent pas

Dès que deux critères cochés se gênent, un avertissement paraît en tête d'encart et sous
chacun d'eux. Rien n'est décoché d'office. Deux niveaux :

| Critères | Niveau | Source ANPGM v2 |
|---|---|---|
| `PVS1` + `PP3` | non cumulables | p. 18 et 21 |
| `PVS1` + `PS3`, épissage | non cumulables | p. 23 |
| `PS4` + `BS1` ou `BA1` | non cumulables | p. 12 |
| `PM3` + `BS1` ou `BA1` | non cumulables | p. 14 |
| `PVS1` + `PS3`, hors épissage | à vérifier | extension de la p. 23 |
| `PS2` + `PM6` | à vérifier | un seul score, tableau 5 p. 15 |
| `PP4` + `PS2` ou `PM6` | à vérifier | déduit du tableau 5 p. 15 |
| `PP4` + `PS3` | à vérifier | p. 13 et 23 |

Le texte ne nomme que `BS1` pour `PS4` et `PM3` ; `BA1`, qui demande une fréquence plus
élevée encore, suit la même règle. `PVS1` + `PP4` et `PM2` + `PS3` n'alertent pas : le
référentiel ne les oppose nulle part.

## Pourquoi pas une classe calculée

Pondérer ces critères demande la spécification du gène (VCEP ClinGen quand il en existe
une), le mécanisme de la maladie et souvent le contexte du patient. Les seuils eux-mêmes
en dépendent : BA1 vaut 1,5 % pour CFTR et 5 % par défaut, BS1 n'a pas de valeur
générale. Un verdict calculé ici serait une opinion de plus, présentée comme un résultat.

Le panneau renvoie au référentiel français qui, lui, tranche : [ANPGM / Réseau NGS-Diag
— *Interprétation des variants*](https://anpgm.fr/media/documents/BP-NGSDiag_001_Interpretation_Variants_v2.pdf)
(document NGSDIAG_001, version 2, révisée le 11/02/2021). C'est lui qui fixe, pour les
comptes rendus que cette page sert à écrire, l'usage des fréquences alléliques, des
données prédictives, de la ségrégation et des données fonctionnelles, puis la
classification elle-même.

Côté API, [GeneBe](https://genebe.net/) rend bien des critères ACMG avec leurs
modulateurs de force et le score en points, mais refuse les appels navigateur
(`403 Invalid CORS request` dès qu'un en-tête `Origin` est présent, vérifié le
16/11/2026) : inutilisable depuis une page statique, voir [cors.md](cors.md).
