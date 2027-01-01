# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Passages automatiques terminés le 25/12. Revue complète du 01/01 à la demande de Francois (fonctions, ergonomie, fluidité, mouvement), sur `main` 3859411 (V118, Android 1.0.35).
- V119 à V122 publiées pendant la revue : réunies à la branche le 01/01 (39dcd64), quatre conflits réglés en gardant les deux côtés ; la saisie en trois touches sert aussi aux nouveaux objectifs à compter (protéines, fruits, cardio, étirements, objectifs personnels).
- Dernière version de `main` contrôlée : 39dcd64 (V122), revue faite sur 3859411 (V118). Les corrections du 28/12 y sont (arrivées en V110) : la liste ci-dessous repart de zéro.
- 01/01, `gestes.py` V118 → branche, 3 passages, sombre / clair, ms jusqu'à l'image : aucun geste ralenti au-delà du bruit, sauf l'écran Progression (62 → 85 / 57 → 96) parce qu'il n'est plus vide : il s'ouvre sur 28 jours avec ses graphiques au lieu de 7 jours à zéro.
- 01/01, images pendant les animations (processeur ralenti 4×) : changement d'étape d'un volet 20-26 images avant et après, pas d'image de plus perdue.
- Bilan V89 → 25/12 : démarrer 309 → 119 / 336 → 144 · historique 160 → 96 / 188 → 110 · déplier une séance 141 → 48 / 144 → 42 · réduire 163 → 72 / 150 → 76 · + 250 ml 89 → 65 / 104 → 46 · cocher 114 → 77 / 91 → 86 · menu 107 → 87 / 94 → 83. Ouverture inchangée (2,65 s).

## Corrections en attente de l'accord de Francois
Bug
- 01/01 · Coach : « ← Athlètes » en haut d'une fiche ne faisait rien (erreur `a[p] is not iterable`, déjà dans V118) : réparé.
Mouvement (`css119`, `js119`, `morph119`)
- 01/01 · Volets à étapes (Ajouter, séances toutes faites…) : le volet disparaissait puis revenait à chaque étape ; il reste en place, change de hauteur et le contenu glisse dans le sens du parcours.
- 01/01 · Onglets, périodes, réglages à choix, barre du bas : la pastille glisse de l'ancien choix au nouveau.
- 01/01 · Historique : les séances suivantes glissent quand on en déplie ou replie une.
- 01/01 · Séance : la barre de repos monte du bas, reflet sur la série validée ; cercles d'objectifs et semaine partent de l'ancienne valeur.
Ergonomie
- 01/01 · Pages courtes qui dépassaient de peu (demande de Francois, 18 h 32) : les espaces se resserrent juste assez pour tenir sur un écran, puis la page réduit de 8 % au plus ; rien n'est retiré ; si ça ne suffit pas, espaces normaux. Accueil (3 séances) entier en 390 × 844, 412 × 870 et 430 × 932, comme My Coach, Applis connectées, Objectifs, Importer, Bilan du mois, messages, et côté coach planning, athlètes, nutrition, bilans, fiche. Volets : montent jusqu'à 94 % de l'écran quand ça suffit (Toute la séance, aperçus). Code : `fit119`, `fitSheet119`, règles `[data-fit]` avec `--f` de 0 à 1.
- 01/01 · Chrono hors de la séance (demande de Francois, 19 h 59) : la barre de repos cachait la barre du bas sur toutes les pages ; c'est maintenant une pastille centrée juste au-dessus (temps, « Passer »), toucher = grand chrono ; barre complète dès qu'on revient dans la séance. La page peut monter de 58 px de plus pour ne rien laisser dessous. Code : `mini123`, `css123`. Revenir dans l'appli n'ouvre le grand chrono que si la séance est affichée.
- 01/01 · Eau : + 250, + 500, + 750 ml d'un toucher, cercle, − 250 ml, saisie du total en option. Avant : taper des millilitres au clavier dans un volet vide aux deux tiers.
- 01/01 · Sommeil : − / + par 15 minutes, maintenir pour aller vite, « Effacer ». Pas et calories : même en-tête.
- 01/01 · Menu « … » d'un exercice : tuiles avec icônes sur deux colonnes, tout tient sans défiler ; mêmes icônes dans les options d'une série.
- 01/01 · Progression, Bilan du mois, Sommeil/poids/calories : s'ouvrent sur une période ou une mesure qui contient des données, tant que rien n'a été choisi.
- 01/01 · Aperçu d'une séance toute faite : deux boutons côte à côte sur un pied opaque (la liste passait derrière). Créer un programme : croix, retour, interrupteur.
- 01/01 · Tuiles seules sur leur ligne (Cardio, Bilans, Partage) : toute la largeur. « Mode seul / Avec coach » retiré des pages où il ne disait rien (gardé sur Objectifs avec un coach).
- 01/01 · Interrupteurs éteints visibles en sombre ; écart de poids en couleur neutre ; zones de toucher agrandies (biset, « 6 exercices », « Voir tout »).
- 01/01 · Coach : un seul bouton principal par écran, envoyer un programme = une liste ; volets et menu bleu nuit au lieu de noir.
- 01/01 · Ordinateur : séance en cours plus large, photo sur toute la fenêtre ; menu clair sans bande au milieu ; les 7 groupes d'exercices sur une ligne.
- 01/01 · Anglais : trois options de menu restaient en français.
Vitesse
- 01/01 · Nombres formatés avec un seul formateur gardé (comme les dates) : 4,8 → 1,6 ms de script sur Progression (processeur ralenti 4×).
- `index.html` à la racine (version sans compte) n'est pas régénéré ici : passer `outils/sans_compte.py` à la mise en ligne.

## Décisions de Francois
- 22/12 : fiches d'exercice (onglet Technique compris) : ne pas y toucher, ses petits conseils lui conviennent.
- 22/12 : ouverture : carte blanche, à reprendre au fil des passages.
- 23/12 : attention particulière à la version ordinateur et à ses adaptations de format.
- 26/12 : ouverture : ne plus toucher au chargement, l'animation reste telle quelle (remplace la carte blanche du 22/12).
- 23/12 : annonces : les photos des coachs seront des photos de profil, on doit les voir en entier.

## À traiter, par priorité
1. Écran Progression : seul écran sans gain depuis le 22/12.
2. Changement d'écran : ≈ 40 ms de style pour 240-300 éléments neufs ; seconde passe à l'arrivée des lignes de l'historique (`content-visibility`).
3. Cocher une série : ≈ 100 ms de style et mise en page en plusieurs passes. Remplacer la mise en page forcée de `toast()` par une lecture d'opacité : essayé, aucun gain mesuré.
4. Ordinateur, athlète : « Toute la séance » pourrait rester ouverte à gauche de l'exercice en cours ; menu encore en colonne au centre.
5. Anglais : fenêtres côté coach non passées en revue ; `messages.py` liste les messages, `anglais.py` les écrans.
6. Page « WhatsApp » encore dans le code côté athlète (`goto50('contact')`), sans bouton pour y aller : à retirer du code un jour.
7. Flous : à mesurer sur un vrai téléphone avant d'y toucher.
8. Ouverture : close, décision de Francois du 26/12 (ne pas toucher au chargement).
9. Largeur 320 px, taille « Normal » : « Historique » touche presque le bord de son onglet.

## Règle à garder pour la vitesse (trouvée le 24/12 21 h)
- Une règle du type `x:has(…) button`, `… i`, `… b`, `… strong` ou `[class*="…"]>i` / `[style*="…"] b` oblige le navigateur à recalculer TOUS les boutons, icônes… de la page dès qu'une classe change sur `body`, `#modal`, `#drawer`, `#workout`. Toujours finir ces sélecteurs par une classe précise (`.mq-tab`, `.gm`, `.bgi`, `.wrb`, `.g89v`).
- `inert` posé sur un grand bloc recalcule tout son contenu ; `aria-hidden` ne coûte rien quand le bloc est déjà recouvert et que Tab est gardé.
- 25/12 : `x+x` entre balises (`div+div`, `span+span`), `*+*` et `input:checked+span` obligent à recalculer tout le contenu des blocs suivants à chaque ajout. Écrire `div:is(:where(:not(:first-of-type)),b)` (même priorité) et `input:where([type=checkbox]):checked+span`. `:not(:checked)+span` reste coûteux même ainsi : poser l'état normal puis l'état coché.
- `pointer-events` s'hérite : le changer sur un grand bloc recalcule tout son contenu (écouter et bloquer les touchers à la place).
- `patch78` : ne vaut que pour l'accueil ; l'état est dans `home78`. `parcours` vérifie que le résultat est identique à un affichage complet.

- 01/01 : lire `innerWidth` ou `innerHeight` pendant un affichage oblige à tout mettre en page (+ 40 ms par écran, processeur ralenti 4×) : garder la valeur et la relire au `resize`. Poser un attribut sur `#app` après un `animate()` recalcule tout : le faire juste après `innerHTML`.

## Essayé, sans gain mesuré (annulé)
- Attendre la fin de lecture de la page avant le premier affichage ; poser le grain sur deux éléments au lieu de toute la page ; une image d'attente de moins avant le fondu.
- Menu : figer l'écran caché après l'animation, seul (≈ 10 ms) ; le gain n'arrive qu'en retirant aussi `pointer-events` de `.inMenu33` (fait le 23/12 21 h).
- 01/01 · Progression, réglages, profil : blocs sous l'écran dessinés à l'image suivante (`content-visibility`) : aucun gain sur 11 tours alternés, annulé.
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
- 01/01 : tous les boutons de tous les écrans et volets touchés un par un (`touches.py` : 311 dans les pages et 150 dans les volets côté athlète, 162 côté coach), 1 erreur trouvée et réparée ; mouvement image par image (`film.py`) ; écrans ajoutés depuis V112 (`premier.py`) ; 3 456 combinaisons de séances toutes faites (aucun exercice manquant ni en double) ; volets modifiés en anglais. Reste : lecture d'une playlist enregistrée, clavier côté coach.
- 28/12 : ergonomie. Aucun défilement horizontal caché dans les écrans à 390 et 360 px. Gestes sans équivalent visible : tous ont maintenant un bouton (glisser une série = « Supprimer la série » en touchant son numéro ; appui long = « Drop »).
- 25/12 20 h 38 : écran de départ image par image, messages courts (validé, record, annuler), animation d'ouverture, page de connexion (390, 360, 1 280 px, deux thèmes : rien à signaler), temps d'ouverture des panneaux (`panneaux.py`), messages en anglais (`messages.py`). Reste : lecture d'une playlist enregistrée, clavier côté coach.
- 25/12 12 h : toute l'appli en anglais (athlète, coach, séance, bilan de l'année) avec le nouvel outil `anglais.py` ; interrupteurs dans les deux thèmes ; position de l'accueil après une séance réduite. Reste : lecture d'une playlist enregistrée, clavier côté coach.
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
- 25/12 12 h : main dba9f9b (V105), 260 écrans, 5 corrections dont 3 de vitesse. Défauts : 7 types, inchangé ; aucun écran français modifié. Séance complète et accueil réaffiché vérifiés dans les deux thèmes, aucune erreur. Le banc gagne `anglais.py` et `repetes.py`.
- 25/12 20 h 38 (dernier) : main c525839 (V107), 260 écrans, 5 corrections dont 2 de vitesse. Défauts : 7 types, inchangé ; aucun autre écran modifié. Séance complète, écran de départ passé d'un toucher et accueil réaffiché vérifiés dans les deux thèmes, aucune erreur. Le banc gagne `demarrer.py`, `panneaux.py` et `messages.py`.
- 28/12 (demande de Francois, ergonomie) : main e3a3114 (V108), 260 écrans, défauts inchangés (7 types), seuls les écrans visés bougent. Menu : ouverture 46 → 38 / 77 → 66 ms. Séance complète et menu vérifiés dans les deux thèmes, aucune erreur.
- 01/01 (demande de Francois, revue complète) : main 3859411 (V118). 260 écrans, défauts 10 → 9 types (les 9 restants sont connus et voulus ou minimes), 110 écrans modifiés, tous voulus. Séance complète, bouton retour, menu, clavier et accueil réaffiché vérifiés dans les deux thèmes, 40 points sur 40, aucune erreur. Écrans de téléphone mesurés sur ordinateur, pas sur un vrai téléphone. Le banc gagne `premier.py`, `touches.py`, `film.py` et `hauteur.py`.
