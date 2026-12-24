# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : c940dab (V103, Android 1.0.21). Toutes les corrections du 23/12 21 h y sont arrivées : la liste ci-dessous repart de zéro.
- Mesures du 24/12 12 h (processeur ralenti 4×, main → branche, passages alternés, `gestes.py`, sombre / clair), image suivante : valider une série 88 → 56 / 88 → 45 ms · exercice suivant 58 → 50 / 71 → 47 ms · démarrer 242 → 187 / 231 → 198 ms · rouvrir 71 → 52 / 72 → 50 ms · réduire : pareil.
- Chrono de séance : calcul de style 111 → 0 ms par 10 s ; pendant le repos 268 → 59 / 269 → 60 ms ; grand minuteur, travail total 3 660 → 2 080 / 3 670 → 1 970 ms par 10 s.
- Ouverture : 2 540-2 820 ms au banc ; rien n'y a été changé.

## Corrections en attente de l'accord de Francois
- 24/12 12 h · Séance : le chrono et le minuteur ne recalculent plus toute la page à chaque seconde.
- 24/12 12 h · Grand minuteur : seul le cadran est recalculé pendant que l'arc tourne.
- 24/12 12 h · Séance : démarrer, rouvrir et changer d'exercice sans calculs répétés.
- 24/12 12 h · Valider une série : un seul dessin, même en cas de record.
- 24/12 12 h · Appli Android, clavier ouvert : la barre du bas s'efface et le champ en cours reste visible.
- 24/12 12 h · Taille « Normal » : onglets, « Intermédiaire » et recherche tiennent dans leur case.
- 24/12 12 h · Séance : boutons − / + et numéro de série plus faciles à toucher, dessin inchangé.
- 24/12 12 h · My Coach en clair : champs et boutons clairs comme ailleurs ; titre « Partager aussi » décollé.
- 24/12 12 h · Coach : « Ajouter une séance » décollé du bas du cadre.
- 24/12 12 h · Courbes : étiquette aux couleurs du thème et qui ne cache plus les points ; calendrier clair : point visible sur le jour choisi.
- 24/12 12 h · Clair : halo violet autour du champ en cours → bleu du thème.

## Décisions de Francois
- 22/12 : fiches d'exercice (onglet Technique compris) : ne pas y toucher, ses petits conseils lui conviennent.
- 22/12 : ouverture : carte blanche, à reprendre au fil des passages.
- 23/12 : attention particulière à la version ordinateur et à ses adaptations de format.
- 23/12 : annonces : les photos des coachs seront des photos de profil, on doit les voir en entier.

## À traiter, par priorité
1. Démarrer une séance : reste ≈ 155-200 ms (un calcul complet pour ajuster le titre, puis un second ≈ 40 ms quand la fenêtre est vidée 165 ms après). Piste : vider la fenêtre après l'animation.
2. Changement d'écran : ≈ 40 ms de style pour 240-300 éléments ; seconde passe à la fin (`body.move78` retiré) et arrivée des lignes de l'historique (`content-visibility`).
3. Progression, première ouverture : ≈ 40 ms de code (`stats43`, `musclesOf`), 10 ms ensuite ; garder les muscles en mémoire.
4. Toute modification d'enfants dans `#workout` ou `#sheet` relance les règles `:has()` posées sur `body` (≈ 8 ms) : écrire dans le nœud texte (`say`) quand seul un chiffre change.
5. Ordinateur, athlète : séance en cours et menu encore en colonne étroite ; fenêtres du coach noires au lieu de bleu nuit.
6. Taille « Normal » en 320 px : « 2,5 L » sur deux lignes, « Progression » collé au bouton central de la barre.
7. Bilan de l'année : textes de l'image partagée en français même en anglais.
8. Flous : à mesurer sur un vrai téléphone avant d'y toucher.
9. Ouverture : ≈ 2,6-3 s dont ≈ 2 s d'animation voulue. À reprendre avec `duel.py` et au moins 11 passages.

## Essayé, sans gain mesuré (annulé)
- Attendre la fin de lecture de la page avant le premier affichage ; poser le grain sur deux éléments au lieu de toute la page ; une image d'attente de moins avant le fondu.
- Menu : figer l'écran caché après l'animation, seul (≈ 10 ms) ; le gain n'arrive qu'en retirant aussi `pointer-events` de `.inMenu33` (fait le 23/12 21 h).
- Ouverture : code principal dans des fichiers séparés (≈ −0,1 s, trop risqué pour ce gain) ; tous les flous retirés (rien) ; bas de l'accueil dessiné à l'approche (rien).

- Éclater les règles `:is(…)` du dernier composant en sélecteurs simples (68 règles) : aucun gain mesurable.

## Fausses alertes, ne pas recorriger
- Écran `courbe` changé entre un ancien et un nouveau banc : l'exercice affiché n'est plus le même depuis l'ajout des écrans `normal-*`.
- « 0 Bilans reçus » sur l'accueil coach avec un bilan à lire : le carnet fictif n'a pas de bilan de la semaine.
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
- 24/12 12 h : clavier ouvert (recherche, mesure, questionnaire, message, annuaire, réglages, série), taille « Normal » en 390 et 320 px, coût du chrono et des deux minuteurs. Le banc les couvre (`parcours`, écrans `normal-*`, `gestes.py`). Reste : glisser-déposer de l'éditeur, lecture d'une playlist enregistrée, clavier côté coach.
- 23/12 21 h : bilan de l'année (8 pages + image partagée), playlists, bouton retour (menu, fiche, playlists, bilan annuel, séance), carte des records en fin de séance, gestes en séance (cocher, réduire, rouvrir). Le banc couvre désormais tout cela sauf les gestes en séance. Reste : clavier ouvert, taille « Normal », glisser-déposer de l'éditeur, lecture d'une playlist enregistrée.
- 23/12 11 h 38 : pages Séries par muscle, Mon cycle, Sommeil/poids/calories, Bilan du mois, Photos ; My Coach (toutes les pages) ; fiche d'un athlète côté coach ; annuaire avec photos ; ordinateur à 1 024, 1 280, 1 440 et 1 920 px ; tablette. Le banc les couvre (`my:`, `@`, 1280 px, option `--racine` pour comparer deux versions). Reste : clavier ouvert, retour arrière du téléphone, bilan annuel, playlists, taille « Normal », glisser-déposer de l'éditeur.
- 22/12 16 h : fiche exercice, filtres, menu « … » d'exercice, toute la séance, objectif, repos plein écran, fin de séance, séance dépliée et modifiée, ajout de mesure, programmes, analyse, courbe. Reste : clavier ouvert, glissés rapides dans le menu, retour arrière du téléphone, bilan annuel, messagerie coach, playlists, taille « Normal ».

## Passages
- 22/12 : mise en place, 91 écrans, 25 → 16 types de défauts. Séance complète vérifiée dans les deux thèmes.
- 22/12 16 h : V92, 131 écrans, 58 défauts sur `main` → 20 sur la branche. Séance terminée et enregistrée vérifiée dans les deux thèmes, aucune erreur. 7 corrections, dont 4 de vitesse.
- 22/12 18 h (demande de Francois) : reste de la liste traité, 4 corrections de plus. Défauts repérés : 20 → 4 types environ. Séance complète revérifiée dans les deux thèmes.
- 23/12 11 h 38 : main 0a88598 puis 7e2e3dc, 203 écrans (131 avant), 8 types de défauts → 7. Deux gains de vitesse, version ordinateur reprise, annonces. Séance complète vérifiée dans les deux thèmes, aucune erreur.
- 23/12 21 h : main 06ef55f, 239 écrans (203 avant), 8 corrections dont 3 de vitesse. Séance complète et bouton retour vérifiés dans les deux thèmes, aucune erreur.
- 24/12 12 h : main c940dab, 260 écrans (239 avant), 11 corrections dont 4 de vitesse. Défauts sur les mêmes écrans : 8 → 6 types. Séance complète, clavier et bouton retour vérifiés dans les deux thèmes, aucune erreur.
