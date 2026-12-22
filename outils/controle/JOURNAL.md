# Journal de l'agent de contrôle REPUSH

Branche `agent-controle`. Rien ici n'est en ligne tant que Francois n'a pas donné son accord pour fusionner dans `main`.

## État
- Dernière version de `main` contrôlée : 0ee476f (V89)
- Mesures de référence (processeur ralenti 4×) : ouverture 3,0 à 3,3 s · écran le plus lent : historique, 162 à 195 ms · aucune saccade au défilement sur ordinateur

## Corrections en attente de l'accord de Francois
- 22/12 · Durées des séances écrites pareil partout (« 57 min », « 1h08 ») au lieu de « 57:00 » / « 1h08 ».
- 22/12 · My Coach : tuile « Notifications / Notifications » → « Notifications / À jour ».
- 22/12 · Thème clair : champs et interrupteurs éteints encore violets → bleu du thème.
- 22/12 · Progression : triangle du navigateur retiré devant « Voir tout ».
- 22/12 · Espace coach, page Profil : champs et bouton « Publier mon annonce » noirs → bleu nuit.
- 22/12 · Zones tactiles agrandies sans changer le dessin (logo, « Voir tout », nom du programme, croix de suppression, minuteur, Musique).

## À traiter, par priorité
1. Ouverture trop lente (3 s sur processeur ralenti 4×) : profiler le démarrage de app.html, trouver ce qui bloque (analyse du JS, premier rendu, durée minimale de l'animation boot78) sans raccourcir l'animation voulue par Francois.
2. Historique : écran le plus lent, 1 008 nœuds. Afficher les séances anciennes au fil du défilement.
3. 10 à 16 flous (backdrop-filter) visibles à la fois sur Accueil, Paramètres et Import : coût réel sur un téléphone milieu de gamme. Réduire sans perdre l'effet verre.
4. Applis connectées : logos empilés, « Zepp · » seul sur sa ligne. (Francois en parle aussi dans l'autre conversation : vérifier d'abord que ce n'est pas déjà fait dans main.)
5. Séance en cours : la photo de fond s'arrête avant le bas de l'écran (vers 725 px sur 844), bande unie dessous.
6. Minuteur de repos en thème clair : anneau et « Passer » encore violets ; flèche violette sur « Montres et applis santé ».
7. Espace coach : bande noire sous la barre du bas ; « + Programme » en texte et « + Athlète » avec icône ; retour « ‹ Accueil coach » différent de la flèche des autres pages.
8. Interrupteur « Notification de fin de repos » sans icône, contrairement aux autres lignes.
9. Largeur 320 px : libellés de la barre du bas à 9,5 px, onglets d'Objectifs collés au bord.
10. Zones tactiles restantes : mois de l'historique, Sauvegarder, Compact/Normal, Tout effacer.

## Fausses alertes, ne pas recorriger
- (vide)

## Passages
- 22/12 : mise en place, 91 écrans, 25 → 16 types de défauts. Séance complète vérifiée dans les deux thèmes.
