# HTML5 : créer sa première page web — V2.5.3 corrective

## Atelier HTML/CSS interactif

Les 33 ateliers (un exercice principal et deux bonus dans chacun des 11 chapitres) utilisent le même éditeur enrichi :

- éditeur HTML et éditeur CSS séparés par onglets ;
- aperçu en direct dans une iframe sandboxée (les scripts de l'apprenant ne sont pas exécutés) ;
- bascule de largeur d'aperçu ordinateur/mobile ;
- tests pédagogiques définis dans `data-checks` ;
- contrôles du code source brut définis dans `data-source-checks`, avant la normalisation du HTML par le navigateur ;
- contrôle de la présence d’un seul élément `<main>` correctement fermé dans les exercices et les solutions ;
- diagnostics courants : langue du document, titre, viewport, identifiants dupliqués, texte alternatif des images, liens sans nom et labels de formulaire ;
- diagnostic CSS indicatif via CSSStyleSheet lorsque l’API est disponible ; les navigateurs qui ne la prennent pas en charge ne bloquent pas l’exercice, et certaines déclarations invalides peuvent être ignorées sans lever d’exception ;
- sauvegarde locale des brouillons par chapitre et exercice ;
- raccourci Ctrl+Entrée / Cmd+Entrée pour exécuter.

## Fichiers concernés

- `html-playground.js` : logique de l'atelier ;
- `playground.css` : présentation de l'éditeur et de l'aperçu ;
- les onze fichiers HTML dans `chapitres/` : consignes, ateliers, contrôles et solutions.

## Stockage et sécurité

Les brouillons sont conservés dans le stockage local du navigateur. Les exercices ne nécessitent aucune modification SQL Supabase. Les exercices HTML/CSS utilisent `iframe sandbox` sans autorisation de script. Les démonstrations Canvas pédagogiques qui doivent animer un dessin disposent d’un cadre distinct avec `allow-scripts` ; ce script reste isolé du site parent et n’accède pas à ses données ni à son origine. La progression du cours continue d'utiliser les mécanismes déjà présents dans le projet.


## Correctifs V2.5.3

- Les ateliers des chapitres 7 et 8 démarrent avec des structures à compléter ; les contrôles ne sont plus tous satisfaits avant intervention.
- Les exemples sémantiques du chapitre 7 utilisent un seul élément `main` ; le lien d’évitement et la navigation restent hors de `main`.
- Les exemples CSS du chapitre 8 placent désormais `style` dans `head`.
- La solution du premier atelier Canvas du chapitre 10 contient une animation avec `requestAnimationFrame`.
- Le mini-jeu du chapitre 11 propose des commandes tactiles en plus du clavier.
- Les durées du sommaire correspondent aux 290 minutes des 11 chapitres, auxquelles s’ajoutent 20 minutes de tests d’entrée : 5 h 10 au total.
- Les nombres de contrôles sont explicités pour les ateliers des chapitres 6 et 11.
