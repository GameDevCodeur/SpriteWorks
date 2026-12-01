# HTML5 : créer sa première page web — V2.5.2

## Atelier HTML/CSS interactif

Les huit exercices des chapitres utilisent désormais le même atelier enrichi :

- éditeur HTML et éditeur CSS séparés par onglets ;
- aperçu en direct dans une iframe sandboxée (les scripts de l'apprenant ne sont pas exécutés) ;
- bascule de largeur d'aperçu ordinateur/mobile ;
- tests pédagogiques définis dans `data-checks` ;
- diagnostics courants : langue du document, titre, viewport, identifiants dupliqués, texte alternatif des images, liens sans nom et labels de formulaire ;
- validation de la syntaxe CSS lorsque l'API CSSStyleSheet du navigateur est disponible ;
- sauvegarde locale des brouillons par chapitre et exercice ;
- raccourci Ctrl+Entrée / Cmd+Entrée pour exécuter.

## Fichiers concernés

- `html-playground.js` : logique de l'atelier ;
- `playground.css` : présentation de l'éditeur et de l'aperçu ;
- les huit fichiers HTML dans `chapitres/` : libellés actualisés.

## Stockage et sécurité

Les brouillons sont conservés dans le stockage local du navigateur. Les exercices ne nécessitent aucune modification SQL Supabase. L'aperçu utilise `iframe sandbox` sans autorisation de script : le code JavaScript saisi par l'apprenant n'est pas exécuté. La progression du cours continue d'utiliser les mécanismes déjà présents dans le projet.
