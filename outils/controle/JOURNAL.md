# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : 6126df4 (V104, Android 1.0.22). Toutes les corrections du 24/12 12 h y sont arrivées : la liste ci-dessous repart de zéro.
- Mesures du 24/12 20 h 38 (processeur ralenti 4×, main → branche, 3 passages alternés, `gestes.py`, sombre / clair), image suivante : ouvrir le menu 84 → 74 / 90 → 63 ms · fermer le menu 56 → 37 / 68 → 39 ms · décocher 68 → 46 / 49 → 40 ms · exercice suivant 53 → 48 / 55 → 44 ms. Calcul de style : ouvrir le menu 93 → 49 / 102 → 41 ms · démarrer 311 → 189 / 261 → 188 ms. Changement d'écran, réduire, rouvrir, repos : pareil (au bruit près).
- Éléments recalculés : ouverture du menu 185 → 113, puis 249 → 0 une fois posé ; fermeture 375 → 103 ; fin de l'écran de départ 304 → presque rien (52 → 11 ms) ; fenêtre vidée après « Démarrer » 178 → 40.
- Ouverture : 2 650-2 920 ms au banc ; rien n'y a été changé.

## Corrections en attente de l'accord de Francois
- 24/12 21 h · Toute l'appli : ouvrir ou fermer quelque chose ne recalcule plus tous les boutons et icônes de la page.
- 24/12 21 h · Menu : ouverture et fermeture sans recalculer l'écran caché derrière.
- 24/12 21 h · Démarrage de séance : plus de recalcul de toute la séance quand l'écran de départ s'efface.
- 24/12 21 h · Progression : muscles de chaque exercice lus une seule fois (≈ 6 ms à la première ouverture).
- 24/12 21 h · My Coach : titres, retour et haut de page comme les autres écrans ; les pages ne s'ouvrent plus décalées, barre REPUSH coupée.
- 24/12 21 h · Fin de séance : le bandeau « Nouveau record » ne cache plus les records ; coupe décollée du nom.
- 24/12 21 h · Progression et Records : traits en trop retirés.
- 24/12 21 h · Clair : cases de l'éditeur de séance (mauves) et du programme de charge (grises) comme les autres champs.
- 24/12 21 h · Petit écran en taille « Normal » : objectif d'eau, barre du bas et raccourcis My Coach ne se touchent plus.
- 24/12 21 h · Bilan de l'année : image partagée en anglais quand l'appli est en anglais.

## Décisions de Francois
- 22/12 : fiches d'exercice (onglet Technique compris) : ne pas y toucher, ses petits conseils lui conviennent.
- 22/12 : ouverture : carte blanche, à reprendre au fil des passages.
- 23/12 : attention particulière à la version ordinateur et à ses adaptations de format.
- 23/12 : annonces : les photos des coachs seront des photos de profil, on doit les voir en entier.

## À traiter, par priorité
1. Réduire la séance : 113-140 ms avant la première image, le geste le plus lent. Tout l'accueil est réécrit (438 éléments). Piste : ne remplacer que les blocs dont le texte a changé ; attention aux ajouts faits après le rendu (cloche, vignettes).
2. Changement d'écran : ≈ 40 ms de style pour 240-300 éléments neufs ; seconde passe à l'arrivée des lignes de l'historique (`content-visibility`).
3. Bandeau : `toast()` force une mise en page complète (≈ 24 ms) au moment où une série est cochée.
4. Ordinateur, athlète : séance en cours et menu encore en colonne étroite ; fenêtres du coach noires au lieu de bleu nuit.
5. Bilan de l'année : les pages elles-mêmes (pas l'image) sont à relire en anglais.
6. Page « WhatsApp » encore dans le code côté athlète (`goto50('contact')`), sans bouton pour y aller : à retirer du code un jour.
7. Flous : à mesurer sur un vrai téléphone avant d'y toucher.
8. Ouverture : ≈ 2,6-3 s dont ≈ 2 s d'animation voulue. À reprendre avec `duel.py` et au moins 11 passages.

## Règle à garder pour la vitesse (trouvée le 24/12 21 h)
- Une règle du type `x:has(…) button`, `… i`, `… b`, `… strong` ou `[class*="…"]>i` / `[style*="…"] b` oblige le navigateur à recalculer TOUS les boutons, icônes… de la page dès qu'une classe change sur `body`, `#modal`, `#drawer`, `#workout`. Toujours finir ces sélecteurs par une classe précise (`.mq-tab`, `.gm`, `.bgi`, `.wrb`, `.g89v`).
- `inert` posé sur un grand bloc recalcule tout son contenu ; `aria-hidden` ne coûte rien quand le bloc est déjà recouvert et que Tab est gardé.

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
- « Message de Camille » sur presque toutes les photos : le banc recréait un message à chaque lecture (corrigé le 24/12 21 h).

## Zones contrôlées en plus
- 24/12 21 h : glisser-déposer de l'éditeur de séance, focus du menu (les deux dans `parcours`), filtres et ajout d'exercice, éditeur, programme de charge, Mes programmes, Programmes REPUSH, pages Rappels et Entraînement de My Coach, recherche de restes de violet en clair, ouverture et fermeture du menu dans `gestes.py`. Reste : lecture d'une playlist enregistrée, clavier côté coach, pages du bilan de l'année en anglais.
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
- 24/12 21 h : main 6126df4 (V104), 260 écrans, 10 corrections dont 4 de vitesse. Défauts : 8 → 7 types. Séance complète, menu, éditeur, clavier et bouton retour vérifiés dans les deux thèmes, aucune erreur.
