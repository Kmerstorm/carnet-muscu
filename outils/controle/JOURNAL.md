# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : 06ef55f (V102, Android 1.0.20). Toutes les corrections du 23/12 11 h 38 y sont arrivées (V100) : la liste ci-dessous repart de zéro.
- Mesures du 23/12 21 h (processeur ralenti 4×, main → branche, passages alternés, sombre / clair) : Bilan du mois, première image 144 → 47 ms / 134 → 53 ms, travail total sur 0,8 s 531 → 255 ms / 522 → 327 ms · menu, première image 118 → 92 / 108 → 88 ms · réduire la séance 117 → 92 / 97 → 87 ms · rouvrir la séance 102 → 94 / 97 → 78 ms.
- Ouverture : 3 200 ms (sombre) et 3 050 ms (clair) au banc ; rien n'y a été changé.

## Corrections en attente de l'accord de Francois
- 23/12 21 h · Fin de séance : les cartes « Records » restaient invisibles (opacité 0 après l'animation) → visibles.
- 23/12 21 h · Bilan de l'année en sombre : barres, points, cartes et bouton Partager noirs sur noir → visibles ; dessins au trait à la place des emojis ; image partagée au nom de REPUSH (elle portait encore l'ancien nom et l'ancien violet) ; grands chiffres sur une ligne en 320 px.
- 23/12 21 h · Bilan du mois : la page s'affiche avant de dessiner l'image.
- 23/12 21 h · Menu : l'écran caché est figé 0,4 s après l'ouverture, plus avant la première image.
- 23/12 21 h · Séance : réduire et rouvrir ne recalculent plus la page cachée pour rien.
- 23/12 21 h · Playlists : le bouton retour referme le panneau au lieu de quitter la page ; petit texte agrandi.
- 23/12 21 h · Courbes en sombre : cadre parasite retiré, repères discrets, chiffres nets (Corps, exercice, fiche athlète du coach).
- 23/12 21 h · Clair : titre « Séance terminée » lisible sur la photo, contour des champs dans les fenêtres. Coach : pastille noire vide retirée des programmes sans exercice.

## Décisions de Francois
- 22/12 : fiches d'exercice (onglet Technique compris) : ne pas y toucher, ses petits conseils lui conviennent.
- 22/12 : ouverture : carte blanche, à reprendre au fil des passages.
- 23/12 : attention particulière à la version ordinateur et à ses adaptations de format.
- 23/12 : annonces : les photos des coachs seront des photos de profil, on doit les voir en entier.

## À traiter, par priorité
1. Progression : ≈ 95-130 ms à l'ouverture (20 ms de code, 20 ms de style, 277 éléments).
2. Décocher une série : très variable (45 à 200 ms) ; à tracer.
3. Rouvrir la séance : il reste une passe de style dans l'image suivante (défilement vers la série en cours, 179 éléments).
4. Changement d'écran : seconde passe de style à la fin (`body.move78` retiré) et arrivée des lignes de l'historique (`content-visibility`).
5. Ordinateur, athlète : séance en cours et menu encore en colonne étroite ; fenêtres du coach noires au lieu de bleu nuit.
6. Clair : champs de My Coach plus foncés que ceux des fenêtres.
7. Séance : boutons − / + (28×37) et numéro de série (26×35) en 320 px, collés à leurs voisins.
8. Bilan de l'année : textes de l'image partagée en français même en anglais.
9. Flous : à mesurer sur un vrai téléphone avant d'y toucher.
10. Ouverture : ≈ 3 s dont ≈ 2 s d'animation voulue. À reprendre avec `duel.py` et au moins 11 passages.

## Essayé, sans gain mesuré (annulé)
- Attendre la fin de lecture de la page avant le premier affichage ; poser le grain sur deux éléments au lieu de toute la page ; une image d'attente de moins avant le fondu.
- Menu : figer l'écran caché après l'animation, seul (≈ 10 ms) ; le gain n'arrive qu'en retirant aussi `pointer-events` de `.inMenu33` (fait le 23/12 21 h).
- Ouverture : code principal dans des fichiers séparés (≈ −0,1 s, trop risqué pour ce gain) ; tous les flous retirés (rien) ; bas de l'accueil dessiné à l'approche (rien).

- Éclater les règles `:is(…)` du dernier composant en sélecteurs simples (68 règles) : aucun gain mesurable.

## Fausses alertes, ne pas recorriger
- Coach `diet82` identique à l'accueil avec l'onglet Nutrition allumé : adresse du banc seulement.
- Grain des écrans coach : écarts jusqu'à 15/255 d'un passage à l'autre, toujours là.
- Second affichage complet de l'accueil 0,9 s après l'ouverture : seulement quand la fiche du coach a changé (toujours le cas dans le banc, première ouverture).
- « Omoplates serrées… » dans la courbe d'un exercice : note du carnet fictif.
- Pastilles violettes du logo Alpha Progression et couleurs des programmes : voulues.
- Écrans coach « changés » à moins de 15/255 : grain aléatoire (figé dans le banc depuis le 22/12 16 h).
- Saccades de Corps en sombre : bruit de mesure (6 passages alternés : 1 image perdue sur V92, 2 sur la branche).

- « 0 Modèles » collé au bord (accueil coach) : bouton sans cadre, rien à voir à l'œil.
- Fiche exercice, bande à coins carrés : ne pas toucher (décision de Francois).

- « Version undefined », chiffres vides dans Mes programmes du coach : carnet fictif du banc.
- Cloche « +1 » et « 0 Modèles » collés au bord : voulus.
- « Message de Camille » qui apparaît ou non selon l'instant de la photo.

## Zones contrôlées en plus
- 23/12 21 h : bilan de l'année (8 pages + image partagée), playlists, bouton retour (menu, fiche, playlists, bilan annuel, séance), carte des records en fin de séance, gestes en séance (cocher, réduire, rouvrir). Le banc couvre désormais tout cela sauf les gestes en séance. Reste : clavier ouvert, taille « Normal », glisser-déposer de l'éditeur, lecture d'une playlist enregistrée.
- 23/12 11 h 38 : pages Séries par muscle, Mon cycle, Sommeil/poids/calories, Bilan du mois, Photos ; My Coach (toutes les pages) ; fiche d'un athlète côté coach ; annuaire avec photos ; ordinateur à 1 024, 1 280, 1 440 et 1 920 px ; tablette. Le banc les couvre (`my:`, `@`, 1280 px, option `--racine` pour comparer deux versions). Reste : clavier ouvert, retour arrière du téléphone, bilan annuel, playlists, taille « Normal », glisser-déposer de l'éditeur.
- 22/12 16 h : fiche exercice, filtres, menu « … » d'exercice, toute la séance, objectif, repos plein écran, fin de séance, séance dépliée et modifiée, ajout de mesure, programmes, analyse, courbe. Reste : clavier ouvert, glissés rapides dans le menu, retour arrière du téléphone, bilan annuel, messagerie coach, playlists, taille « Normal ».

## Passages
- 22/12 : mise en place, 91 écrans, 25 → 16 types de défauts. Séance complète vérifiée dans les deux thèmes.
- 22/12 16 h : V92, 131 écrans, 58 défauts sur `main` → 20 sur la branche. Séance terminée et enregistrée vérifiée dans les deux thèmes, aucune erreur. 7 corrections, dont 4 de vitesse.
- 22/12 18 h (demande de Francois) : reste de la liste traité, 4 corrections de plus. Défauts repérés : 20 → 4 types environ. Séance complète revérifiée dans les deux thèmes.
- 23/12 11 h 38 : main 0a88598 puis 7e2e3dc, 203 écrans (131 avant), 8 types de défauts → 7. Deux gains de vitesse, version ordinateur reprise, annonces. Séance complète vérifiée dans les deux thèmes, aucune erreur.
- 23/12 21 h : main 06ef55f, 239 écrans (203 avant), 8 corrections dont 3 de vitesse. Séance complète et bouton retour vérifiés dans les deux thèmes, aucune erreur.
