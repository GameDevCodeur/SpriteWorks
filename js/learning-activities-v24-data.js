/* Contenus V2.4 — questions et exercices initiaux. */
window.SpriteWorksActivitiesV24 = {

  'html5-pour-debutants': {
    title: 'HTML5 : première page web',
    quiz: [
      {q:'Quel élément contient le contenu visible d’une page HTML ?',o:['<head>','<body>','<meta>','<title>'],a:1,why:'<body> contient les éléments affichés dans la fenêtre du navigateur.'},
      {q:'À quoi sert <!DOCTYPE html> ?',o:['À charger une feuille CSS','À déclarer le document HTML5','À définir la langue','À afficher le titre'],a:1,why:'La déclaration DOCTYPE indique au navigateur d’interpréter le document en mode standards HTML.'},
      {q:'Quel attribut indique la langue principale du document ?',o:['charset','name','lang','src'],a:2,why:'L’attribut lang sur <html> indique la langue du contenu.'},
      {q:'Quel élément définit le titre affiché dans l’onglet ?',o:['<h1>','<header>','<title>','<caption>'],a:2,why:'<title> se place dans <head> et définit le titre de l’onglet.'}
    ],
    exercise:{id:'html-page',title:'Construire une page HTML minimale',kind:'html',prompt:'Écris une page qui contient un élément <main>, un titre principal « Mon premier jeu » et un paragraphe contenant « Je crée avec SpriteWorks ». Le titre et le paragraphe doivent être placés à l’intérieur de <main>.',starter:'<!DOCTYPE html>\\n<html lang="fr">\\n<head><meta charset="UTF-8"><title>Mon jeu</title></head>\\n<body>\\n  <main>\\n    <!-- Ajoute ton h1 et ton paragraphe ici -->\\n  </main>\\n</body>\\n</html>',checks:['main','main > h1','main > p'],checkText:['','Mon premier jeu','Je crée avec SpriteWorks'],hints:['Place un élément <main> dans <body> : il contiendra le contenu principal de la page.','À l’intérieur de <main>, ajoute un <h1> avec « Mon premier jeu » puis un <p> avec « Je crée avec SpriteWorks ».']}
  },
  
  'css-en-profondeur': {
    title:'CSS en profondeur',
    quiz:[
      {q:'Quelle règle CSS est la plus spécifique ?',o:['.carte','article','#principal','*'],a:2,why:'Un sélecteur ID est plus spécifique qu’une classe, un élément ou le sélecteur universel.'},
      {q:'Avec box-sizing: border-box, que comprend width ?',o:['Le contenu uniquement','Le contenu et le padding','Le contenu, le padding et la bordure','La marge extérieure'],a:2,why:'border-box inclut le contenu, le padding et la bordure dans la largeur déclarée.'},
      {q:'Quelle propriété active un conteneur Flexbox ?',o:['display: flex','position: flex','flex: display','layout: row'],a:0,why:'display:flex transforme l’élément en conteneur flex.'},
      {q:'Quelle unité est relative à la taille de police de l’élément racine ?',o:['em','rem','vw','%'],a:1,why:'rem est calculé à partir de la taille de police de l’élément racine.'}
    ],
    exercise:{
      id:'css-card',
      title:'Styliser une carte',
      kind:'css',
      prompt:'Écris une règle .carte qui donne un padding de 16px, une bordure de 1px solid et un border-radius de 8px.',
      starter:'.carte {\\n  /* Tes propriétés ici */\\n}',
      required:[
        '\\\\.carte\\\\s*\\\\{',
        'padding\\\\s*:\\\\s*16px;',
        'border\\\\s*:\\\\s*1px\\\\s+solid;',
        'border-radius\\\\s*:\\\\s*8px;',
        '}'
      ],
      hints:[
        'Le sélecteur doit être .carte.',
        'Ajoute les trois déclarations CSS demandées.'
      ]
    }
  },
  
  'javascript-en-profondeur': {
    title:'JavaScript en profondeur',
    quiz:[
      {q:'Quelle déclaration crée une variable dont la portée est le bloc ?',o:['var','let','window','static'],a:1,why:'let déclare une variable à portée de bloc.'},
      {q:'Que renvoie Array.prototype.map() ?',o:['Le tableau original modifié','Un nouveau tableau transformé','Un booléen','Toujours undefined'],a:1,why:'map construit un nouveau tableau à partir des valeurs retournées par la fonction de rappel.'},
      {q:'Quel opérateur teste l’égalité stricte ?',o:['=','=','==','==='],a:3,why:'=== compare la valeur et le type sans conversion implicite.'},
      {q:'Quel mot-clé permet d’attendre une Promise dans une fonction asynchrone ?',o:['defer','await','yield','then'],a:1,why:'await suspend l’exécution de la fonction async jusqu’au règlement de la Promise.'}
    ],
    exercise:{
      id:'js-function',
      title:'Écrire une fonction de calcul',
      kind:'js',
      prompt:'Écris une fonction additionner(a, b) qui retourne la somme de ses deux paramètres.',
      starter:'function additionner(a, b) {\\n  // Retourne la somme\\n}',
      required: [
        'function\\\\s+additionner\\\\s*\\\\(\\\\s*a\\\\s*,\\\\s*b\\\\s*\\\\)',
        'return\\\\s+a\\\\s*\\\\+\\\\s*b\\\\s*;?'
      ],
      hints:[
        'Déclare une fonction nommée additionner avec deux paramètres.',
        'Utilise return pour renvoyer a + b.'
      ]
    }
  },

  'pong-en-profondeur': {
    title:'Pong en profondeur',
    quiz:[
      {q:'Pourquoi utiliser requestAnimationFrame dans une boucle de jeu ?',o:['Pour charger les images','Pour synchroniser le rendu avec l’affichage','Pour créer des collisions','Pour sauvegarder le score'],a:1,why:'requestAnimationFrame planifie le rendu au rythme du navigateur.'},
      {q:'Que représente un vecteur vitesse ?',o:['Une position seule','Une direction et une norme','Une couleur','Un temps de pause'],a:1,why:'La vitesse est vectorielle : elle possède une direction, un sens et une norme.'},
      {q:'Quel test détecte un chevauchement entre deux rectangles AABB ?',o:['Comparer leurs couleurs','Vérifier le non-chevauchement sur les axes X et Y','Comparer leurs vitesses','Additionner leurs surfaces'],a:1,why:'Une collision AABB se déduit des intervalles de chaque rectangle sur les axes X et Y.'},
      {q:'Pourquoi limiter le déplacement de la balle après une collision ?',o:['Pour éviter qu’elle traverse un obstacle','Pour augmenter le volume','Pour modifier le HTML','Pour accélérer le navigateur'],a:0,why:'La résolution de collision corrige la position afin d’éviter le tunneling ou l’enfoncement.'}
    ],
    exercise:{
      id:'pong-update',
      title:'Écrire la mise à jour horizontale',
      kind:'js',
      prompt:'Écris une fonction deplacerBalle(balle, dt) qui ajoute balle.vx * dt à balle.x.',
      starter:'function deplacerBalle(balle, dt) {\\n  // Mets à jour balle.x\\n}',
      required: [
        'function\\\\s+deplacerBalle\\\\s*\\\\(\\\\s*balle\\\\s*,\\\\s*dt\\\\s*\\\\)',
        'balle\\\\.x\\\\s*\\\\+=\\\\s*balle\\\\.vx\\\\s*\\\\*\\\\s*dt\\\\s*;'
      ],
      hints:[
        'La fonction reçoit balle et dt.',
        'La position x évolue avec la vitesse vx multipliée par dt.'
      ]
    }
  },

  'tetris-en-profondeur': {
    title:'Tetris en profondeur',
    quiz:
    [
      {q:'Pourquoi représenter le plateau par une matrice ?',o:['Pour stocker les cellules occupées','Pour jouer les sons','Pour afficher le menu','Pour calculer la taille de police'],a:0,why:'La matrice représente les lignes et colonnes du plateau et permet de tester les cases occupées.'},
      {q:'Que doit faire une détection de collision lors d’un déplacement ?',o:['Vérifier les cases de destination','Changer la couleur du fond','Réinitialiser le score','Créer une nouvelle pièce systématiquement'],a:0,why:'Le déplacement est valide si les cellules de la pièce ne sortent pas du plateau et ne rencontrent pas de cellule occupée.'},
      {q:'À quoi sert le système 7-bag ?',o:['À mélanger sept couleurs','À distribuer les sept types de pièces dans un ordre mélangé','À accélérer le rendu','À sauvegarder les scores'],a:1,why:'Le 7-bag mélange un exemplaire de chacun des sept tétriminos avant de les distribuer.'},
      {q:'Quel est l’intérêt de séparer logique et rendu ?',o:['Rendre le code plus difficile à tester','Isoler les règles du jeu de leur affichage','Supprimer la boucle de jeu','Éviter les fonctions'],a:1,why:'Cette séparation facilite les tests, la maintenance et le changement de représentation visuelle.'}
    ],    
    exercise: {
      id: 'tetris-bounds',
      title: 'Vérifier une limite du plateau',
      kind: 'js',
      prompt: 'Écris une fonction estDansLimites(x, largeur) qui retourne true si x est supérieur ou égal à 0 et strictement inférieur à largeur.',
      starter: 'function estDansLimites(x, largeur) {\\n  // Retourne un booléen\\n}',
      required: 
      [
        'function\\\\s+estDansLimites\\\\s*\\\\(\\\\s*x\\\\s*,\\\\s*largeur\\\\s*\\\\)\\\\s*{',
        'return\\\\s+x\\\\s*>=\\\\s*0\\\\s*&&\\\\s*x\\\\s*<\\\\s*largeur;',
        '}'
      ],
      hints: 
      [
        'La fonction prend x et largeur.',
        'La condition combine deux comparaisons avec &&.'
      ]
    }
  }
};
