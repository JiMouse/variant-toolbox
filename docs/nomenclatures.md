# Nomenclatures et export DEFGEN

## Nomenclatures

L'encart **Identité de la variation** porte les cinq nomenclatures, et finit par la
**nomenclature complète** — la même ligne, mot pour mot, que la première ligne du
commentaire : `hg38 chr17:g.7675088C>T NM_000546.6(TP53):c.524G>A p.(Arg175His)`.

Juste en dessous, la **nomenclature complète hg19** : la même ligne, seule la position
génomique change — `hg19 chr17:g.7578406C>T NM_000546.6(TP53):c.524G>A p.(Arg175His)`.
Elle n'est affichée que si elle est **sûre** (voir `liftGenomicHgvs`, `js/variant.js`) :

1. la fenêtre « variation ± 10 bases » est convertie GRCh38 → GRCh37 par l'endpoint
   `map` d'Ensembl, et doit l'être d'un seul bloc — même brin, même longueur, chromosome
   standard ;
2. la séquence de référence de cette fenêtre est lue en hg38 (Ensembl, repli UCSC) et en
   hg19 (UCSC, repli Ensembl GRCh37), et doit être **identique base pour base** ; les
   bases écrites dans la nomenclature hg38 (`C>T`, `delAGG`) doivent aussi être celles
   du génome.

Mêmes bases de référence, mêmes voisines : la variation s'écrit alors en hg19 exactement
comme en hg38 au décalage près, indels compris (leur alignement à gauche ou à droite
s'arrête sur la première base voisine qui diffère). La ligne porte la note « référence
hg19 vérifiée ». Dans tous les autres cas elle affiche « n.a. » et la raison :
référence différente entre les assemblages (le cas du facteur V Leiden, dont l'allèle
de référence hg19 est l'allèle muté), région non superposable, séquence non vérifiable
(service en panne), génome mitochondrial. Elle n'entre pas dans le commentaire, qui ne
l'attend donc pas.

**Un bouton de copie par nomenclature**, posé au bout de sa ligne : HGVS c. (RefSeq
et Ensembl), p., g., pseudo-VCF et nomenclature complète. Il copie la **valeur
seule**, exactement celle qui est affichée — c'est pourquoi « hg38 » est écrit en note
sur la ligne du `g.` et non collé devant la nomenclature : un
`hg38 chr17:g.7675088C>T` n'entre pas dans la recherche d'une base. Le bouton
**Copier la nomenclature** de l'en-tête copie la nomenclature complète, exactement
comme le bouton de sa ligne : c'est la ligne que le compte rendu recopie.

**Transcrit Ensembl.** Le transcrit RefSeq retenu est doublé de son équivalent
Ensembl et de la nomenclature c. correspondante. Sur un transcrit **MANE Select** —
la quasi-totalité des cas — rien n'est demandé au réseau : VEP rend déjà l'ENST
apparié dans `mane_select`, et la numérotation c. est la même des deux côtés, par
définition de MANE Select (même intervalle génomique, même CDS, mêmes UTR). Sinon un
second appel à VEP est fait, sur le **cache Ensembl** cette fois — VEP sert l'un ou
l'autre jeu de transcrits, jamais les deux. L'ENST retenu est, dans l'ordre : celui
que VEP apparie lui-même au transcrit saisi, celui dont la numérotation c. est
identique (même CDS), puis le MANE Select ou le canonique — ces deux derniers
décrivant un **autre** transcrit, ce que la ligne signale. Cet appel n'entre dans
aucun chiffre et dans aucune phrase du commentaire, qui ne l'attend donc pas.

**Parenthèses du `p.`** — la conséquence protéique s'écrit `p.(Arg175His)` et non
`p.Arg175His` : en nomenclature HGVS, les parenthèses disent « déduit, non observé ».
Elle l'est toujours ici, ni VEP ni VariantValidator ne lisant la protéine. VEP les
omet, VariantValidator les écrit : la forme est posée en un seul endroit
(`predictedProtein`, `js/util.js`), pour que l'encart, la nomenclature complète et le
commentaire ne divergent pas. `p.?` — effet protéique indéterminé — reste nu.

## Export DEFGEN

Sous l'encart **Identité de la variation**, deux boutons **Export DEFGEN (hg38)** et
**(hg19)** téléchargent la variation dans le fichier CSV que propose MobiDetails sur ses
fiches : mêmes 25 colonnes, même ordre, même séparateur (`;`), même nom de fichier
(`hg38-17-7675088C-T.csv`). Ici, ni clé ni variation déjà créée dans MobiDetails : le
fichier est écrit par le navigateur sur les données affichées (`js/defgen.js`).

| Colonnes | Contenu |
|---|---|
| `GENE`, `NM`, `ENST` | gène, transcrit retenu, transcrit Ensembl équivalent (sans version, comme MobiDetails) |
| `VARIANT`, `VARIANT_C`, `VARIANT_P` | `NM_000546.6:c.524G>A`, `c.524G>A`, `p.(Arg175His)` — `p.(?)` sans effet protéique connu |
| `CHROMOSOME`, `POSITION_GENOMIQUE`, `GENOME_REFERENCE`, `NOMENCLATURE_HGVS` | position VCF et nomenclature g. dans l'assemblage choisi |
| `RS`, `LOCALISATION` | rsid, `exon 5` ou `intron 4` |
| `CONSEQUENCES` | effet **protéique**, dans le vocabulaire de MobiDetails : `missense`, `nonsense`, `frameshift`, `silent`, `inframe deletion`… ; `unknown` pour une variation intronique, d'épissage ou d'UTR |
| les douze autres | vides, comme chez MobiDetails |

`CLASSESUR5` reste donc **vide**, même quand une classe est cochée : c'est dans DEFGEN
qu'elle se pose.

Les boutons attendent les sources qui remplissent une colonne (ENST, rsid, hg19). Le
fichier hg19 n'existe que si la nomenclature hg19 est vérifiée ; sinon le bouton reste
inactif et son infobulle en donne la raison.
