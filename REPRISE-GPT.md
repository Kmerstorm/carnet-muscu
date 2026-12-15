# REPUSH V38 — Application web mobile

Extraire tout le ZIP. Pour GitHub Pages, déposer son contenu dans le répertoire publié, avec index.html, visuels37.js, sw.js, les icônes, le manifeste, confidentialite.html et le dossier media37 au même niveau. Conserver les noms et la casse. Ne pas supprimer les autres fichiers du dépôt. Pour essayer localement, ouvrir index.html après extraction ou exécuter `python -m http.server 8000` dans le dossier et visiter http://localhost:8000. Le mode PWA nécessite HTTPS ou localhost.

## Médias

154 exercices intégrés, dont les 92 de la réserve. Pour chaque thème, 308 vues de départ et d’arrivée, 62 couvertures et 62 clips MP4. Dans la bibliothèque ou en touchant l’image en séance, choisir Départ, Arrivée ou Vidéo si disponible. Lecture en boucle, pause, déplacement manuel et ralenti avec le bouton 1×. Les images personnelles restent prioritaires.

Les images générées et zones rouges sont illustratives. Les animations 3D peuvent utiliser un autre modèle ou matériel. Une validation des gestes par un professionnel reste à faire avant diffusion publique.

## Maintenance

La logique, les styles et les données de base sont dans index.html. Chercher bank37, alias37, resource37, rp-thumb, stage37 et mount37. Les fichiers media37/*.js contiennent les originaux en base64, regroupés par thème (l clair et d sombre), usage (a pour les deux poses, t pour la couverture, v pour la vidéo) et numéro de lot. Chaque script assigne window.rp37_NOM à un objet indexé par exercice, puis par clé a, b, t ou v. visuels37.js conserve les anciens visuels de secours.

Le service worker conserve les lots consultés à la demande une fois actif, sous réserve de l’espace disponible. Consulter les mouvements souhaités en ligne avant une séance hors connexion. Lors d’une nouvelle livraison, mettre à jour VERSION et vérifier que le marqueur data-repush du HTML correspond au contrôle d’installation dans sw.js. Préserver les identifiants historiques, les profils et les clés de stockage local. Le ZIP ne transfère pas les séances enregistrées sur le téléphone. Exporter une sauvegarde avant de changer d’adresse.

## Nouveautés V38

Ouvrir l’icône paysage en haut de l’application ou d’une séance pour choisir une image. Une photo par profil, thème et contexte (application ou séance), stockée dans IndexedDB repush-wallpapers, sur cet appareil uniquement, hors export des entraînements. L’image est redimensionnée en JPEG à 1920 pixels maximum sur le grand côté, puis centrée en couverture. Une photo verticale convient le mieux. Sélectionner un fond standard conserve la photo personnelle. Supprimer l’efface dans le contexte courant.
Corps utilise le composant PH commun. La sélection des langues est répartie en deux colonnes de même largeur. Les noms media37 et visuels37.js sont conservés dans cette version.
