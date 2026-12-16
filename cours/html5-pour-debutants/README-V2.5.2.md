# HTML5 : créer sa première page web — V2.5.2

## Atelier HTML/CSS interactif

Les 33 ateliers (un exercice principal et deux bonus dans chacun des 11 chapitres) utilisent le même éditeur enrichi :

- éditeur HTML et éditeur CSS séparés par onglets ;
- aperçu en direct dans une iframe sandboxée (les scripts de l'apprenant ne sont exécutés que dans les ateliers des chapitres 10 et 11, avec `sandbox="allow-scripts"`) ;
- bascule de largeur d'aperçu ordinateur/mobile ;
- tests pédagogiques définis dans `data-checks` ;
- contrôles du code source brut définis dans `data-source-checks`, avant la normalisation du HTML par le navigateur ;
- contrôle de la présence d’un seul élément `<main>` correctement fermé dans les exercices et les solutions ;
- diagnostics courants : langue du document, titre, viewport, identifiants dupliqués, texte alternatif des images, liens sans nom et labels de formulaire ;
- validation de la syntaxe CSS lorsque l'API CSSStyleSheet du navigateur est disponible ;
- sauvegarde locale des brouillons par chapitre et exercice ;
- raccourci Ctrl+Entrée / Cmd+Entrée pour exécuter.

## Fichiers concernés

- `html-playground.js` : logique de l'atelier ;
- `playground.css` : présentation de l'éditeur et de l'aperçu ;
- les onze fichiers HTML dans `chapitres/` : consignes, ateliers, contrôles et solutions.

## Stockage et sécurité

Les brouillons sont conservés dans le stockage local du navigateur. Les exercices ne nécessitent aucune modification SQL Supabase. L'aperçu utilise `iframe sandbox` sans autorisation de script, sauf aux chapitres 10 et 11 (canvas) où `allow-scripts` est accordé, sans `allow-same-origin`. La progression du cours continue d'utiliser les mécanismes déjà présents dans le projet.
