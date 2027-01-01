# Écarts avec la macro

**Corrigé** (demandé par la spécification) — la phrase de conservation.
Dans `comment.GetComment`, le test `If var_type = "missense"` arrive **après** le
`Select Case` qui a remplacé `var_type` par « variation faux-sens » : la phrase ne
sortait donc jamais. Et `var_conservation` était construite même quand le résidu
n'était pas conservé, ce qui produisait « résidu  au cours de l'évolution ».
Ici, la phrase n'est écrite que si **faux-sens ET GERP conservé ET phyloP > 4**.

**Corrigé par changement de source** :
- **SpliceAI** — la macro découpe la réponse avec `Split(…, "|")(1)`, un format que
  l'API ne renvoie plus : le bouton est inopérant. Le score retenu ici est le
  **maximum des quatre delta scores** (gain/perte, accepteur/donneur).
- **Signification ClinVar** — la macro la lisait dans la colonne SOPHiA
  `clinvar_significance`. Elle est ici **agrégée à partir des RCV** de MyVariant
  (pathogène / probablement pathogène / conflits → incertaine, etc.).
- **Brin négatif** — pour une saisie HGVS `c.` sur un gène du brin −, VEP renvoie les
  allèles dans le sens du transcrit. Ils sont complémentés pour que le pseudo-VCF,
  gnomAD, SpliceAI et InterVar reçoivent bien les allèles génomiques.
- **Alignement des indels** — HGVS décale un indel vers la **droite** dans une
  répétition, VCF l'aligne à **gauche**. Les deux formes sont donc calculées : la forme
  alignée à gauche pour gnomAD, MyVariant, SpliceAI, InterVar et les liens ; la forme
  HGVS pour la nomenclature du compte rendu. Sans cette étape, `p.Phe508del` sortait en
  `7-117559591-TCTT-T`, introuvable dans gnomAD, et le commentaire annonçait une
  variation « absente des bases de données de populations contrôle » pour la variation
  CF la plus fréquente (forme correcte `7-117559590-ATCT-A`, AF ≈ 1,19 %).
  Une saisie pseudo-VCF non normalisée est corrigée de la même façon.
- **HGVS génomique** — la macro écrivait `g.{pos}{ref}>{alt}`, ce qui donne
  `g.117559589CATCT>C` pour un indel. La notation HGVS correcte est utilisée ici
  (`g.117559592_117559594del`).
- **Parenthèses du `p.`** — la nomenclature du compte rendu écrit `p.(Arg175His)`,
  là où la macro reprenait le `p.Arg175His` de sa source. Les parenthèses HGVS
  disent « déduit, non observé », ce qu'est toute conséquence protéique calculée à
  partir d'une variation nucléotidique. La première ligne du commentaire diffère donc
  de celle de la macro par ces deux caractères.
- **Liste de prédictions vide** — la macro pouvait écrire « discordants (délétère :  ;
  toléré : SpliceAI) ». Une liste vide n'est plus écrite. **Le verdict lui-même n'a pas
  été touché.**
- Le bouton VEP de la macro appelle `VEP_url()`, **fonction absente du projet** ;
  le lien est reconstruit sur le modèle du lien VEP-splice.

**Conservé volontairement**, pour que la comparaison avec les commentaires déjà
validés reste sans bruit cosmétique :
- le texte HAS de la classe 3 est repris **mot pour mot**, y compris le double espace
  dans « de classe 3  ne doivent pas » et l'accord « ne doivent pas être utilisés » ;
- la phrase du domaine protéique n'a **pas** de point final, comme dans la macro ;
- la règle de verdict des prédictions reproduit `UBound(Split(…, ","))` : une liste
  d'**un seul** outil et une liste **vide** y valent toutes deux 0, donc un seul outil
  délétère face à zéro toléré ne donne pas « pathogène » mais « discordant ».

Ces trois points sont faciles à changer (`js/comment.js`) si vous le souhaitez.

## Verdict des prédictions — corrigé

Trois changements dans `predictionVerdict()` (`js/comment.js`) :

1. **`concordant_del`** exigeait que **REVEL ou MetaLR** soit délétère. Ces deux
   méta-prédicteurs ne notent que les faux-sens : pour un non-sens, un frameshift ou un
   variation d'épissage ils valent toujours `n.a.`, et le verdict retombait donc
   **systématiquement sur « discordants »**, même avec CADD et SpliceAI tous deux
   délétères. La concordance n'est maintenant exigée que si au moins un des deux est
   réellement disponible. BRCA1 `c.5467+1G>A` (SpliceAI 0,93 ; CADD 32) passe ainsi de
   « discordants » à « en faveur du caractère pathogène ».
2. **Comptage** : `UBound(Split(s, ","))` vaut 0 pour une liste vide **comme** pour une
   liste à un seul outil ; un outil délétère ne gagnait donc jamais contre zéro toléré.
   Les listes sont comparées par leur longueur réelle.
3. **Garde-fou** (`MIN_TOOLS_FOR_DIRECTION = 2`) : il faut au moins deux outils du côté
   gagnant pour affirmer une direction. Sans lui, la correction n° 2 faisait ressortir
   `p.Phe508del` — seul SpliceAI noté, à 0,01 — comme « en faveur du caractère bénin »
   dans un compte rendu de classe 5. Mettre la constante à `1` pour revenir à la simple
   comparaison des effectifs.

Inchangé : si REVEL et MetaLR sont tous deux disponibles et se contredisent, le verdict
reste « discordants » (MTHFR `c.665C>T`).

**Différences de fond à connaître** :
- La macro écrivait la fréquence depuis **gnomAD v2.1.1**. Ici le commentaire utilise
  **v4.1** par défaut ; le sélecteur du panneau *Paramètres* permet de repasser en
  v2.1.1 pour reproduire exactement une ancienne sortie. Les deux versions sont
  toujours affichées dans le tableau.
- Sans clé OMIM, la liste des phénotypes vient de Monarch : l'ordre n'est pas celui
  d'OMIM et la transmission peut manquer pour certaines entrées.
- **Plusieurs modes de transmission.** Quand Monarch en donne plusieurs pour une maladie
  (rétinite pigmentaire : AD, AR et liée à l'X), le commentaire n'en écrit aucun ; le
  panneau *Phénotypes* les liste tous.
- **Mode de transmission plus souvent renseigné.** La transmission est lue dans un
  appel Monarch groupé (`predicate=biolink:has_mode_of_inheritance`) et non plus dans
  l'objet `inheritance` d'une fiche `/entity`, souvent vide. Elle est donc trouvée
  **plus souvent** : trois phénotypes de contrôle passent de « ? » à « AD »
  (*hereditary breast carcinoma*, *familial pancreatic carcinoma*,
  *breast-ovarian cancer … 1*) et le commentaire gagne « de transmission autosomique
  dominante ». C'est le seul écart de sortie introduit par l'optimisation de latence
  ([latence.md](latence.md) § 3e) ; il est **conservé volontairement**, la
  donnée ajoutée étant correcte. Les comptes rendus de ces gènes ne sont donc plus
  comparables au caractère près avec ceux déjà produits par la macro.
- Les champs dbNSFP sont des tableaux (une valeur par transcrit). La première valeur
  est retenue, comme dans la macro ; l'interface signale les valeurs discordantes.
