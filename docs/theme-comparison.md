# Comparatif des cinq thèmes Folio

Le même site de démonstration, *Out walking*, est décliné sur les cinq thèmes. Le texte, les photos, les liens et les sections sont identiques. La page comprend le hero et les compositions éditoriales et les blocs de lien de paiement. Le contenu et l’ordre des sections sont vérifiés par les tests.

| Thème | Accès local | Ce que le comparatif permet de vérifier |
| --- | --- | --- |
| Neutral | [Ouvrir](http://127.0.0.1:4336/neutral/) | Le texte et l’action gardent la priorité. La photo panoramique laisse apparaître la transition vers la section suivante. |
| Paper90 | [Ouvrir](http://127.0.0.1:4336/paper90/) | Les titres plus grands et le grain font ressortir la palette. Les liens et légendes utilisent une taille de lecture ordinaire. |
| Gazette | [Ouvrir](http://127.0.0.1:4336/gazette/) | Le titre, le texte et l’action suivent un axe à gauche. La photo a son propre cadre à droite. Dans les articles, la largeur de lecture et l’espacement des intertitres restent stables. |
| Aperture | [Ouvrir](http://127.0.0.1:4336/aperture/) | L’image ouvre la composition sur ordinateur. Sur téléphone, le titre et l’action passent au-dessus. La première image de la galerie garde un cadrage plus haut que les autres. |
| Fieldwork | [Ouvrir](http://127.0.0.1:4336/fieldwork/) | Le rapport entre texte et photo sert de repère. Les sections services, processus et contact donnent trois densités différentes avec la même échelle d’espacement. |

## Vérifications

- Hallmark produit cinq captures par thème. Les prises à 1 280, 1 440 et 1 920 px montrent le premier écran, et celles à 375 et 1 440 px couvrent la page entière.
- À 320, 390, 768, 1 280 et 1 920 px, le titre et l’action principale sont visibles au premier écran, les liens restent dans le cadre et le bouton flottant d’édition est absent. Les cinq thèmes ont également été vérifiés en sombre à 390 px.
- Le menu mobile est un composant HTML natif utilisable au clavier. Le pied de page reprend les liens du menu dans le plan du site. La navigation reste disponible sans JavaScript.
- La revue indépendante a identifié une hiérarchie d’images trop uniforme dans la galerie mobile d’Aperture. Le cadrage de la première image a été relevé et vérifié dans la version finale.
- Dans l’éditeur, Pages, Sections et Design s’excluent mutuellement. Les parcours vérifiés couvrent aussi l’insertion par recherche, la palette au clavier, le panneau photo et le changement de côté du panneau. Le contrôle Hallmark couvre l’éditeur réel et les panneaux Design et Section dans Storybook.

Les cinq sites publics et les trois vues de l'éditeur obtiennent zéro échec et zéro réflexe ouvert. Les avertissements du comparatif concernent la longueur voulue du catalogue complet. Les remarques de finition de l’éditeur concernent le gabarit partagé des contrôles.
