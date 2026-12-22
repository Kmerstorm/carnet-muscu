# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : 5c0a5c0 (V92), fusionnée dans la branche.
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

## À traiter, par priorité
1. Ouverture : reste ≈ 2,7 s, dont ≈ 1 s d'animation avant le chargement et ≈ 0,5 s de fondu (voulus). Le reste : analyse des 1,3 Mo de app.html, ≈ 230 ms de calcul des styles, ≈ 56 ms de compilation. Vraie piste : sortir le script principal dans un fichier séparé (compilation gardée en mémoire par le navigateur), trop lourd à fusionner tant que `main` bouge : à proposer à Francois.
2. Menu : ≈ 95 ms à l'ouverture, autant à la fermeture (calcul des styles de tout l'écran caché dessous).
3. 10 à 16 flous (backdrop-filter) visibles à la fois sur Accueil, Paramètres et Import : coût réel sur un téléphone milieu de gamme. Réduire sans perdre l'effet verre.
4. « 1 séries » dans l'historique et « 0 demande(s) » dans l'espace coach : accords à corriger.
5. Fiche exercice : bande de chiffres à coins carrés (div.xs2-st).
6. Largeur 320 px : libellés de la barre du bas à 9,5 px, onglets d'Objectifs collés au bord ; coach : libellés à 10 px, « Programmes » touche le bord de son onglet.
7. Zones tactiles restantes : mois et « Aujourd'hui » de l'historique, Supprimer une séance, 1/3/6 mois, 7/28/90 j, « Corriger la durée », « Réinitialiser » des filtres, Sauvegarder, Compact/Normal, Tout effacer.
8. Écrans vides (Trouver un coach, Mes demandes, Programmes de charge) : texte gris peu lisible sur la photo, « Actualiser » sans allure de bouton.
9. Historique : défilement très rapide un peu plus chargé depuis le dessin à l'approche (p95 18,5 → 21,5 ms, aucune image perdue sur 6 passages). À surveiller.

## Essayé, sans gain mesuré (annulé)
- Attendre la fin de lecture de la page avant le premier affichage ; poser le grain sur deux éléments au lieu de toute la page ; une image d'attente de moins avant le fondu.
- Menu : figer l'écran caché après l'animation au lieu de tout de suite (≈ 10 ms seulement).

## Fausses alertes, ne pas recorriger
- Second affichage complet de l'accueil 0,9 s après l'ouverture : seulement quand la fiche du coach a changé (toujours le cas dans le banc, première ouverture).
- « Omoplates serrées… » dans la courbe d'un exercice : note du carnet fictif.
- Pastilles violettes du logo Alpha Progression et couleurs des programmes : voulues.
- Écrans coach « changés » à moins de 15/255 : grain aléatoire (figé dans le banc depuis le 22/12 16 h).
- Saccades de Corps en sombre : bruit de mesure (6 passages alternés : 1 image perdue sur V92, 2 sur la branche).

## Zones contrôlées en plus
- 22/12 16 h : fiche exercice, filtres, menu « … » d'exercice, toute la séance, objectif, repos plein écran, fin de séance, séance dépliée et modifiée, ajout de mesure, programmes, analyse, courbe. Reste : clavier ouvert, glissés rapides dans le menu, retour arrière du téléphone, bilan annuel, messagerie coach, playlists, taille « Normal ».

## Passages
- 22/12 : mise en place, 91 écrans, 25 → 16 types de défauts. Séance complète vérifiée dans les deux thèmes.
- 22/12 16 h : V92, 131 écrans, 58 défauts sur `main` → 20 sur la branche. Séance terminée et enregistrée vérifiée dans les deux thèmes, aucune erreur. 7 corrections, dont 4 de vitesse.
