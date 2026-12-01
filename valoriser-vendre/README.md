# Valoriser Vendre, refonte du site

Site vitrine en une page, pensé comme une visite : chaque coup de molette fait avancer d'une pièce.

## Voir le site

Les images de la scène avant/après se chargent par le réseau, il faut donc un petit serveur local :

```
cd valoriser-vendre
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Le parcours

1. L'entrée : le monogramme VA s'ouvre comme deux battants de porte sur un film de quatre pièces bordelaises.
2. Le séjour : la pièce vide du Bouscat se meuble au fil du défilement (142 images).
3. Les prestations : une photo plein écran par prestation, en fondu enchaîné.
4. La méthode : quatre étapes et quatre photos en diagonale.
5. La galerie : les réalisations défilent à l'horizontale.
6. Chez Fanny : présentation, carte de la côte, chiffres clés.
7. Les avis, les tarifs et l'estimation interactive.
8. Les questions, la zone d'intervention, le contact.

Un petit plan en bas à droite indique la pièce de la visite où l'on se trouve.

## Fichiers

- `index.html`, `css/style.css`, `js/main.js` : le site.
- `vendor/` : GSAP 3.15 (ScrollTrigger, SplitText) et Lenis 1.3, hébergés localement.
- `fonts/` : Marcellus (titres, proche du Trajan de la marque) et Josefin Sans (texte, police du site actuel).
- `img/` : photos des réalisations en WebP, deux tailles chacune.
- `seq/` : la transition avant/après, générée avec Higgsfield (Minimax Hailuo) à partir des deux vraies photos du projet du Bouscat.
- `media/` : le film d'ouverture, rendu avec HyperFrames.
- `film/` : la composition HyperFrames source. Pour la rendre à nouveau : `npx hyperframes render -f 24 -o film.mp4` depuis ce dossier.

## À confirmer avant mise en ligne

- L'attribution des photos aux réalisations (ville, type de bien, client) a été déduite des noms de fichiers du site actuel.
- La liste « Ils nous confient leurs biens » reprend les logos de la page Prestations.
- Les citations clients sont raccourcies. Le texte complet figure sur le site actuel.
- Les boutons de devis ouvrent un e-mail prérempli vers contact@valoriservendre.com. Un vrai formulaire demandera un service d'envoi.
- Les liens Mentions légales et Confidentialité pointent vers les pages du site actuel.
