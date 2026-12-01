# HTML5 : créer sa première page web — refonte pédagogique progressive

## Périmètre

Cette mise à jour conserve les 10 chapitres existants et leur ordre. Elle enrichit chaque chapitre avec une séquence « Approfondissement progressif » comprenant :

- une explication contextualisée ;
- des étapes de mise en pratique ;
- un exemple de code à adapter ;
- un défi supplémentaire ;
- un point de vigilance technique ou d’accessibilité.

Le niveau reste débutant avec une progression vers les premières pratiques intermédiaires. Aucun nouveau chapitre n’est ajouté.

## Compatibilité SpriteWorks Academy / Supabase

- Identifiant du cours conservé : `html5-pour-debutants`.
- Les 10 noms de fichiers de chapitres et leurs URL sont conservés.
- Les identifiants de modules `window.SW_MODULE` et les titres de modules sont conservés.
- Les exercices, sélecteurs `data-checks`, quiz, seuils et scripts existants sont conservés.
- `progress.js`, `gate.js`, `course-progress-v23.js` et les scripts d’authentification ne sont pas modifiés.
- Aucun SQL, schéma, policy RLS ou appel Supabase supplémentaire n’est requis.
- Les brouillons de l’atelier HTML/CSS continuent d’utiliser le stockage local du navigateur comme avant.

## Fichiers modifiés

- `cours/html5-pour-debutants/chapitres/01-premier-fichier-html5.html` à `10-premiers-pas-canvas.html` : enrichissement pédagogique.
- `cours/html5-pour-debutants/cours.json` : description, durée et syllabus actualisés ; slug et niveau machine conservés.
- `cours/html5-pour-debutants/index.html` : description et durée du sommaire actualisées.

## Vérifications effectuées

- Contrôle de présence des 10 fichiers de chapitres.
- Contrôle de conservation des liens vers les 10 chapitres et des identifiants `SW_MODULE`.
- Contrôle des blocs d’exercice `.hp`, des quiz `.qz` et des liens de navigation.
- Contrôle de syntaxe JSON de `cours.json`.

Les tests de navigation dans un vrai navigateur et les tests de bout en bout contre le projet Supabase déployé restent à effectuer après remplacement des fichiers.
