# HTML5 : créer sa première page web — refonte pédagogique progressive

## Périmètre

Cette mise à jour conserve les 11 chapitres existants et leur ordre. Elle enrichit chaque chapitre avec une séquence « Approfondissement progressif » comprenant :

- une explication contextualisée ;
- des étapes de mise en pratique ;
- un exemple de code à adapter ;
- un défi supplémentaire ;
- un point de vigilance technique ou d’accessibilité.

Le niveau reste débutant avec une progression vers les premières pratiques intermédiaires. Aucun nouveau chapitre n’est ajouté.

## Compatibilité SpriteWorks Academy / Supabase

- Identifiant du cours conservé : `html5-pour-debutants`.
- Les 11 noms de fichiers de chapitres et leurs URL sont conservés.
- Les identifiants de modules `window.SW_MODULE` et les titres de modules sont conservés.
- Les exercices et quiz conservent leurs identifiants et seuils ; les ateliers du chapitre 2 reçoivent un contrôle structurel supplémentaire.
- `progress.js`, `gate.js`, `course-progress-v23.js` et les scripts d’authentification ne sont pas modifiés. `html-playground.js` est mis à jour pour versionner les brouillons ; `certification-cta.js` évite le doublon de titre dans le module final.
- Aucun SQL, schéma, policy RLS ou appel Supabase supplémentaire n’est requis.
- Les brouillons de l’atelier HTML/CSS continuent d’utiliser le stockage local du navigateur ; la clé de stockage est versionnée en V2.5.3 pour ne pas restaurer des brouillons créés avec l’ancienne version des exercices.

## Fichiers modifiés

- `cours/html5-pour-debutants/chapitres/01-premier-fichier-html5.html` : correction des squelettes d’exercice et des consignes.
- `cours/html5-pour-debutants/chapitres/02-titres-et-textes.html` : contrôle explicite du conteneur `main` dans les trois ateliers.
- `cours/html5-pour-debutants/chapitres/03-listes-et-liens.html` à `07-balises-semantiques.html`, ainsi que `10-premiers-pas-canvas.html` : indication explicite que les extraits de solutions fil rouge sont à insérer dans `main` ; le squelette du chapitre 7 inclut le conteneur et ses deux consignes affichent correctement le nom de la balise.
- `cours/html5-pour-debutants/cours.json` : description, durée et syllabus actualisés ; slug et niveau machine conservés.
- `cours/html5-pour-debutants/index.html` : durée harmonisée et ajout du module d’évaluation finale.
- `cours/html5-pour-debutants/html-playground.js` et `js/certification-cta.js` : correctifs de l’atelier et du module d’examen.
- `cours/html5-pour-debutants/exemple/mon-site/index.html` : cohérence du nom de la personne présentée.
- `index.html` : durée harmonisée sur la carte de la formation.

## Vérifications effectuées

- Contrôle de présence des 11 fichiers de chapitres.
- Contrôle de conservation des liens vers les 11 chapitres et des identifiants `SW_MODULE`.
- Contrôle des 33 ateliers (3 par chapitre) : chaque éditeur démarre avec un élément `main` ; les solutions HTML d’exercices et de mini-projets sont dans `main` ou clairement identifiées comme fragments à insérer dans `main`.
- Contrôle des blocs d’exercice `.hp`, des quiz `.qz` et des liens de navigation.
- Contrôle de syntaxe JSON de `cours.json`.

Les tests de navigation dans un vrai navigateur et les tests de bout en bout contre le projet Supabase déployé restent à effectuer après remplacement des fichiers.


## Correctifs V2.5.3

- Les trois ateliers du chapitre 1 démarrent désormais avec un élément `main` ; le défi « trouver l’erreur » conserve ses autres erreurs pédagogiques sans proposer une structure de départ contraire à la règle du cours.
- Le bonus de rédaction du chapitre 1 fournit une structure HTML complète à compléter, avec `main` déjà présent.
- Le chapitre 2 conserve ses trois ateliers et ses solutions avec `main` ; chaque atelier vérifie explicitement qu’un unique `main` est directement placé dans `body`.
- La durée est harmonisée à 5 h 10, tests d’entrée compris (4 h 50 de chapitres et 20 minutes de tests).
- Le module « ÉVALUATION FINALE · VALIDATION DES ACQUIS » est affiché dans le sommaire ; l’accès à l’examen reste conditionné à sa publication dans Academy.
- L’exemple `exemple/mon-site/index.html` utilise désormais le même prénom dans ses métadonnées, son contenu et ses textes alternatifs.
