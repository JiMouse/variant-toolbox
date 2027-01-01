# variant-toolbox

Version web de la **ToolBox SNV** de `MacroCES_Web.xlsm` : on saisit une variation, la
page récupère les chiffres, donne les liens vers les bases et rédige le commentaire en
français ou en anglais.

→ **https://jimouse.github.io/variant-toolbox/**

Page statique, sans étape de build, hébergée sur GitHub Pages. Aucune donnée patient ne
transite : seules les coordonnées de la variation sont envoyées aux services interrogés.

## Utilisation

1. Saisir la variation, sous l'une des quatre formes :

   | Forme | Exemple | Transcrit utilisé |
   |---|---|---|
   | HGVS sur transcrit RefSeq | `NM_000546.6:c.524G>A` | celui qui est saisi |
   | pseudo-VCF hg38 | `chr17-7675088-C-T` | MANE Select |
   | HGVS génomique hg38 | `chr1:g.11117005T>A` | MANE Select |
   | gène + nomenclature c. | `MTHFR:c.665C>T` | MANE Select |

2. Choisir la classe (3, 4 ou 5).
3. **Analyser**, puis **Copier** le commentaire.

Une analyse se partage par son URL : `?v=chr17-7675088-C-T&class=5&lang=fr`.

Deux clés API facultatives, **OMIM** et **MobiDetails**, se saisissent dans le panneau
**Paramètres** et restent dans le navigateur. Détail : [docs/utilisation.md](docs/utilisation.md).

## Ce que la page affiche

| Élément | Contenu | Détail |
|---|---|---|
| Identité de la variation | nomenclatures hg38 et hg19, transcrit Ensembl, export CSV pour DEFGEN | [nomenclatures](docs/nomenclatures.md) |
| Épisignature Epi2Diag | signature disponible pour le gène, et son niveau d'exploitabilité | [episignatures](docs/episignatures.md) |
| Structure exonique | distance aux jonctions, conséquence d'un saut d'exon, schémas | [structure-exonique](docs/structure-exonique.md) |
| Chiffres et phénotypes | gnomAD, prédicteurs, conservation, SpliceAI, ClinVar, maladies associées | [sources](docs/sources.md) |
| Classification ACMG | critères étayés par les chiffres, force de PVS1, cumuls à éviter | [acmg](docs/acmg.md) |
| Commentaire | texte FR/EN repris de la macro, avec ses corrections | [ecarts-macro](docs/ecarts-macro.md) |

La page **ne calcule aucune classe** : la seule classe est celle que pose le biologiste.

## Développement

```bash
for t in tools/test-*.mjs; do node "$t" || break; done    # tests, sans réseau
node tools/validate.mjs "chr17-7675088-C-T:5"             # chaîne complète, avec réseau
```

| Dossier | Contenu |
|---|---|
| `index.html`, `css/` | page et styles |
| `js/app.js`, `js/i18n.js` | câblage de l'interface, libellés FR/EN |
| `js/variant.js`, `js/sources.js`, `js/annotate.js` | normalisation de la saisie, clients des API, chiffres et seuils |
| `js/comment.js`, `js/links.js`, `js/defgen.js` | commentaire, liens, export DEFGEN |
| `js/structure.js`, `js/schema.js` | géométrie exonique, schémas SVG |
| `js/acmg.js`, `js/pvs1.js`, `js/episignatures.js` | critères ACMG, force de PVS1, liste Epi2Diag |
| `js/util.js` | réseau (réessais), nombres |
| `tools/` | tests et validation en ligne de commande |

Notes techniques :

- [docs/cors.md](docs/cors.md) : services appelables depuis un navigateur, et ceux qui restent en lien seul
- [docs/ensembl.md](docs/ensembl.md) : choix de l'endpoint VEP et solutions de repli
- [docs/latence.md](docs/latence.md) : profil et optimisation du temps d'analyse
- [docs/validation.md](docs/validation.md) : tests et passages sur variations réelles
- [variant_toolbox_web_spec.md](variant_toolbox_web_spec.md) : spécification d'origine
