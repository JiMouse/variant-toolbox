# Utilisation

## Saisie et interface

1. Saisir la variation, sous l'une des quatre formes :
   - HGVS sur transcrit RefSeq — `NM_000546.6:c.524G>A` (le gène entre parenthèses
     est accepté : `NM_000546.6(TP53):c.524G>A`) ;
   - pseudo-VCF hg38 — `chr17-7675088-C-T` (`17:7675088:C:T` fonctionne aussi) ;
   - HGVS génomique hg38 — `chr1:g.11117005T>A` (`1:g.…` et l'accession RefSeq
     `NC_000001.11:g.…` fonctionnent aussi) ;
   - gène + nomenclature, sans transcrit — `MTHFR:c.665C>T`.

   Cinq **exemples cliquables**, sous le champ, couvrent ces quatre formes : un clic
   remplit la saisie et lance l'analyse, sans changer la classe cochée.
2. Choisir la classe (3, 4 ou 5).
3. **Analyser.** Les chiffres, les liens et le commentaire s'affichent ;
   le bouton **Copier** du commentaire met celui-ci dans le presse-papier, et chaque
   nomenclature de l'encart **Identité de la variation** porte le sien
   ([nomenclatures.md](nomenclatures.md)).

Le choix du **transcrit** suit la saisie : une entrée HGVS utilise le transcrit saisi,
avec une indication MANE oui/non (et le transcrit MANE rappelé si ce n'est pas
celui-là) ; les trois autres formes n'en nomment aucun et utilisent le transcrit
**MANE Select**. Le **transcrit Ensembl** correspondant et sa nomenclature c. sont
affichés à côté ([nomenclatures.md](nomenclatures.md)).

Pour les deux formes sans transcrit autres que le pseudo-VCF, **l'interface le dit** :
une entrée `chr1:g.…` annonce le MANE Select sur lequel porte l'annotation, et une
entrée `MTHFR:c.665C>T` annonce celui sur lequel la position c. a été **comptée** —
c'est lui qui décide alors de quelle variation il s'agit, et non seulement de la
nomenclature rendue. Le MANE Select du gène est lu chez **HGNC** (champ `mane_select`,
~40 ms), avec **VariantValidator** (`gene2transcripts_v2`, ~150 ms) en repli ; les deux
reconnaissent les symboles retirés (`MLL` → `KMT2A`), et le symbole d'aujourd'hui est
alors signalé. Un gène inconnu, un gène sans transcrit MANE Select (micro-ARN) et deux
services muets donnent trois messages distincts : ils ne se corrigent pas de la même
façon.

**Langue** : détectée depuis le navigateur, bouton FR/EN, choix mémorisé.
Le commentaire suit la langue de l'interface.

**Thème** : automatique (celui du système), clair ou sombre, par le bouton de
l'en-tête (un clic passe au choix suivant) ou dans le panneau **Paramètres**. Le choix est
appliqué aussitôt et mémorisé dans le navigateur.

On peut aussi partager une variation par l'URL :
`?v=chr17-7675088-C-T&class=5&lang=fr`. La barre d'adresse prend cette forme dès
qu'une analyse est lancée (et suit la classe et la langue), et le bouton
**Copier le lien** de l'encadré *Identité de la variation* la copie directement.

## Clés API

Saisies dans le panneau **Paramètres**, stockées **uniquement dans le navigateur**
(`localStorage`) et jamais dans le dépôt.

| Clé | Avec la clé | Sans la clé |
|---|---|---|
| **OMIM** | phénotypes et transmission depuis l'API OMIM | repli sur Monarch (nom, numéro MIM, transmission) |
| **MobiDetails** | création/lecture de l'identifiant et lien vers la fiche de la variation | lien vers la page d'accueil |

OMIM n'envoie aucun en-tête CORS : l'appel échoue normalement depuis un navigateur,
même avec une clé valide. L'application tente l'appel (utile derrière un proxy) puis
retombe silencieusement sur Monarch.
