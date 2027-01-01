# Structure exonique : la variation est-elle en bordure ?

Sous l'identité de la variation, un panneau **Structure exonique** répond à une question que
ni la conséquence rendue par VEP ni « exon 5/11 » ne tranchent : **à combien de paires
de bases la variation est-elle de la jonction la plus proche ?** « Faux-sens » ne dit
pas si le nucléotide touché est le dernier de son exon, et TP53 `c.375G>A` — dernière
base de l'exon 4, donc sur le site donneur — est annoté `synonymous_variant` par VEP.

Le panneau donne d'abord les chiffres :

| | |
|---|---|
| Position | exon 4/11 — 279 pb, base 279 de l'exon |
| Site accepteur (5′) | 278 pb |
| Site donneur (3′) | **0 pb** |
| Bordure exonique | **oui — sur la base de bordure elle-même, côté donneur** |
| Saut d'exon | **en phase** — le saut de l'exon 4 (site donneur, 279 pb codantes) retirerait 93 acides aminés sans décaler le cadre de lecture |

puis deux schémas. Le premier situe la variation **dans le transcrit entier** : exons en
boîtes, parts traduites en plein et UTR en demi-hauteur, introns en trait. Le second
**zoome sur la jonction la plus proche**, à l'échelle de la paire de bases, avec une
graduation à la base sous les fenêtres courtes et la distance cotée de la variation à
chaque jonction visible.

**Seuils employés** — ceux des définitions existantes, pas des seuils maison :
*bordure exonique* = les 3 premières ou 3 dernières bases de l'exon, qui est la
définition de `splice_region_variant` chez VEP ; *site canonique* = ±1 et ±2 dans
l'intron ; *région d'épissage intronique* = jusqu'à +8/−8. Entre la 4e et la 10e base de
l'exon, le panneau dit « non, mais proche ».

**Saut d'exon : quel exon, et en phase ou non.** Une fois le site d'épissage mis en
cause, la question suivante est celle de PVS1 : que devient le cadre de lecture si
l'exon saute ? Elle se tranche sur une longueur — part codante multiple de 3, le saut
retire des acides aminés sans décaler le cadre ; sinon il le décale, et la conséquence
rejoint celle d'un frameshift. Aucun des chiffres au-dessus n'y répond, pour une raison
qui est le cœur du calcul : **l'exon sauté n'est pas toujours celui qu'ils mesurent.**
Côté donneur c'est l'exon précédent, côté accepteur **le suivant** — `c.376-1G>A` est
dans l'intron 4 et met en cause l'exon **5**, qui fait 184 pb et saute donc hors phase.
La ligne nomme l'exon pour cette raison, et le schéma du transcrit l'**encadre en
pointillés** : c'est le seul endroit où le cadre et l'épingle de la variation ne
désignent pas le même exon.

La longueur comptée est la **part codante** de l'exon, et non l'exon entier : sur les
exons qui bordent le CDS les deux diffèrent, et c'est la part codante qui porte le cadre
de lecture. Quand le saut emporterait en plus le codon d'initiation ou le codon stop —
CFTR `c.53+1G>T`, dont l'exon 1 ne compte que 53 pb codantes et porte l'ATG — la phase
ne décrit plus la conséquence, et la ligne le dit au lieu d'annoncer un chiffre. La
ligne paraît dès qu'un site est en cause au sens des seuils ci-dessus : site canonique,
région d'épissage intronique, bordure exonique, jonction emportée. Au-delà de ±8 et au
cœur d'un exon, elle n'est pas écrite.

**Ce que la ligne n'affirme pas.** Le saut d'exon est la conséquence de *référence*
d'une variation d'épissage, pas la seule : une rétention d'intron ou l'usage d'un site
cryptique en produiraient une autre, et rien ici ne vérifie laquelle survient — ce
module ne connaît que la géométrie du transcrit. Les verbes sont au conditionnel pour
cette raison, et hors d'un site canonique ou d'une jonction emportée — où l'atteinte est
acquise — la ligne se signale en avertissement plutôt qu'en alerte.

**Échelles.** Dans la vue du transcrit, les longueurs d'exons sont **compressées en
racine carrée** et les introns sont **hors échelle** : à l'échelle linéaire, le dernier
exon de TP53 (1 270 pb avec son 3'UTR) prend la moitié du schéma et l'exon 3 (22 pb)
disparaît. Seule la position de la variation *à l'intérieur de son exon* y reste
proportionnelle. Le zoom, lui, est à l'échelle de la base, sans rupture : ce que l'œil y
mesure est la distance réelle. Les deux schémas sont dessinés **dans le sens du
transcrit** — la gauche est le 5', y compris sur un gène du brin −, où les coordonnées
génomiques décroissent.

Une variation intronique s'épingle **du côté de la jonction dont elle est proche**, et
non au milieu de l'intron : au milieu, `c.548+1G>A` et un intron profond se dessinaient
au même endroit, et le schéma montrait une variation perdue au cœur de l'intron là où
elle est posée sur le site donneur. La fraction ne mesure toujours aucune distance — ces
neuf unités restent hors échelle — elle dit de quel bord la variation est proche ; le
décalage chiffré, lui, est écrit dans l'étiquette : `intron 4 (+1)`.

**Un fait, un repère.** Au zoom, le trait de jonction et le rectangle de la variation
tombent au même endroit dès que la variation touche la bordure, dans la même couleur, le
trait débordant du rectangle en haut et en bas comme s'il le barrait : on lisait deux
repères rouges pour un seul fait, et les deux étiquettes posées l'une sous l'autre se
lisaient comme les deux lignes d'une même légende. Quand la jonction tombe **sous** le
rectangle, elle n'a donc plus de trait — le bord de la boîte d'exon la montre déjà — et
son nom rejoint l'étiquette de la variation : « variation — exon 4 / intron 4 ». Une
délétion qui emporte une jonction, ou un exon entier, donnait la même image en plus
large et suit la même règle. Les cotes, elles, courent de la jonction jusqu'à la base
que le chiffre compte, soit exactement autant de bases que la graduation en montre :
un « 1 pb » dessinait auparavant une demi-base.

**Source.** La structure vient de l'API UCSC (piste `ncbiRefSeq`, `Access-Control-Allow-Origin: *`),
interrogée sur **une seule base** : l'API renvoie tout enregistrement qui *chevauche*
l'intervalle, donc le transcrit entier dès lors que la variation tombe dedans.
Mesuré à 13 KiB et ~0,7 s (1,6 KiB sur CFTR, 16 KiB sur DMD). Elle remplace l'appel
`gene2transcripts` de VariantValidator — **203 KiB en 1,5 à 3,4 s** — qui ne servait
qu'à obtenir le total d'exons du repli ; `gene2transcripts_v2`, plus léger, ne renvoie
jamais `genomic_spans` et ne pouvait pas servir ici. VariantValidator reste le repli
pour ce seul total si UCSC ne connaît pas le transcrit.

Le **commentaire n'attend pas** cette source : elle n'alimente aucune de ses phrases —
sauf précisément dans le cas où elle porte le total d'exons manquant (« exon 5 » →
« exon 5/11 »), et c'est alors le seul cas où le commentaire la retient.

UCSC ne sert que la **version courante** de chaque transcrit : une saisie sur
`NM_000546.5` affiche la structure de `NM_000546.6` et le panneau le signale, car les
bornes d'exons peuvent avoir changé. Un désaccord entre le numéro d'exon calculé ici et
celui de la normalisation est également affiché plutôt que tu.
