# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : fccb348 (V92, Android 1.0.9), fusionnée dans la branche. Le fichier 1.0.9 ne contient pas les corrections : il embarque une copie de l’appli faite depuis `main`.
- Mesures de référence (processeur ralenti 4×, V92 → branche) : historique 146 → 104 ms (sombre), 196 → 125 ms (clair) · « Voir tout » les exercices ≈ 145 → 46 ms · taper une lettre dans la recherche ≈ 150 → 73 ms · déplier une séance passée 155-191 → 88-111 ms · menu ≈ 95 ms · fiche exercice ≈ 97 ms.
- Ouverture : 2 786 → 2 677 ms (duel.py, 11 passages alternés, médiane ; les deux séries précédentes donnaient −131 et −164 ms). L'ouverture affichée par `controle.py vitesse` varie de ±0,2 s : ne rien en conclure, utiliser `duel.py`.

## Corrections en attente de l'accord de Francois
- 22/12 · Durées des séances écrites pareil partout (« 57 min », « 1h08 ») au lieu de « 57:00 » / « 1h08 ».
- 22/12 · My Coach : tuile « Notifications / Notifications » → « Notifications / À jour ».
- 22/12 · Thème clair : champs et interrupteurs éteints encore violets → bleu du thème.
- 22/12 · Progression : triangle du navigateur retiré devant « Voir tout ».
- 22/12 · Espace coach, page Profil : champs et bouton « Publier mon annonce » noirs → bleu nuit.
- 22/12 · Zones tactiles agrandies sans changer le dessin (logo, « Voir tout », nom du programme, croix de suppression, minuteur, Musique).
- 22/12 16 h · Ouverture : l'appli se charge dès la fin de l'animation du nom (980 ms au lieu de 1 080), animation inchangée.
- 22/12 16 h · Dates : un formateur gardé par style au lieu d'un nouveau à chaque date (textes identiques, comparés sur 2 341 dates).
- 22/12 16 h · Exercices : les 24 premières lignes tout de suite, la suite par paquets de 9 par image ; liste finale identique.
- 22/12 16 h · Historique : séances hors de l'écran dessinées à l'approche.
- 22/12 16 h · Séance et espace coach en taille Compact : la photo de fond va jusqu'en bas (elle s'arrêtait à 726 px sur 844) ; première lettre du nom de séance non rognée.
- 22/12 16 h · Thème clair : derniers violets (Ajouter, +, Changer, anneau de repos, barre d'avancement, photo manquante) → bleu ; pastilles choisies en bleu comme les autres au lieu de noir.
- 22/12 16 h · Cohérence : « + Programme » avec la même icône que « + Athlète », flèche de retour du planning, « Mardi 22 décembre », icône et texte de « Notification de fin de repos » alignés.
- 22/12 18 h · Accords : « 1 série », « 0 demande », « 1 retour », « 1 record personnel ».
- 22/12 18 h · Zones tactiles : mois et « Aujourd'hui » de l'historique, Supprimer, Refaire, Modifier, périodes, Corriger la durée, Réinitialiser, Sauvegarder, pastilles et onglets.
- 22/12 18 h · Libellés des barres du bas agrandis (écran de 320 px et espace coach), onglets d'Objectifs sur toute la largeur en 320 px.
- 22/12 18 h · Écrans vides Trouver un coach et Mes demandes : message dans un cadre, « Actualiser » en bouton ; textes des Programmes de charge plus lisibles.

## Décisions de Francois
- 22/12 : fiches d'exercice (onglet Technique compris) : ne pas y toucher, ses petits conseils lui conviennent.
- 22/12 : ouverture : carte blanche, à reprendre au fil des passages.

## À traiter, par priorité
1. Ouverture : ≈ 2,7 s, dont ≈ 2 s d'animation et de fondu voulus. Séparer le code principal ne gagne que ≈ 0,1 s (mesuré, profil persistant) : ne pas le faire tant que `main` bouge. Chercher plutôt du côté des ≈ 290 ms entre « appli prête » et le début du fondu, et des ≈ 230 ms de lecture des styles.
2. Menu : ≈ 95 ms à l'ouverture, autant à la fermeture (calcul des styles de tout l'écran caché dessous).
3. Flous (10 à 16 par écran) : les retirer tous ne change rien dans ce navigateur sans carte graphique. À mesurer sur un vrai téléphone avant d'y toucher.
4. Historique : défilement très rapide un peu plus chargé depuis le dessin à l'approche (p95 18,5 → 21,5 ms, aucune image perdue sur 6 passages). À surveiller.
5. Séance : boutons − / + (28×37) et numéro de série (26×35) en 320 px, collés à leurs voisins : pas de place sans changer le dessin.

## Essayé, sans gain mesuré (annulé)
- Attendre la fin de lecture de la page avant le premier affichage ; poser le grain sur deux éléments au lieu de toute la page ; une image d'attente de moins avant le fondu.
- Menu : figer l'écran caché après l'animation au lieu de tout de suite (≈ 10 ms seulement).
- Ouverture : code principal dans des fichiers séparés (≈ −0,1 s, trop risqué pour ce gain) ; tous les flous retirés (rien) ; bas de l'accueil dessiné à l'approche (rien).

## Fausses alertes, ne pas recorriger
- Second affichage complet de l'accueil 0,9 s après l'ouverture : seulement quand la fiche du coach a changé (toujours le cas dans le banc, première ouverture).
- « Omoplates serrées… » dans la courbe d'un exercice : note du carnet fictif.
- Pastilles violettes du logo Alpha Progression et couleurs des programmes : voulues.
- Écrans coach « changés » à moins de 15/255 : grain aléatoire (figé dans le banc depuis le 22/12 16 h).
- Saccades de Corps en sombre : bruit de mesure (6 passages alternés : 1 image perdue sur V92, 2 sur la branche).

- « 0 Modèles » collé au bord (accueil coach) : bouton sans cadre, rien à voir à l'œil.
- Fiche exercice, bande à coins carrés : ne pas toucher (décision de Francois).

## Zones contrôlées en plus
- 22/12 16 h : fiche exercice, filtres, menu « … » d'exercice, toute la séance, objectif, repos plein écran, fin de séance, séance dépliée et modifiée, ajout de mesure, programmes, analyse, courbe. Reste : clavier ouvert, glissés rapides dans le menu, retour arrière du téléphone, bilan annuel, messagerie coach, playlists, taille « Normal ».

## Passages
- 22/12 : mise en place, 91 écrans, 25 → 16 types de défauts. Séance complète vérifiée dans les deux thèmes.
- 22/12 16 h : V92, 131 écrans, 58 défauts sur `main` → 20 sur la branche. Séance terminée et enregistrée vérifiée dans les deux thèmes, aucune erreur. 7 corrections, dont 4 de vitesse.
- 22/12 18 h (demande de Francois) : reste de la liste traité, 4 corrections de plus. Défauts repérés : 20 → 4 types environ. Séance complète revérifiée dans les deux thèmes.
