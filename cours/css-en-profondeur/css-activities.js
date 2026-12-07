/* Activités CSS : un exercice vérifié par CSSOM, un quiz de 5 questions et le projet fil rouge. */
(function(){
'use strict';
var root=document.getElementById('css-activities');if(!root)return;
var data={
'01-cascade-et-specificite':{selector:'h1',property:'color',value:'#176b55',task:'Dans la fiche Pong, donnez au titre principal h1 la couleur d’accent du projet.',solution:'h1 { color: #176b55; }',qs:[['Quelle règle gagne à spécificité égale ?','La dernière déclarée','La première','La plus courte','La plus ancienne',0,'À égalité, l’ordre dans la cascade départage les règles.'],['Quel sélecteur est le plus spécifique ?','#menu','.menu','nav','nav a',0,'Un identifiant est plus spécifique qu’une classe.'],['Quelle propriété est héritée par défaut ?','color','margin','border','padding',0,'La couleur du texte est généralement héritée.'],['À quoi sert !important ?','Renforcer la priorité','Créer une variable','Hériter une valeur','Annuler une règle',0,'!important modifie la priorité dans la cascade.'],['Que cible .carte ?','La classe carte','L’identifiant carte','La balise carte','Tous les éléments',0,'Le point désigne une classe.']]},
'02-selecteurs-avances':{selector:'nav a:hover',property:'color',value:'#176b55',task:'Dans la navigation de la fiche Pong, colorez les liens lorsqu’ils sont survolés.',solution:'nav a:hover { color: #176b55; }',qs:[['Quel sélecteur cible les liens dans nav ?','nav a','nav + a','nav > p','a nav',0,'L’espace cible les descendants.'],['Quelle syntaxe cible un attribut présent ?','[href]','#href','.href','(href)',0,'Les crochets ciblent les attributs.'],['Que signifie > entre deux sélecteurs ?','Enfant direct','Frère suivant','Descendant quelconque','Pseudo-classe',0,'> cible un enfant direct.'],[':hover est…','Une pseudo-classe','Une pseudo-élément','Un attribut','Une propriété',0,':hover décrit un état interactif.'],['Quel sélecteur cible le premier enfant ?',':first-child',':first-of-page',':start',':begin',0,':first-child cible le premier enfant de son parent.']]},
'03-unites-couleurs-typographie':{selector:'p',property:'line-height',value:'1.8',task:'Améliorez le confort de lecture en réglant explicitement l’interligne des paragraphes à 1.8.',solution:'p { line-height: 1.8; }',qs:[['Quelle unité dépend de la taille de police racine ?','rem','px','vh','cm',0,'rem se réfère à la taille de police de html.'],['Quelle propriété règle l’interligne ?','line-height','letter-spacing','font-weight','text-transform',0,'line-height règle la hauteur de ligne.'],['Quelle unité suit la largeur du viewport ?','vw','rem','pt','ch',0,'1vw correspond à 1 % de la largeur du viewport.'],['Quelle propriété règle la graisse ?','font-weight','font-family','font-style','text-decoration',0,'font-weight règle l’épaisseur.'],['Quelle fonction définit une couleur RGB ?','rgb()','font()','color()','paint()',0,'rgb() combine rouge, vert et bleu.']]},
'04-modele-de-boite':{selector:'.fiche-jeu',property:'padding',value:'2rem',task:'Dans la fiche Pong, augmentez l’espace intérieur de la carte principale à 2rem pour séparer son contenu de sa bordure.',solution:'.fiche-jeu { padding: 2rem; }',qs:[['Quelles zones composent la boîte CSS ?','Contenu, padding, bordure, marge','Contenu et marge','Padding et hauteur','Bordure et grille',0,'La boîte comporte quatre zones.'],['Quel espace est intérieur ?','padding','margin','outline','gap',0,'padding sépare le contenu de la bordure.'],['Que fait border-box ?','Inclut padding et bordure dans la taille','Supprime les marges','Ajoute une bordure','Fixe la hauteur',0,'La taille déclarée comprend contenu, padding et bordure.'],['Quelle propriété arrondit les coins ?','border-radius','border-style','outline','box-shadow',0,'border-radius arrondit les angles.'],['Quelle propriété crée un espace extérieur ?','margin','padding','border','display',0,'margin est l’espace autour de la boîte.']]},
'05-positionnement':{selector:'.badge-annee',property:'position',value:'absolute',task:'Placez le badge « 1972 » de la fiche Pong en position absolue.',solution:'.badge-annee { position: absolute; }',qs:[['Quel positionnement retire l’élément du flux et le place par rapport à son ancêtre positionné ?','absolute','static','relative','fixed',0,'absolute retire l’élément du flux et le positionne par rapport à son ancêtre positionné le plus proche. fixed le retire aussi du flux, mais le place par rapport au viewport.'],['Quel positionnement conserve sa place initiale ?','relative','fixed','absolute','sticky',0,'relative conserve son emplacement dans le flux.'],['Quel positionnement suit le viewport ?','fixed','static','relative','inherit',0,'fixed se réfère au viewport.'],['À quoi sert z-index ?','Gérer l’empilement','Définir la largeur','Créer une grille','Changer la police',0,'z-index contrôle la superposition.'],['Quelle propriété décale depuis le haut ?','top','float','vertical-align','clear',0,'top définit le décalage supérieur.']]},
'06-flexbox':{selector:'nav',property:'display',value:'flex',task:'Activez Flexbox sur la navigation de la fiche Pong pour aligner ses liens.',solution:'nav { display: flex; }',qs:[['Quelle déclaration active Flexbox ?','display:flex','position:flex','layout:flex','flex:display',0,'Flexbox s’active sur le conteneur.'],['Quelle propriété répartit sur l’axe principal ?','justify-content','align-items','align-content','flex-basis',0,'justify-content gère l’axe principal.'],['Quelle propriété autorise le retour à la ligne ?','flex-wrap','flex-break','white-space','flex-line',0,'flex-wrap:wrap autorise plusieurs lignes.'],['Quel axe est perpendiculaire au principal ?','Axe transversal','Axe z','Axe du texte','Aucun',0,'Flexbox possède deux axes.'],['Quelle propriété change l’ordre visuel ?','order','z-index','position','align-self',0,'order modifie l’ordre des items.']]},
'07-grid':{selector:'.fiche-technique',property:'display',value:'grid',task:'Activez CSS Grid sur la fiche technique de Pong pour organiser ses informations.',solution:'.fiche-technique { display: grid; }',qs:[['Quelle déclaration active Grid ?','display:grid','display:flex','position:grid','grid:true',0,'display:grid crée un conteneur Grid.'],['Quelle unité partage l’espace en fractions ?','fr','vw','rem','px',0,'fr répartit l’espace disponible.'],['Quelle propriété définit les colonnes ?','grid-template-columns','grid-auto-flow','grid-row','column-count',0,'grid-template-columns décrit les pistes.'],['Quelle fonction répète des pistes ?','repeat()','loop()','each()','clone()',0,'repeat() évite les répétitions.'],['Quelle propriété règle l’espace entre pistes ?','gap','padding','margin-inline','border-style',0,'gap règle les espacements.']]},
'08-responsive-design':{selector:'.navigation-fiche',property:'flex-direction',value:'column',media:'(max-width: 40rem)',task:'Sur petit écran (40rem maximum), empilez verticalement les liens de navigation de la fiche Pong avec une media query.',solution:'@media (max-width: 40rem) { .navigation-fiche { flex-direction: column; } }',qs:[['À quoi sert une media query ?','Adapter les règles selon le support','Compresser le CSS','Créer une animation','Charger une police',0,'@media applique conditionnellement des règles.'],['Quelle meta aide à adapter la page mobile ?','viewport','charset','description','author',0,'La meta viewport règle la largeur de mise en page.'],['Quelle approche commence par les petits écrans ?','Mobile first','Desktop first','Print first','Fixed layout',0,'Mobile first enrichit progressivement les grands écrans.'],['Quelle unité est relative au conteneur ?','%','px','pt','cm',0,'% dépend de la dimension du parent.'],['Quel outil teste plusieurs largeurs ?','Mode responsive des DevTools','Console serveur','Terminal seul','Gestionnaire de tâches',0,'Les DevTools simulent des viewports.']]},
'09-variables-transitions-animations':{selector:'.fiche-technique article',property:'transition',value:'color .2s ease, transform .2s ease',task:'Ajoutez une transition discrète aux cartes de la fiche technique Pong.',solution:'.fiche-technique article { transition: color .2s ease, transform .2s ease; }',qs:[['Comment déclare-t-on une variable CSS ?','--accent: red;','$accent: red;','@accent: red;','var accent: red;',0,'Les propriétés personnalisées commencent par deux tirets.'],['Comment lit-on une variable ?','var(--accent)','$accent','get(--accent)','value(accent)',0,'var() récupère une propriété personnalisée.'],['Quelle propriété définit une transition ?','transition','transform-time','motion','animation-name uniquement',0,'transition anime les changements entre états.'],['Quelle règle définit des étapes d’animation ?','@keyframes','@frames','@animate','@motion',0,'@keyframes décrit les étapes.'],['Quelle media query respecte les préférences de mouvement ?','prefers-reduced-motion','prefers-color-scheme','hover','orientation',0,'Elle permet de réduire les animations.']]},
'10-projet-final':{selector:':focus-visible',property:'outline',value:'3px solid #e0a52b',task:'Pour terminer la fiche Pong, rendez le focus clavier clairement visible sur les éléments interactifs avec :focus-visible.',solution:':focus-visible { outline: 3px solid #e0a52b; outline-offset: 3px; }',qs:[['Quelle technique crée une grille adaptable ?','repeat(auto-fit, minmax(...))','float:left','position:absolute','table-layout:fixed',0,'auto-fit et minmax adaptent le nombre de colonnes.'],['Pourquoi utiliser des variables CSS ?','Centraliser les valeurs réutilisables','Remplacer le HTML','Éviter les sélecteurs','Créer des fichiers',0,'Les variables facilitent la cohérence.'],['Quel principe améliore l’accessibilité des animations ?','Respecter prefers-reduced-motion','Toujours accélérer','Supprimer le focus','Utiliser uniquement des GIF',0,'Cette préférence permet de réduire les animations.'],['Quel outil vérifie le responsive ?','Les DevTools','Le terminal seul','Un validateur JSON','Le gestionnaire de tâches',0,'Le mode responsive teste plusieurs dimensions.'],['Quelle pratique aide la maintenance ?','Des composants cohérents et des noms explicites','Des sélecteurs très imbriqués','!important partout','Aucune organisation',0,'Une architecture claire facilite l’évolution.']]}}
;
var d=data[root.getAttribute('data-chapter')];if(!d)return;
var ex=document.createElement('section');ex.className='exo css-lab hp';ex.setAttribute('data-selector',d.selector);ex.setAttribute('data-property',d.property);ex.setAttribute('data-value',d.value);
var htmlStarter=`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fiche du jeu Pong</title>
</head>
<body>
  <section class="fiche-jeu" aria-labelledby="titre-jeu">
    <header class="entete-fiche">
      <p class="surtitre">Jeu vidéo classique</p>
      <span class="badge-annee">1972</span>
      <h1 id="titre-jeu" class="titre-principal">Pong</h1>
      <p class="accroche">Le jeu qui a fait entrer le tennis de table dans les salles d'arcade.</p>
      <nav class="navigation-fiche" aria-label="Dans cette fiche">
        <a href="#presentation">Présentation</a>
        <a href="#regles">Règles du jeu</a>
        <a href="#fiche-technique">Fiche technique</a>
      </nav>
    </header>

    <section id="presentation" class="section-fiche">
      <h2>Présentation</h2>
      <p><strong>Pong</strong> est un jeu d'arcade de sport électronique développé par Atari. Son principe reprend le tennis de table : deux raquettes se font face, une balle traverse l'écran et chaque joueur tente de marquer en dépassant la raquette adverse.</p>
      <p>Avec ses règles simples et son mode deux joueurs, Pong est devenu l'un des titres emblématiques des débuts du jeu vidéo commercial.</p>
    </section>

    <section id="regles" class="section-fiche section-regles">
      <h2>Règles du jeu</h2>
      <ul>
        <li>Déplacez votre raquette verticalement pour intercepter la balle.</li>
        <li>Renvoyez la balle vers le côté opposé.</li>
        <li>Marquez un point lorsque l'adversaire ne parvient pas à la renvoyer.</li>
      </ul>
    </section>

    <section id="fiche-technique" class="section-fiche">
      <h2>Fiche technique</h2>
      <div class="fiche-technique">
        <article>
          <h3>Année</h3>
          <p>1972</p>
        </article>
        <article>
          <h3>Éditeur</h3>
          <p>Atari</p>
        </article>
        <article>
          <h3>Genre</h3>
          <p>Sport / arcade</p>
        </article>
        <article>
          <h3>Joueurs</h3>
          <p>1 à 2 joueurs</p>
        </article>
        <article>
          <h3>Créateur</h3>
          <p>Allan Alcorn</p>
        </article>
        <article>
          <h3>Inspiration</h3>
          <p>Tennis de table</p>
        </article>
      </div>
    </section>

    <footer class="pied-fiche">
      <p>Une fiche de jeu réalisée au fil des formations HTML5 et CSS de SpriteWorks.</p>
    </footer>
  </section>
</body>
</html>`;
var expectedRule=(d.media?'@media '+d.media+' {\n  ':'')+d.selector+' {\n  '+d.property+': '+d.value+';\n}'+(d.media?'\n}':'');
ex.innerHTML='<h2>Exercice pratique exécutable</h2><p class="exo-title">Atelier HTML/CSS — faites évoluer la fiche Pong</p><p>'+d.task+' Modifiez le HTML ou le CSS, puis exécutez votre travail pour observer le résultat.</p><div class="css-lab-expected"><strong>Résultat attendu</strong><p>La fiche Pong doit respecter la consigne. Voici la règle CSS à obtenir :</p><pre><code></code></pre></div><div class="pg-head"><span>Atelier HTML/CSS — modifiez le code puis exécutez les tests</span><span class="pg-buttons"><button class="pg-run" type="button">▶ Exécuter et tester</button><button class="pg-reset" type="button">Réinitialiser</button></span></div><div class="hp-editor-tabs"><button class="hp-tab is-active" type="button" aria-pressed="true">HTML</button><button class="hp-tab" type="button" aria-pressed="false">CSS</button></div><div class="hp-editor-panel is-active"><textarea class="pg-code html-code" aria-label="Code HTML modifiable" rows="34" spellcheck="false"></textarea></div><div class="hp-editor-panel"><textarea class="css-code pg-code" id="css-answer" rows="28" spellcheck="false" aria-label="Code CSS modifiable"></textarea></div><div class="hp-preview"><div class="hp-preview-head">Aperçu de la fiche Pong</div><div class="hp-preview-tools"><span>Format aperçu :</span><button class="hp-size is-active" type="button">Ordinateur</button><button class="hp-size" type="button">Mobile</button></div><iframe sandbox="" title="Aperçu HTML/CSS de la fiche Pong"></iframe></div><div class="pg-out" role="status" aria-live="polite">Modifiez le code puis cliquez sur « Exécuter et tester ».</div>';
ex.querySelector('.css-lab-expected code').textContent=expectedRule;
ex.querySelector('.html-code').value=htmlStarter;
var chapterId=root.getAttribute('data-chapter');
var cssCommon=`/* Styles de base de la fiche Pong. */
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 1.5rem;
  background: #eef3f1;
  color: #202a35;
  font-family: system-ui, sans-serif;
  line-height: 1.6;
}

.fiche-jeu {
  max-width: 64rem;
  margin: 0 auto;
  padding: 1.5rem;
  background: #fff;
  border: 1px solid #d8e2df;
  border-radius: 1rem;
}

.entete-fiche {
  padding: 1.5rem;
}

.badge-annee {
  display: inline-block;
  padding: .25rem .7rem;
  border-radius: 99px;
  background: #176b55;
  color: #fff;
}

.navigation-fiche {
  margin: 1rem 1.5rem;
}

.navigation-fiche a {
  color: #176b55;
}

.section-fiche {
  margin: 1.5rem 0;
  padding: 1.5rem 0;
  border-bottom: 1px solid #d8e2df;
}

.surtitre {
  margin: 0 0 .5rem;
  color: #52616b;
  font-size: .85rem;
  font-weight: 700;
  letter-spacing: .08em;
  text-transform: uppercase;
}

.pied-fiche {
  padding-top: 1rem;
  color: #52616b;
  font-size: .9rem;
}

.fiche-technique article {
  padding: 1rem;
  border: 1px solid #d8e2df;
  border-radius: .75rem;
}

@media (max-width: 40rem) {
  body {
    padding: .5rem;
  }

  .fiche-jeu {
    margin: 0;
  }
}

/* La règle à travailler dépend du chapitre. */`;
var cssByChapter={
'01-cascade-et-specificite':`

/* Chapitre 01 — Cascade et spécificité
   Modifiez la couleur du titre principal.
   Observez comment l'ordre des règles intervient dans la cascade. */
h1 {
  color: #202a35;
}`,
'02-selecteurs-avances':'',
'03-unites-couleurs-typographie':`

/* Chapitre 03 — Unités, couleurs et typographie
   Réglez l'interligne des paragraphes à 1.8. */
/* Ajoutez ici la règle qui améliore l'interligne des paragraphes. */`,
'04-modele-de-boite':`

/* Chapitre 04 — Modèle de boîte
   Dans la règle .fiche-jeu ci-dessus, faites passer padding de 1.5rem à 2rem. */`,
'05-positionnement':`

/* Chapitre 05 — Positionnement
   Placez le badge de l'année en position absolue.
   Son conteneur .entete-fiche servira de référence. */
.entete-fiche {
  position: relative;
}

.badge-annee {
  top: 1rem;
  right: 1rem;
}`,
'06-flexbox':`

/* Chapitre 06 — Flexbox
   Activez Flexbox sur la navigation pour aligner ses liens. */
.navigation-fiche {
  gap: 1rem;
}`,
'07-grid':`

/* Chapitre 07 — CSS Grid
   Activez Grid pour organiser les informations techniques. */
.fiche-technique {
  gap: 1rem;
}`,
'08-responsive-design':`

/* Chapitre 08 — Responsive design
   Sur un écran de 40rem maximum, empilez les liens
   de navigation avec flex-direction: column. */
.navigation-fiche {
  display: flex;
  flex-wrap: wrap;
  gap: .75rem;
}

@media (max-width: 40rem) {
  /* Ajoutez ici la règle responsive demandée. */
}`,
'09-variables-transitions-animations':`

/* Chapitre 09 — Variables, transitions et animations
   Déclarez des variables dans :root puis ajoutez
   une transition aux cartes de la fiche technique. */
:root {
  --couleur-accent: #176b55;
  --arrondi-carte: .75rem;
}

.fiche-technique article {
  border-radius: var(--arrondi-carte);
}

.fiche-technique article:hover {
  transform: translateY(-3px);
}`,
'10-projet-final':`

/* Chapitre 10 — Projet final et accessibilité
   Rendez le focus clavier visible sur les liens et contrôles
   avec :focus-visible et une outline bien contrastée. */
button,
a {
  cursor: pointer;
}`
};
var chapterOrder=Object.keys(data);
var chapterIndex=chapterOrder.indexOf(chapterId);
var previousChapterCSS=chapterOrder.slice(0,chapterIndex).map(function(id,index){
  return '/* Résultat du chapitre '+(index+1)+' — '+id+' */\n'+data[id].solution;
}).join('\n\n');
var cssStarter=chapterId==='03-unites-couleurs-typographie'?'/* Résultat du chapitre 1 — 01-cascade-et-specificite */\nh1 { color: #176b55; }\n\n/* Résultat du chapitre 2 — 02-selecteurs-avances */\nnav a:hover { color: #176b55; }':chapterId==='04-modele-de-boite'?'/* Résultat du chapitre 1 — 01-cascade-et-specificite */\nh1 { color: #176b55; }\n\n/* Résultat du chapitre 2 — 02-selecteurs-avances */\nnav a:hover { color: #176b55; }\n\n/* Résultat du chapitre 3 — 03-unites-couleurs-typographie */\np { line-height: 1.8; }':chapterIndex<=1?'':previousChapterCSS+'\n\n'+cssCommon+'\n'+(cssByChapter[chapterId]||'');
ex.querySelector('.css-code').value=cssStarter;
var q=document.createElement('section');q.className='callout';q.innerHTML='<h2>Quiz du chapitre</h2><p>5 questions — il faut au moins 4 bonnes réponses sur 5 pour valider le chapitre.</p>';
var quiz=document.createElement('div');quiz.className='qz';quiz.setAttribute('data-draw','5');
d.qs.forEach(function(a,i){var fs=document.createElement('fieldset');fs.className='qz-q';var legend=document.createElement('legend');legend.textContent=(i+1)+'. '+a[0];fs.appendChild(legend);for(var j=1;j<=4;j++){var b=document.createElement('button');b.type='button';b.className='qz-opt';b.dataset.ok=(j-1===a[5]?'1':'0');b.textContent=a[j];fs.appendChild(b);}var p=document.createElement('p');p.className='qz-exp';p.hidden=true;var strong=document.createElement('strong');strong.className='qz-verdict';p.appendChild(strong);p.appendChild(document.createTextNode(a[6]));fs.appendChild(p);quiz.appendChild(fs);});
var score=document.createElement('p');score.className='qz-score';score.setAttribute('role','status');score.setAttribute('aria-live','polite');score.hidden=true;quiz.appendChild(score);var retry=document.createElement('button');retry.type='button';retry.className='qz-retry';retry.hidden=true;retry.textContent='Recommencer le quiz';quiz.appendChild(retry);q.appendChild(quiz);
var projectSteps={
"01-cascade-et-specificite":["Étape 1 — Donner sa couleur au titre Pong","La fiche Pong est déjà structurée. Dans la feuille CSS, ciblez son titre principal et appliquez la couleur d'accent. Observez la cascade lorsque plusieurs sélecteurs visent le même titre.","h1 {\n  color: #176b55;\n}"],
"02-selecteurs-avances":["Étape 2 — Faire réagir la navigation","La navigation est déjà présente dans l'en-tête de la fiche. Utilisez une pseudo-classe pour changer la couleur de ses liens au survol, sans modifier le HTML ni ajouter de classe.","nav a:hover {\n  color: #176b55;\n}"],
"03-unites-couleurs-typographie":["Étape 3 — Améliorer le confort de lecture","Conservez la structure de la fiche. Réglez l'interligne des paragraphes à 1.8 afin de rendre la présentation et les règles plus faciles à lire.","p {\n  line-height: 1.8;\n}"],
"04-modele-de-boite":["Étape 4 — Donner de l'espace à la fiche","La fiche Pong est déjà une boîte. Augmentez son espace intérieur à 2rem sans changer sa largeur maximale, sa bordure ni ses coins arrondis.",".fiche-jeu {\n  padding: 2rem;\n}"],
"05-positionnement":["Étape 5 — Placer le badge de l'année","L'en-tête sert de repère au badge « 1972 ». Positionnez l'en-tête en relatif puis placez le badge en absolu, en haut à droite.",".entete-fiche {\n  position: relative;\n}\n\n.badge-annee {\n  position: absolute;\n  top: 1rem;\n  right: 1rem;\n}"],
"06-flexbox":["Étape 6 — Aligner les liens de navigation","Transformez la navigation existante en conteneur Flexbox. Alignez les liens sur une même ligne, espacez-les avec gap et autorisez le retour à la ligne.",".navigation-fiche {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 1rem;\n}"],
"07-grid":["Étape 7 — Organiser la fiche technique","Les six informations sont déjà présentées sous forme de cartes. Utilisez CSS Grid pour les disposer sur plusieurs colonnes avec un espacement régulier.",".fiche-technique {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 1rem;\n}"],
"08-responsive-design":["Étape 8 — Adapter la fiche aux petits écrans","La navigation et les cartes doivent rester lisibles sur mobile. Sous 40rem, empilez les liens de navigation et vérifiez que la fiche ne déborde pas horizontalement.","@media (max-width: 40rem) {\n  .navigation-fiche {\n    flex-direction: column;\n  }\n}"],
"09-variables-transitions-animations":["Étape 9 — Ajouter des interactions cohérentes","Centralisez la couleur d'accent dans une variable CSS puis ajoutez une transition discrète aux cartes de la fiche technique. Respectez la préférence de réduction des animations.",":root {\n  --couleur-accent: #176b55;\n}\n\n.fiche-technique article {\n  transition: color .2s ease, transform .2s ease;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .fiche-technique article {\n    transition: none;\n  }\n}"],
"10-projet-final":["Étape 10 — Finaliser et vérifier la fiche Pong","Terminez la même fiche : rendez le focus clavier visible sur les éléments interactifs, contrôlez les contrastes et vérifiez le rendu à 320px comme sur grand écran.",":focus-visible {\n  outline: 3px solid #e0a52b;\n  outline-offset: 3px;\n}"]
};var project=projectSteps[root.getAttribute('data-chapter')];var fil=document.createElement('section');fil.className='callout projet';fil.innerHTML='<h2>Projet fil rouge — La fiche du jeu Pong</h2><p><strong>'+project[0]+'</strong></p><p>'+project[1]+'</p><p>Travaillez dans le dossier <code>fiche-jeu</code> créé pendant la formation HTML5. Faites évoluer la fiche Pong existante dans <code>index.html</code> et sa feuille <code>style.css</code> : ne repartez pas de zéro.</p><details><summary>Voir un exemple CSS pour cette étape</summary><pre><code>'+project[2]+'</code></pre></details><p class="projet-next">À la fin de cette étape, votre fiche Pong sera prête : vous aurez fait évoluer le même projet depuis la formation HTML5.</p></section>'
root.appendChild(ex);root.appendChild(q);root.appendChild(fil);
document.querySelector('.lesson-nav').parentNode.insertBefore(root,document.querySelector('.lesson-nav'));
var style=document.createElement('style');style.textContent='.css-lab{margin:1rem 0 1.75rem;border:1px solid var(--accent,#315f9d);border-radius:6px;overflow:hidden;background:#101417}.css-lab .pg-head{display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap;padding:.4rem .75rem;background:#1a2026;border-bottom:1px solid #262e36;font-size:.78rem;color:#c6d0da}.css-lab .pg-buttons{display:flex;gap:.5rem}.css-lab .pg-buttons button,.css-lab .hp-tab,.css-lab .hp-size{font:inherit;font-size:.78rem;font-weight:600;padding:.35rem .75rem;border:1px solid #47515c;border-radius:4px;background:#202830;color:#d6dfe7;cursor:pointer}.css-lab .pg-buttons .pg-run{background:#315f9d;border-color:#4d83c6;color:#fff}.css-lab .hp-editor-tabs{display:flex;gap:.35rem;padding:.45rem .75rem 0;background:#1a2026;border-bottom:1px solid #262e36}.css-lab .hp-tab.is-active,.css-lab .hp-size.is-active{background:#315f9d;border-color:#4d83c6;color:#fff}.css-lab .hp-editor-panel{display:none}.css-lab .hp-editor-panel.is-active{display:block}.css-lab .pg-code{display:block;width:100%;min-height:220px;resize:vertical;padding:.9rem 1rem;border:0;outline:0;background:#101417;color:#b8c7d4;font:.8rem/1.55 ui-monospace,Consolas,monospace;tab-size:2;white-space:pre;overflow:auto}.css-lab .css-lab-expected{padding:.75rem 1rem;background:#202830;color:#d6dfe7;border-bottom:1px solid #303943}.css-lab .css-lab-expected p{margin:.35rem 0 .6rem;font-size:.85rem}.css-lab .css-lab-expected pre{margin:0;padding:.65rem .8rem;overflow-x:auto;border-radius:4px;background:#101417;color:#b8c7d4;font:.82rem/1.55 ui-monospace,Consolas,monospace;white-space:pre}.css-lab .pg-code:focus{background:#12181c}.css-lab .hp-preview-head{padding:.5rem .75rem;background:#1a2026;color:#d6dfe7;font-size:.8rem}.css-lab .hp-preview-tools{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;padding:.45rem .7rem;background:#1a2026;color:#c6d0da;font-size:.76rem}.css-lab .hp-preview iframe{display:block;width:100%;min-height:320px;border:0;background:#fff;transition:width .2s ease}.css-lab .hp-preview iframe.is-mobile{width:390px;max-width:100%;margin:0 auto;border-inline:1px solid #d6dce3}.css-lab .pg-out{margin:0;padding:.7rem 1rem;min-height:2.6rem;background:#0a0e0d;border-top:1px solid #262e36;font:.78rem/1.55 ui-monospace,Consolas,monospace;color:#d6dcd9}.css-lab .pg-line{white-space:pre-wrap;word-break:break-word}.css-lab .pg-info{color:#6fd3e0}.css-lab .pg-error{color:#ff8b95}.css-lab .pg-warn{color:#ecc984}.css-lab .pg-system{color:#aab7c2;font-style:italic}@media(max-width:560px){.css-lab .hp-preview iframe.is-mobile{width:100%}.css-lab .hp-editor-tabs{padding-left:.4rem}}';document.head.appendChild(style);
var htmlArea=ex.querySelector('.html-code');
var cssArea=ex.querySelector('.css-code');
var panels=ex.querySelectorAll('.hp-editor-panel');
var tabs=ex.querySelectorAll('.hp-tab');
var frame=ex.querySelector('iframe');
var output=ex.querySelector('.pg-out');
var sizes=ex.querySelectorAll('.hp-size');
var initialHTML=htmlArea.value,initialCSS=cssArea.value;var draftKey='spriteworks-css-atelier:'+location.pathname+':'+chapterId+':pong-fiche-v9';var cssDraftKey=draftKey+':progression-cumulative-v9';try{var draft=JSON.parse(localStorage.getItem(draftKey)||'null');if(draft&&typeof draft.html==='string')htmlArea.value=draft.html;var cssDraft=localStorage.getItem(cssDraftKey);if(cssDraft!==null)cssArea.value=cssDraft;}catch(e){}function saveDraft(){try{localStorage.setItem(draftKey,JSON.stringify({html:htmlArea.value}));localStorage.setItem(cssDraftKey,cssArea.value);}catch(e){}}
function setTab(index){panels[0].classList.toggle('is-active',index===0);panels[1].classList.toggle('is-active',index===1);tabs[0].classList.toggle('is-active',index===0);tabs[1].classList.toggle('is-active',index===1);tabs[0].setAttribute('aria-pressed',String(index===0));tabs[1].setAttribute('aria-pressed',String(index===1));(index===0?htmlArea:cssArea).focus();}
tabs[0].addEventListener('click',function(){setTab(0);});tabs[1].addEventListener('click',function(){setTab(1);});
sizes[0].addEventListener('click',function(){frame.classList.remove('is-mobile');sizes[0].classList.add('is-active');sizes[1].classList.remove('is-active');});
sizes[1].addEventListener('click',function(){frame.classList.add('is-mobile');sizes[1].classList.add('is-active');sizes[0].classList.remove('is-active');});
function report(kind,message){var line=document.createElement('div');line.className='pg-line pg-'+kind;line.textContent=message;output.appendChild(line);}
function execute(){output.textContent='';var sourceHTML=htmlArea.value,sourceCSS=cssArea.value,parsed=new DOMParser().parseFromString(sourceHTML,'text/html'),cssOK=false,matched=false;
try{var sheet=new CSSStyleSheet();sheet.replaceSync(sourceCSS);cssOK=true;function inspectRules(rules,inRequiredMedia){Array.prototype.forEach.call(rules,function(rule){if(rule.cssRules){var mediaOK=inRequiredMedia||!!(d.media&&rule.conditionText&&rule.conditionText.indexOf('40rem')!==-1);inspectRules(rule.cssRules,mediaOK);return;}if(!rule.selectorText||!rule.style)return;if(d.media&&!inRequiredMedia)return;var selectors=rule.selectorText.split(',').map(function(x){return x.trim();});if(selectors.indexOf(d.selector)===-1)return;var actual=document.createElement('span').style,expected=document.createElement('span').style;actual.setProperty(d.property,rule.style.getPropertyValue(d.property));expected.setProperty(d.property,d.value);if(actual.getPropertyValue(d.property).trim().toLowerCase()===expected.getPropertyValue(d.property).trim().toLowerCase())matched=true;});}inspectRules(sheet.cssRules,false);}catch(e){report('error','✘ CSS invalide : '+(e.message||'vérifiez la syntaxe.'));}
try{var previewCSS=sourceCSS;var previewHTML=sourceHTML,styleTag='<style>'+previewCSS+'</style>',headEnd=previewHTML.toLowerCase().indexOf('</head>');if(headEnd!==-1)previewHTML=previewHTML.slice(0,headEnd)+styleTag+previewHTML.slice(headEnd);else previewHTML='<!doctype html><html lang="fr"><head><meta charset="utf-8">'+styleTag+'</head><body>'+parsed.body.innerHTML+'</body></html>';frame.srcdoc=previewHTML;}catch(e){report('error','Impossible de générer l’aperçu : '+e.message);}
var targetSelector=d.selector.replace(':hover','').replace(':focus-visible','').replace(':first-child','');var hasTarget=true;if(targetSelector){try{hasTarget=!!parsed.querySelector(targetSelector);}catch(e){hasTarget=false;}}
report(hasTarget?'info':'warn',hasTarget?'✔ La structure HTML contient la cible de cet exercice.':'⚠ Vérifiez la présence de la cible HTML : '+d.selector);
report(matched?'info':'error',matched?'✔ La règle CSS attendue est présente et sa valeur est correcte.':'✘ Règle attendue : '+(d.media?'@media '+d.media+' { ':'')+d.selector+' { '+d.property+': '+d.value+'; }'+(d.media?' }':''));
report(cssOK?'info':'error',cssOK?'✔ La feuille CSS est syntaxiquement valide.':'✘ Corrigez les erreurs de syntaxe CSS.');
var success=cssOK&&matched&&hasTarget;report(success?'info':'system',success?'Exercice réussi : la fiche Pong est correctement mise en forme.':'Exercice non validé : corrigez la règle et relancez les tests.');
ex.dispatchEvent(new CustomEvent('spriteworks:exercise-run',{bubbles:true,detail:{passed:success?1:0,total:1,success:success}}));}
ex.querySelector('.pg-run').addEventListener('click',execute);
ex.querySelector('.pg-reset').addEventListener('click',function(){htmlArea.value=initialHTML;cssArea.value=initialCSS;try{localStorage.removeItem(draftKey);localStorage.removeItem(cssDraftKey);}catch(e){}frame.classList.remove('is-mobile');sizes[0].classList.add('is-active');sizes[1].classList.remove('is-active');execute();});
[htmlArea,cssArea].forEach(function(area){area.addEventListener('input',saveDraft);area.addEventListener('keydown',function(event){if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();execute();}if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();area.setRangeText('  ',area.selectionStart,area.selectionEnd,'end');}});});execute();
})();