# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : 7e2e3dc (V99, Android 1.0.17), fusionnée pendant le passage ; mesures faites sur 0a88598. Toutes les corrections du 22/12 y sont arrivées : la liste ci-dessous repart de zéro.
- Mesures du 23/12 11 h 38 (processeur ralenti 4×, main → branche) : déplier une séance passée 92 → 57 ms (sombre), 130 → 55 ms (clair) · travail de style sur 8 changements d'écran 633 → 429 ms (sombre), 686 → 462 ms (clair) · temps jusqu'à l'image, même parcours, 1 387 → 1 166 ms et 1 730 → 1 363 ms (somme des 8, bruit important d'un écran à l'autre).
- Ouverture : 3 026 → 2 853 ms (duel.py, 9 passages), dispersion trop large pour conclure à un gain ; rien n'a été changé dans l'ouverture.

## Corrections en attente de l'accord de Francois
- 23/12 11 h 38 · Changement d'écran : l'ancien écran n'est plus recalculé avant d'être remplacé.
- 23/12 11 h 38 · Historique : déplier une séance ne redessine que cette séance, la flèche tourne vraiment.
- 23/12 11 h 38 · Ordinateur, athlète (≥ 1 024 px) : fond sur toute la fenêtre, deux colonnes (accueil, progression, profil, paramètres, corps), calendrier fixe à gauche de l'historique, 4 groupes par ligne, fenêtres arrondies et centrées. Le fond couvre aussi les tablettes (≥ 560 px).
- 23/12 11 h 38 · Ordinateur, coach : logo, cloche remise sur le tableau des athlètes, lignes du tableau continues et noms longs terminés par « … », boutons à leur taille, 1 024 px sans débordement.
- 23/12 11 h 38 · Annuaire sur ordinateur : deux annonces par ligne, filtres sur une ligne. (La photo entière du coach est déjà dans main depuis la V99 : ma version a été retirée.)
- 23/12 11 h 38 · Message « Nouveau record » illisible en sombre (blanc sur blanc) → lisible ; texte foncé aussi en clair.
- 23/12 11 h 38 · Programmes de charge : même en-tête que les autres pages (retour, titre, +) au lieu d'un onglet seul.
- 23/12 11 h 38 · Pastille « Mode seul » : « Avec coach » quand un suivi existe (affichage seulement).
- 23/12 11 h 38 · Durées « 2h15 » partout, calendrier compris ; « 1 Exercice », « 0 série » ; date des bilans sans les secondes.
- 23/12 11 h 38 · Repère d'ouverture sur les volets, bouton de choix de photo arrondi, chiffre de la cloche en blanc (clair), types de réponse des questions de bilan lisibles en entier.

## Décisions de Francois
- 22/12 : fiches d'exercice (onglet Technique compris) : ne pas y toucher, ses petits conseils lui conviennent.
- 22/12 : ouverture : carte blanche, à reprendre au fil des passages.
- 23/12 : attention particulière à la version ordinateur et à ses adaptations de format.
- 23/12 : annonces : les photos des coachs seront des photos de profil, on doit les voir en entier.

## À traiter, par priorité
1. Menu : ≈ 110-140 ms à l'ouverture ; c'est `inert` sur l'écran caché qui recalcule ses ≈ 380 éléments (retirer `pointer-events` de `.inMenu33` seul ne change rien).
2. Bilan du mois : ≈ 130-155 ms, dont ≈ 40 ms de dessin de l'image dans la même tâche que l'affichage : la dessiner après la première image.
3. Changement d'écran : il reste une seconde passe de style à la fin (`body.move78` retiré, ≈ 10-15 ms) et l'arrivée des lignes de l'historique (`content-visibility`).
4. Ordinateur, athlète : séance en cours et menu encore en colonne étroite ; fenêtres du coach noires au lieu de bleu nuit.
5. Clair : titre « Séance terminée » posé sur une photo sombre ; champs de la fiche My Coach plus foncés qu'ailleurs ; « Nouvelle mesure » : champs sans contour.
6. Séance : boutons − / + (28×37) et numéro de série (26×35) en 320 px, collés à leurs voisins.
7. Flous : à mesurer sur un vrai téléphone avant d'y toucher.
8. Ouverture : ≈ 2,8 s dont ≈ 2 s d'animation voulue. À reprendre avec `duel.py` et au moins 11 passages.

## Essayé, sans gain mesuré (annulé)
- Attendre la fin de lecture de la page avant le premier affichage ; poser le grain sur deux éléments au lieu de toute la page ; une image d'attente de moins avant le fondu.
- Menu : figer l'écran caché après l'animation au lieu de tout de suite (≈ 10 ms seulement).
- Ouverture : code principal dans des fichiers séparés (≈ −0,1 s, trop risqué pour ce gain) ; tous les flous retirés (rien) ; bas de l'accueil dessiné à l'approche (rien).

- Éclater les règles `:is(…)` du dernier composant en sélecteurs simples (68 règles) : aucun gain mesurable.

## Fausses alertes, ne pas recorriger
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
- 23/12 11 h 38 : pages Séries par muscle, Mon cycle, Sommeil/poids/calories, Bilan du mois, Photos ; My Coach (toutes les pages) ; fiche d'un athlète côté coach ; annuaire avec photos ; ordinateur à 1 024, 1 280, 1 440 et 1 920 px ; tablette. Le banc les couvre (`my:`, `@`, 1280 px, option `--racine` pour comparer deux versions). Reste : clavier ouvert, retour arrière du téléphone, bilan annuel, playlists, taille « Normal », glisser-déposer de l'éditeur.
- 22/12 16 h : fiche exercice, filtres, menu « … » d'exercice, toute la séance, objectif, repos plein écran, fin de séance, séance dépliée et modifiée, ajout de mesure, programmes, analyse, courbe. Reste : clavier ouvert, glissés rapides dans le menu, retour arrière du téléphone, bilan annuel, messagerie coach, playlists, taille « Normal ».

## Passages
- 22/12 : mise en place, 91 écrans, 25 → 16 types de défauts. Séance complète vérifiée dans les deux thèmes.
- 22/12 16 h : V92, 131 écrans, 58 défauts sur `main` → 20 sur la branche. Séance terminée et enregistrée vérifiée dans les deux thèmes, aucune erreur. 7 corrections, dont 4 de vitesse.
- 22/12 18 h (demande de Francois) : reste de la liste traité, 4 corrections de plus. Défauts repérés : 20 → 4 types environ. Séance complète revérifiée dans les deux thèmes.
- 23/12 11 h 38 : main 0a88598 puis 7e2e3dc, 203 écrans (131 avant), 8 types de défauts → 7. Deux gains de vitesse, version ordinateur reprise, annonces. Séance complète vérifiée dans les deux thèmes, aucune erreur.
