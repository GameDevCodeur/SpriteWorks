/* Activités CSS : un exercice vérifié par CSSOM, un quiz de 5 questions et le projet fil rouge. */
(function(){
'use strict';
var root=document.getElementById('css-activities');if(!root)return;
var data={
'01-cascade-et-specificite':{selector:":root",property:"--couleur-accent",value:"#176b55",task:"Réalisez l'exercice en deux missions successives dans le même éditeur : Mission 1 — déclarez dans :root les variables de couleurs, d'espacement, d'arrondi et d'ombre du thème Pong, ainsi que color-scheme: light. Mission 2 — appliquez box-sizing: border-box à tous les éléments et à leurs pseudo-éléments. Le résultat attendu affiche les deux missions réunies dans une feuille CSS complète.",solution:"/* 1. Variables et thème */\n:root {\n  color-scheme: light;\n  --couleur-fond: #eef3f1;\n  --couleur-surface: #ffffff;\n  --couleur-texte: #202a35;\n  --couleur-texte-doux: #52616b;\n  --couleur-accent: #176b55;\n  --couleur-accent-sombre: #104b3d;\n  --couleur-bordure: #d8e2df;\n  --espace: 1rem;\n  --arrondi: 1rem;\n  --ombre: 0 1rem 2.5rem rgb(20 50 42 / 10%);\n}\n\n/* 2. Base et modèle de boîte */\n*,\n*::before,\n*::after {\n  box-sizing: border-box;\n}",qs:[['Quelle règle gagne à spécificité égale ?','La dernière déclarée','La première','La plus courte','La plus ancienne',0,'À égalité, l’ordre dans la cascade départage les règles.'],['Quel sélecteur est le plus spécifique ?','#menu','.menu','nav','nav a',0,'Un identifiant est plus spécifique qu’une classe.'],['Quelle propriété est héritée par défaut ?','color','margin','border','padding',0,'La couleur du texte est généralement héritée.'],['À quoi sert !important ?','Renforcer la priorité','Créer une variable','Hériter une valeur','Annuler une règle',0,'!important modifie la priorité dans la cascade.'],['Que cible .carte ?','La classe carte','L’identifiant carte','La balise carte','Tous les éléments',0,'Le point désigne une classe.']]},
'02-selecteurs-avances':{selector:".navigation-fiche a:hover",property:"color",value:"#fff",task:"Utilisez les sélecteurs de la fiche pour définir la couleur des liens, leur état au survol et un focus clavier clairement visible.",solution:"html {\n  scroll-behavior: smooth;\n  scroll-padding-top: 1rem;\n}\n\na {\n  color: var(--couleur-accent);\n}\n\n.navigation-fiche a {\n  text-decoration: none;\n}\n\n.navigation-fiche a:hover {\n  transform: translateY(-2px);\n  border-color: var(--couleur-accent);\n  background: var(--couleur-accent);\n  color: #fff;\n}\n\n.navigation-fiche a:focus-visible {\n  outline: 3px solid #e0a52b;\n  outline-offset: 3px;\n}",qs:[['Quel sélecteur cible les liens dans nav ?','nav a','nav + a','nav > p','a nav',0,'L’espace cible les descendants.'],['Quelle syntaxe cible un attribut présent ?','[href]','#href','.href','(href)',0,'Les crochets ciblent les attributs.'],['Que signifie > entre deux sélecteurs ?','Enfant direct','Frère suivant','Descendant quelconque','Pseudo-classe',0,'> cible un enfant direct.'],[':hover est…','Une pseudo-classe','Une pseudo-élément','Un attribut','Une propriété',0,':hover décrit un état interactif.'],['Quel sélecteur cible le premier enfant ?',':first-child',':first-of-page',':start',':begin',0,':first-child cible le premier enfant de son parent.']]},
'03-unites-couleurs-typographie':{selector:"body",property:"line-height",value:"1.65",task:"En conservant les acquis des chapitres 1 et 2, complétez la feuille CSS de la fiche Pong : appliquez sur body le fond, la couleur, une pile de polices système et line-height: 1.65 ; stylisez .surtitre ; donnez à h1 une taille fluide avec clamp(2.5rem, 9vw, 5rem) ; limitez .accroche à 42rem et faites varier sa taille avec clamp(). Utilisez les variables de thème déjà acquises.",solution:"body {\n  min-height: 100vh;\n  margin: 0;\n  padding: clamp(1rem, 4vw, 3rem);\n  background: var(--couleur-fond);\n  color: var(--couleur-texte);\n  font-family: system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;\n  line-height: 1.65;\n}\n\n.surtitre {\n  margin: 0 0 .5rem;\n  color: var(--couleur-accent);\n  font-size: .8rem;\n  font-weight: 800;\n  letter-spacing: .14em;\n  text-transform: uppercase;\n}\n\nh1 {\n  margin: 0;\n  font-size: clamp(3.5rem, 12vw, 7rem);\n  line-height: .95;\n  letter-spacing: -.07em;\n}\n\n.accroche {\n  max-width: 42rem;\n  margin: 1rem 0 1.5rem;\n  color: var(--couleur-texte-doux);\n  font-size: clamp(1.05rem, 2vw, 1.3rem);\n}",qs:[['Quelle unité dépend de la taille de police racine ?','rem','px','vh','cm',0,'rem se réfère à la taille de police de html.'],['Quelle propriété règle l’interligne ?','line-height','letter-spacing','font-weight','text-transform',0,'line-height règle la hauteur de ligne.'],['Quelle unité suit la largeur du viewport ?','vw','rem','pt','ch',0,'1vw correspond à 1 % de la largeur du viewport.'],['Quelle propriété règle la graisse ?','font-weight','font-family','font-style','text-decoration',0,'font-weight règle l’épaisseur.'],['Quelle fonction définit une couleur RGB ?','rgb()','font()','color()','paint()',0,'rgb() combine rouge, vert et bleu.']]},
'04-modele-de-boite':{selector:".fiche-jeu",property:"padding",value:"clamp(1.25rem, 5vw, 3.5rem)",task:"Construisez la carte principale de la fiche avec une largeur fluide, un centrage, des espacements, une bordure, des coins arrondis et une ombre.",solution:".fiche-jeu {\n  width: min(100%, 68rem);\n  margin-inline: auto;\n  padding: clamp(1.25rem, 5vw, 3.5rem);\n  overflow: hidden;\n  border: 1px solid var(--couleur-bordure);\n  border-radius: calc(var(--arrondi) * 1.25);\n  background: var(--couleur-surface);\n  box-shadow: var(--ombre);\n}",qs:[['Quelles zones composent la boîte CSS ?','Contenu, padding, bordure, marge','Contenu et marge','Padding et hauteur','Bordure et grille',0,'La boîte comporte quatre zones.'],['Quel espace est intérieur ?','padding','margin','outline','gap',0,'padding sépare le contenu de la bordure.'],['Que fait border-box ?','Inclut padding et bordure dans la taille','Supprime les marges','Ajoute une bordure','Fixe la hauteur',0,'La taille déclarée comprend contenu, padding et bordure.'],['Quelle propriété arrondit les coins ?','border-radius','border-style','outline','box-shadow',0,'border-radius arrondit les angles.'],['Quelle propriété crée un espace extérieur ?','margin','padding','border','display',0,'margin est l’espace autour de la boîte.']]},
'05-positionnement':{selector:".badge-annee",property:"position",value:"absolute",task:"Positionnez l'en-tête comme repère et placez le badge « 1972 » en absolu dans son coin supérieur droit.",solution:".fiche-jeu {\n  position: relative;\n}\n\n.entete-fiche {\n  position: relative;\n  padding: clamp(1rem, 4vw, 2rem) 0 2rem;\n  border-bottom: 1px solid var(--couleur-bordure);\n}\n\n.badge-annee {\n  position: absolute;\n  top: 1.5rem;\n  right: 0;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 4.5rem;\n  padding: .5rem .85rem;\n  border-radius: 999px;\n  background: var(--couleur-accent);\n  color: #fff;\n  font-weight: 800;\n}",qs:[['Quel positionnement retire l’élément du flux et le place par rapport à son ancêtre positionné ?','absolute','static','relative','fixed',0,'absolute retire l’élément du flux et le positionne par rapport à son ancêtre positionné le plus proche. fixed le retire aussi du flux, mais le place par rapport au viewport.'],['Quel positionnement conserve sa place initiale ?','relative','fixed','absolute','sticky',0,'relative conserve son emplacement dans le flux.'],['Quel positionnement suit le viewport ?','fixed','static','relative','inherit',0,'fixed se réfère au viewport.'],['À quoi sert z-index ?','Gérer l’empilement','Définir la largeur','Créer une grille','Changer la police',0,'z-index contrôle la superposition.'],['Quelle propriété décale depuis le haut ?','top','float','vertical-align','clear',0,'top définit le décalage supérieur.']]},
'06-flexbox':{selector:".navigation-fiche",property:"display",value:"flex",task:"Alignez les liens de navigation avec Flexbox et définissez leurs dimensions, leurs espacements et leur apparence de base.",solution:".navigation-fiche {\n  display: flex;\n  flex-wrap: wrap;\n  gap: .65rem;\n}\n\n.navigation-fiche a {\n  padding: .55rem .9rem;\n  border: 1px solid var(--couleur-bordure);\n  border-radius: 999px;\n  color: var(--couleur-texte);\n  font-size: .9rem;\n  font-weight: 650;\n  text-decoration: none;\n  transition: color .2s ease, background-color .2s ease, border-color .2s ease, transform .2s ease;\n}",qs:[['Quelle déclaration active Flexbox ?','display:flex','position:flex','layout:flex','flex:display',0,'Flexbox s’active sur le conteneur.'],['Quelle propriété répartit sur l’axe principal ?','justify-content','align-items','align-content','flex-basis',0,'justify-content gère l’axe principal.'],['Quelle propriété autorise le retour à la ligne ?','flex-wrap','flex-break','white-space','flex-line',0,'flex-wrap:wrap autorise plusieurs lignes.'],['Quel axe est perpendiculaire au principal ?','Axe transversal','Axe z','Axe du texte','Aucun',0,'Flexbox possède deux axes.'],['Quelle propriété change l’ordre visuel ?','order','z-index','position','align-self',0,'order modifie l’ordre des items.']]},
'07-grid':{selector:".fiche-technique",property:"display",value:"grid",task:"Mettez en forme les sections de contenu, la liste des règles et les six cartes techniques avec CSS Grid et les espacements du thème.",solution:".section-fiche {\n  padding-block: 2rem;\n  border-bottom: 1px solid var(--couleur-bordure);\n}\n\n.section-fiche h2 {\n  margin: 0 0 1rem;\n  color: var(--couleur-accent-sombre);\n  font-size: clamp(1.45rem, 3vw, 2rem);\n  line-height: 1.2;\n}\n\n.section-fiche p {\n  max-width: 68ch;\n}\n\n.section-regles ul {\n  display: grid;\n  gap: .65rem;\n  padding-inline-start: 1.25rem;\n}\n\n.fiche-technique {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));\n  gap: var(--espace);\n}\n\n.fiche-technique article {\n  padding: 1.1rem;\n  border: 1px solid var(--couleur-bordure);\n  border-radius: var(--arrondi);\n  background: #f7faf8;\n  transition: transform .2s ease, box-shadow .2s ease;\n}\n\n.fiche-technique article:hover {\n  transform: translateY(-3px);\n  box-shadow: 0 .5rem 1.25rem rgb(20 50 42 / 9%);\n}\n\n.fiche-technique h3 {\n  margin: 0 0 .25rem;\n  color: var(--couleur-texte-doux);\n  font-size: .8rem;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n\n.fiche-technique article p {\n  margin: 0;\n  font-size: 1.05rem;\n  font-weight: 750;\n}",qs:[['Quelle déclaration active Grid ?','display:grid','display:flex','position:grid','grid:true',0,'display:grid crée un conteneur Grid.'],['Quelle unité partage l’espace en fractions ?','fr','vw','rem','px',0,'fr répartit l’espace disponible.'],['Quelle propriété définit les colonnes ?','grid-template-columns','grid-auto-flow','grid-row','column-count',0,'grid-template-columns décrit les pistes.'],['Quelle fonction répète des pistes ?','repeat()','loop()','each()','clone()',0,'repeat() évite les répétitions.'],['Quelle propriété règle l’espace entre pistes ?','gap','padding','margin-inline','border-style',0,'gap règle les espacements.']]},
'08-responsive-design':{selector:"body",property:"padding",value:".65rem",task:"Ajoutez le point de rupture mobile de la fiche finale : réduisez les espacements, déplacez le badge et adaptez les liens de navigation.",solution:"@media (max-width: 40rem) {\n  body {\n    padding: .65rem;\n  }\n\n  .fiche-jeu {\n    padding: 1.1rem;\n    border-radius: .75rem;\n  }\n\n  .entete-fiche {\n    padding-top: 3.5rem;\n  }\n\n  .badge-annee {\n    top: .25rem;\n    left: 0;\n    right: auto;\n  }\n\n  .navigation-fiche {\n    gap: .5rem;\n  }\n\n  .navigation-fiche a {\n    padding: .5rem .7rem;\n    font-size: .85rem;\n  }\n}",media:"(max-width: 40rem)",qs:[['À quoi sert une media query ?','Adapter les règles selon le support','Compresser le CSS','Créer une animation','Charger une police',0,'@media applique conditionnellement des règles.'],['Quelle meta aide à adapter la page mobile ?','viewport','charset','description','author',0,'La meta viewport règle la largeur de mise en page.'],['Quelle approche commence par les petits écrans ?','Mobile first','Desktop first','Print first','Fixed layout',0,'Mobile first enrichit progressivement les grands écrans.'],['Quelle unité est relative au conteneur ?','%','px','pt','cm',0,'% dépend de la dimension du parent.'],['Quel outil teste plusieurs largeurs ?','Mode responsive des DevTools','Console serveur','Terminal seul','Gestionnaire de tâches',0,'Les DevTools simulent des viewports.']]},
'09-variables-transitions-animations':{selector:"html",property:"scroll-behavior",value:"auto",task:"Respectez les préférences de mouvement de l'utilisateur : désactivez le défilement fluide et réduisez fortement les transitions et animations.",solution:"@media (prefers-reduced-motion: reduce) {\n  html {\n    scroll-behavior: auto;\n  }\n\n  *,\n  *::before,\n  *::after {\n    transition-duration: .01ms !important;\n    animation-duration: .01ms !important;\n    animation-iteration-count: 1 !important;\n  }\n}",media:"(prefers-reduced-motion: reduce)",qs:[['Comment déclare-t-on une variable CSS ?','--accent: red;','$accent: red;','@accent: red;','var accent: red;',0,'Les propriétés personnalisées commencent par deux tirets.'],['Comment lit-on une variable ?','var(--accent)','$accent','get(--accent)','value(accent)',0,'var() récupère une propriété personnalisée.'],['Quelle propriété définit une transition ?','transition','transform-time','motion','animation-name uniquement',0,'transition anime les changements entre états.'],['Quelle règle définit des étapes d’animation ?','@keyframes','@frames','@animate','@motion',0,'@keyframes décrit les étapes.'],['Quelle media query respecte les préférences de mouvement ?','prefers-reduced-motion','prefers-color-scheme','hover','orientation',0,'Elle permet de réduire les animations.']]},
'10-projet-final':{selector:".pied-fiche",property:"padding-top",value:"1.5rem",task:"Terminez la feuille de style avec le pied de fiche, puis vérifiez que l'ensemble des règles précédentes reconstitue la fiche Pong finale.",solution:".pied-fiche {\n  padding-top: 1.5rem;\n  color: var(--couleur-texte-doux);\n  font-size: .9rem;\n}",qs:[['Quelle technique crée une grille adaptable ?','repeat(auto-fit, minmax(...))','float:left','position:absolute','table-layout:fixed',0,'auto-fit et minmax adaptent le nombre de colonnes.'],['Pourquoi utiliser des variables CSS ?','Centraliser les valeurs réutilisables','Remplacer le HTML','Éviter les sélecteurs','Créer des fichiers',0,'Les variables facilitent la cohérence.'],['Quel principe améliore l’accessibilité des animations ?','Respecter prefers-reduced-motion','Toujours accélérer','Supprimer le focus','Utiliser uniquement des GIF',0,'Cette préférence permet de réduire les animations.'],['Quel outil vérifie le responsive ?','Les DevTools','Le terminal seul','Un validateur JSON','Le gestionnaire de tâches',0,'Le mode responsive teste plusieurs dimensions.'],['Quelle pratique aide la maintenance ?','Des composants cohérents et des noms explicites','Des sélecteurs très imbriqués','!important partout','Aucune organisation',0,'Une architecture claire facilite l’évolution.']]}}

var extraQuestions = {
"01-cascade-et-specificite":[
["Quelle déclaration gagne entre deux règles de même origine et importance ?","Celle dont le sélecteur est le plus spécifique","Celle écrite la première","Celle qui contient le plus de propriétés","Celle dont le nom est le plus long",0,"À priorité égale, la spécificité départage les déclarations."],
["Quel sélecteur est le plus spécifique ?","#titre",".fiche h1","h1","*",0,"Un identifiant est plus spécifique qu'une classe ou un élément."],
["Que fait inherit ?","Reprend la valeur du parent","Rétablit la valeur initiale","Supprime la propriété","Force la valeur du navigateur",0,"inherit demande explicitement la valeur héritée du parent."],
["Quelle propriété est généralement héritée ?","color","margin","border","padding",0,"La couleur du texte est héritée par défaut, contrairement aux marges et bordures."]
],
"02-selecteurs-avances":[
["Que cible .navigation-fiche a ?","Tous les liens descendants de la navigation","Uniquement ses enfants directs","La navigation elle-même","Les liens précédant la navigation",0,"L'espace est le combinateur descendant."],
["Que cible .navigation-fiche > a ?","Les liens enfants directs","Tous les liens de la page","Les liens au survol","Les liens avec href",0,"Le signe > cible uniquement les enfants directs."],
["Quel sélecteur cible un lien qui possède target ?","a[target]","a#target","a.target","a::target",0,"Les crochets sélectionnent selon la présence ou la valeur d'un attribut."],
["Quelle propriété écarte le contour de focus du lien ?","outline-offset","border-spacing","text-indent","scroll-padding",0,"outline-offset règle la distance entre le contour et l'élément."],
["Quel sélecteur cible les liens dont href commence par un dièse ?","a[href^=\"#\"]","a[href$=\"#\"]","a[href*=\".\"]","a[href=\"#\"]",0,"^= vérifie le début de la valeur de l'attribut."],
["Quel pseudo-élément ajoute du contenu décoratif après un lien ?","::after","::first-child",":hover","::placeholder",0,"::after crée un pseudo-élément après le contenu de l'élément."],
["Quel sélecteur cible les éléments pairs d'une liste ?","li:nth-child(even)","li:first-child","li:nth-child(odd)","li:last-child",0,"even cible les positions paires parmi les enfants."],
["Quelle différence entre :hover et :focus-visible ?","Survol pointeur versus focus visible notamment au clavier","Ils sont identiques",":hover est réservé au clavier",":focus-visible cible seulement la souris",0,":hover correspond au survol ; :focus-visible rend perceptible le focus lorsque le navigateur l'estime nécessaire."]
],
"03-unites-couleurs-typographie":[
["Quelle unité dépend de la taille de police de l'élément racine ?","rem","em","ch","vw",0,"rem se réfère à la taille de police de l'élément racine."],
["Que représente 100vh ?","100 % de la hauteur du viewport","100 % de la largeur du parent","100 pixels","La hauteur de la police",0,"vh est relative à la hauteur du viewport."],
["Quelle unité aide à limiter la longueur d'une ligne de texte ?","ch","vw","vh","px",0,"ch est fondée sur la largeur du caractère zéro."],
["Quelle fonction borne une taille entre un minimum et un maximum ?","clamp()","repeat()","var()","url()",0,"clamp() combine une limite basse, une valeur fluide et une limite haute."],
["Quel interligne est flexible et sans unité ?","line-height: 1.65","height: 1.65px","font-size: 1.65vh","letter-spacing: 1.65",0,"line-height sans unité s'adapte à la taille du texte."],
["Quel modèle de couleur sépare teinte, saturation et luminosité ?","HSL","HEX","RGB","CMYK",0,"HSL décrit la teinte, la saturation et la luminosité."],
["Quelle déclaration fournit des polices de repli ?","font-family: system-ui, sans-serif","font-size: system-ui","font-weight: sans-serif","text-family: system-ui",0,"font-family peut contenir une pile de polices."],
["À quoi sert clamp(2.5rem, 9vw, 5rem) ?","Borner une taille fluide entre 2.5rem et 5rem","Fixer toujours la taille à 9vw","Ajouter une marge responsive","Définir trois polices",0,"clamp fixe un minimum, une valeur fluide et un maximum."]
],
"04-modele-de-boite":[
["Où se trouve le padding ?","Entre le contenu et la bordure","À l'extérieur de la marge","Derrière l'ombre","Autour de la page",0,"Le padding est l'espace intérieur entre le contenu et la bordure."],
["Quelle propriété limite la largeur maximale ?","max-width","min-height","box-shadow","outline",0,"max-width définit la largeur maximale autorisée."],
["Que fait margin-inline: auto sur une boîte de largeur limitée ?","La centre horizontalement","Ajoute un espace intérieur","Centre verticalement le texte","Augmente sa largeur",0,"Les marges inline automatiques répartissent l'espace horizontal restant."],
["Quelle propriété contrôle le contenu qui dépasse ?","overflow","box-sizing","display","object-fit",0,"overflow définit le traitement du contenu qui dépasse de la boîte."]
],
"05-positionnement":[
["Quel est l'effet de position: relative ?","L'élément garde sa place dans le flux et peut servir de repère","L'élément sort du flux","L'élément se fixe au viewport","L'élément devient une grille",0,"relative conserve la place de l'élément et peut définir le repère des descendants absolus."],
["Par rapport à quoi un élément absolute se positionne-t-il généralement ?","Son ancêtre positionné le plus proche","Toujours le viewport","Le frère précédent","Le parent direct même non positionné",0,"absolute cherche son ancêtre de référence positionné le plus proche."],
["Que fait position: fixed ?","Place généralement l'élément par rapport au viewport","Conserve sa place dans le flux","Le place par rapport au parent positionné","Le transforme en élément flottant",0,"fixed retire l'élément du flux et le rattache généralement au viewport."],
["À quoi sert z-index ?","À contrôler l'ordre d'empilement","À régler le padding","À agrandir l'élément","À définir l'ordre HTML",0,"z-index participe à l'ordre de superposition dans un contexte d'empilement."]
],
"06-flexbox":[
["Sur quel élément déclare-t-on display: flex ?","Sur le conteneur parent","Sur chaque enfant","Sur body obligatoirement","Sur les pseudo-éléments uniquement",0,"Flexbox s'active sur le parent ; ses enfants directs deviennent des flex items."],
["Quelle propriété aligne les éléments sur l'axe transversal ?","align-items","justify-content","flex-direction","order",0,"align-items contrôle l'alignement sur l'axe transversal."],
["Quelle propriété autorise le retour à la ligne ?","flex-wrap","flex-direction","flex-order","white-space",0,"flex-wrap: wrap autorise plusieurs lignes si l'espace manque."],
["Quelle propriété crée un espacement entre les éléments flex ?","gap","outline","text-indent","box-shadow",0,"gap définit l'espace entre les items du conteneur."]
],
"07-grid":[
["Quelle propriété définit les colonnes d'une grille ?","grid-template-columns","grid-template-rows","grid-auto-flow","grid-area",0,"grid-template-columns décrit les pistes de colonnes."],
["Que signifie 1fr ?","Une fraction de l'espace disponible","Un pixel","Un pourcentage de police","Une ligne de texte",0,"fr répartit l'espace disponible entre les pistes flexibles."],
["À quoi sert minmax(12rem, 1fr) ?","À encadrer la taille d'une piste entre un minimum et un maximum","À fixer une largeur exacte","À créer douze colonnes","À masquer une colonne",0,"minmax() définit une taille minimale et une taille maximale."],
["Quelle différence résume Grid et Flexbox ?","Grid organise en deux dimensions ; Flexbox principalement sur un axe","Grid ne fonctionne qu'en mobile","Flexbox gère uniquement les colonnes","Aucune différence",0,"Grid gère lignes et colonnes ; Flexbox organise principalement un axe."]
],
"08-responsive-design":[
["Que signifie max-width: 40rem dans une media query ?","La règle s'applique jusqu'à 40rem de largeur","La règle s'applique au-dessus de 40rem","La page fait toujours 40rem","La hauteur est limitée",0,"max-width fixe une borne supérieure pour la largeur du viewport."],
["Quelle meta est nécessaire pour un viewport mobile cohérent ?","width=device-width, initial-scale=1","charset=utf-8","name=author","http-equiv=refresh",0,"La meta viewport adapte la largeur de mise en page à celle de l'appareil."],
["Que signifie mobile first ?","Commencer par les petits écrans puis enrichir les grands","Créer uniquement une version mobile","Masquer le contenu sur ordinateur","Utiliser seulement des pixels",0,"Mobile first part d'une base adaptée aux petits écrans."],
["Quelle propriété peut empêcher une image de dépasser son conteneur ?","max-width: 100%","min-width: 100vw","position: fixed","white-space: nowrap",0,"max-width: 100% limite l'image à la largeur de son conteneur."]
],
"09-variables-transitions-animations":[
["Quelle propriété définit la durée d'une transition ?","transition-duration","animation-count","transform-delay","motion-time",0,"transition-duration définit le temps du changement progressif."],
["Quelle propriété définit la courbe d'accélération ?","transition-timing-function","transition-property","animation-fill-mode","animation-name",0,"La fonction de timing règle la progression temporelle, par exemple ease ou linear."],
["Quelle règle décrit les étapes d'une animation nommée ?","@keyframes","@media","@font-face","@supports",0,"@keyframes décrit les états intermédiaires d'une animation CSS."],
["Pourquoi mettre transition dans la règle normale plutôt que seulement dans :hover ?","Pour rendre progressifs l'entrée et le retour à l'état normal","Pour désactiver hover","Pour augmenter la spécificité","Pour changer le HTML",0,"La transition dans l'état normal s'applique dans les deux sens."]
],
"10-projet-final":[
["Quel élément HTML5 contient le contenu principal de la fiche ?","main","footer","aside","nav",0,"main représente le contenu principal de la page."],
["Pourquoi utiliser des variables CSS dans la feuille finale ?","Pour centraliser les couleurs et espacements","Pour remplacer les media queries","Pour supprimer les sélecteurs","Pour rendre le HTML dynamique",0,"Les variables maintiennent un thème cohérent depuis un seul endroit."],
["Quel état clavier accompagne l'effet de survol des liens ?",":focus-visible",":visited",":empty",":first-child",0,":focus-visible rend les liens repérables au clavier."],
["Que doit contenir le CSS cumulé à la fin du parcours ?","Les règles des dix étapes correspondant à style.css final","Uniquement le CSS du chapitre 10","Seulement les media queries","Les styles des exercices bonus",0,"Le parcours construit progressivement la feuille finale de la fiche Pong."]
]
};
Object.keys(extraQuestions).forEach(function(id){if(data[id])data[id].qs=data[id].qs.concat(extraQuestions[id]);});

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
htmlStarter=htmlStarter.replace('<section class="fiche-jeu" aria-labelledby="titre-jeu">','<main class="fiche-jeu" aria-labelledby="titre-jeu">').replace('</section>\n</body>','</main>\n</body>');
var expectedRule=d.solution;
ex.innerHTML='<h2>Exercice pratique exécutable</h2><p class="exo-title">Atelier HTML/CSS — faites évoluer la fiche Pong</p><p>'+d.task+' Modifiez le HTML ou le CSS, puis exécutez votre travail pour observer le résultat.</p><div class="css-lab-expected"><strong>Résultat attendu</strong><p>La fiche Pong doit respecter la consigne. Voici les règles CSS à obtenir à cette étape :</p><pre><code></code></pre></div><div class="pg-head"><span>Atelier HTML/CSS — modifiez le code puis exécutez les tests</span><span class="pg-buttons"><button class="pg-run" type="button">▶ Exécuter et tester</button><button class="pg-reset" type="button">Réinitialiser</button></span></div><div class="hp-editor-tabs"><button class="hp-tab is-active" type="button" aria-pressed="true">HTML</button><button class="hp-tab" type="button" aria-pressed="false">CSS</button></div><div class="hp-editor-panel is-active"><textarea class="pg-code html-code" aria-label="Code HTML modifiable" rows="34" spellcheck="false"></textarea></div><div class="hp-editor-panel"><textarea class="css-code pg-code" id="css-answer" rows="28" spellcheck="false" aria-label="Code CSS modifiable"></textarea></div><div class="hp-preview"><div class="hp-preview-head">Aperçu de la fiche Pong</div><div class="hp-preview-tools"><span>Format aperçu :</span><button class="hp-size is-active" type="button">Ordinateur</button><button class="hp-size" type="button">Mobile</button></div><iframe sandbox="" title="Aperçu HTML/CSS de la fiche Pong"></iframe></div><div class="pg-out" role="status" aria-live="polite">Modifiez le code puis cliquez sur « Exécuter et tester ».</div>';
ex.querySelector('.css-lab-expected code').textContent=expectedRule;
ex.querySelector('.html-code').value=htmlStarter;
var chapterId=root.getAttribute('data-chapter');
var chapterOrder=Object.keys(data);
var chapterIndex=chapterOrder.indexOf(chapterId);
var previousChapterCSS=chapterOrder.slice(0,chapterIndex).map(function(id,index){
  return '/* Résultat du chapitre '+(index+1)+' — '+id+' */\n'+data[id].solution;
}).join('\n\n');
var cssStarter=chapterIndex===0?'':previousChapterCSS;
ex.querySelector('.css-code').value=cssStarter;
var q=document.createElement('section');q.className='callout';q.innerHTML='<h2>Quiz du chapitre</h2><p>5 questions — il faut au moins 4 bonnes réponses sur 5 pour valider le chapitre.</p>';
var quiz=document.createElement('div');quiz.className='qz';quiz.setAttribute('data-draw','5');
d.qs.forEach(function(a,i){var fs=document.createElement('fieldset');fs.className='qz-q';var legend=document.createElement('legend');legend.textContent=(i+1)+'. '+a[0];fs.appendChild(legend);for(var j=1;j<=4;j++){var b=document.createElement('button');b.type='button';b.className='qz-opt';b.dataset.ok=(j-1===a[5]?'1':'0');b.textContent=a[j];fs.appendChild(b);}var p=document.createElement('p');p.className='qz-exp';p.hidden=true;var strong=document.createElement('strong');strong.className='qz-verdict';p.appendChild(strong);p.appendChild(document.createTextNode(a[6]));fs.appendChild(p);quiz.appendChild(fs);});
var score=document.createElement('p');score.className='qz-score';score.setAttribute('role','status');score.setAttribute('aria-live','polite');score.hidden=true;quiz.appendChild(score);var retry=document.createElement('button');retry.type='button';retry.className='qz-retry';retry.hidden=true;retry.textContent='Recommencer le quiz';quiz.appendChild(retry);q.appendChild(quiz);
var projectSteps={
"01-cascade-et-specificite":["Étape 1 — Préparer le thème de la fiche","Déclarez les couleurs, les espacements et les rayons dans :root, puis appliquez box-sizing à tous les éléments."],
"02-selecteurs-avances":["Étape 2 — Définir les bases de la page","Préparez le défilement de la page et la couleur des liens à partir de la variable d'accent."],
"03-unites-couleurs-typographie":["Étape 3 — Donner une identité typographique","Appliquez le fond et la typographie du thème, puis utilisez clamp() pour adapter les tailles aux écrans."],
"04-modele-de-boite":["Étape 4 — Construire la carte principale","Centrez la fiche Pong, donnez-lui une largeur maximale, un espace intérieur fluide, une bordure, des coins arrondis et une ombre."],
"05-positionnement":["Étape 5 — Positionner l'en-tête et le badge","Utilisez l'en-tête comme repère et placez le badge de l'année en position absolue."],
"06-flexbox":["Étape 6 — Organiser la navigation","Alignez les liens avec Flexbox et définissez leurs états de survol et de focus clavier."],
"07-grid":["Étape 7 — Structurer le contenu et les cartes","Mettez en forme les sections, la liste des règles et la grille responsive des caractéristiques de Pong."],
"08-responsive-design":["Étape 8 — Adapter la fiche aux petits écrans","Reprenez les espacements, la position du badge et les dimensions des liens dans une media query mobile."],
"09-variables-transitions-animations":["Étape 9 — Respecter les préférences de mouvement","Conservez les transitions discrètes, mais réduisez les animations et le défilement fluide lorsque l'utilisateur le demande."],
"10-projet-final":["Étape 10 — Finaliser la fiche Pong","Ajoutez le pied de fiche et vérifiez que toutes les étapes précédentes reconstituent le fichier CSS final."]
};var project=projectSteps[root.getAttribute('data-chapter')];project[2]=d.solution;var fil=document.createElement('section');fil.className='callout projet';fil.innerHTML='<h2>Projet fil rouge — La fiche du jeu Pong</h2><p><strong>'+project[0]+'</strong></p><p>'+project[1]+'</p><p>Travaillez dans le dossier <code>fiche-jeu</code> créé pendant la formation HTML5. Faites évoluer la fiche Pong existante dans <code>index.html</code> et sa feuille <code>style.css</code> : ne repartez pas de zéro.</p><details><summary>Voir un exemple CSS pour cette étape</summary><pre><code>'+project[2]+'</code></pre></details><p class="projet-next">Cette étape ajoute une partie vérifiable à la feuille de style finale de la fiche Pong. Continuez au chapitre suivant pour compléter le même projet.</p></section>'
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
var initialHTML=htmlArea.value,initialCSS=cssArea.value;var draftKey='spriteworks-css-atelier:'+location.pathname+':'+chapterId+':pong-fiche-v11';var cssDraftKey=draftKey+':progression-cumulative-v11';try{var draft=JSON.parse(localStorage.getItem(draftKey)||'null');if(draft&&typeof draft.html==='string')htmlArea.value=draft.html;var cssDraft=localStorage.getItem(cssDraftKey);if(cssDraft!==null)cssArea.value=cssDraft;}catch(e){}function saveDraft(){try{localStorage.setItem(draftKey,JSON.stringify({html:htmlArea.value}));localStorage.setItem(cssDraftKey,cssArea.value);}catch(e){}}
function setTab(index){panels[0].classList.toggle('is-active',index===0);panels[1].classList.toggle('is-active',index===1);tabs[0].classList.toggle('is-active',index===0);tabs[1].classList.toggle('is-active',index===1);tabs[0].setAttribute('aria-pressed',String(index===0));tabs[1].setAttribute('aria-pressed',String(index===1));(index===0?htmlArea:cssArea).focus();}
tabs[0].addEventListener('click',function(){setTab(0);});tabs[1].addEventListener('click',function(){setTab(1);});
sizes[0].addEventListener('click',function(){frame.classList.remove('is-mobile');sizes[0].classList.add('is-active');sizes[1].classList.remove('is-active');});
sizes[1].addEventListener('click',function(){frame.classList.add('is-mobile');sizes[1].classList.add('is-active');sizes[0].classList.remove('is-active');});
function report(kind,message){var line=document.createElement('div');line.className='pg-line pg-'+kind;line.textContent=message;output.appendChild(line);}
function execute(){output.textContent='';var sourceHTML=htmlArea.value,sourceCSS=cssArea.value,parsed=new DOMParser().parseFromString(sourceHTML,'text/html'),cssOK=false,matched=false;
function collectRules(rules,result){Array.prototype.forEach.call(rules,function(rule){if(rule.cssRules){result.push('GROUP '+rule.conditionText);collectRules(rule.cssRules,result);result.push('END GROUP');return;}if(!rule.selectorText||!rule.style)return;var declarations=[];for(var i=0;i<rule.style.length;i++){var name=rule.style[i];declarations.push(name+':'+rule.style.getPropertyValue(name).trim()+(rule.style.getPropertyPriority(name)?' !'+rule.style.getPropertyPriority(name):''));}declarations.sort();var selectors=rule.selectorText.split(',').map(function(x){return x.trim();}).sort();result.push(selectors.join(',')+'{'+declarations.join(';')+'}');});}
try{var sheet=new CSSStyleSheet();sheet.replaceSync(sourceCSS);var expectedSheet=new CSSStyleSheet();expectedSheet.replaceSync(previousChapterCSS+'\n\n'+d.solution);var actualRules=[],expectedRules=[];collectRules(sheet.cssRules,actualRules);collectRules(expectedSheet.cssRules,expectedRules);cssOK=true;matched=JSON.stringify(actualRules)===JSON.stringify(expectedRules);}catch(e){report('error','✘ CSS invalide : '+(e.message||'vérifiez la syntaxe.'));}
try{var previewCSS=sourceCSS;var previewHTML=sourceHTML,styleTag='<style>'+previewCSS+'</style>',headEnd=previewHTML.toLowerCase().indexOf('</head>');if(headEnd!==-1)previewHTML=previewHTML.slice(0,headEnd)+styleTag+previewHTML.slice(headEnd);else previewHTML='<!doctype html><html lang="fr"><head><meta charset="utf-8">'+styleTag+'</head><body>'+parsed.body.innerHTML+'</body></html>';frame.srcdoc=previewHTML;}catch(e){report('error','Impossible de générer l’aperçu : '+e.message);}
var targetSelector=d.selector.replace(':hover','').replace(':focus-visible','').replace(':first-child','');var hasTarget=true;if(targetSelector){try{hasTarget=!!parsed.querySelector(targetSelector);}catch(e){hasTarget=false;}}
report(hasTarget?'info':'warn',hasTarget?'✔ La structure HTML contient la cible de cet exercice.':'⚠ Vérifiez la présence de la cible HTML : '+d.selector);
report(matched?'info':'error',matched?'✔ Toutes les règles CSS cumulées correspondent au résultat attendu.':'✘ Le CSS doit contenir exactement les acquis précédents et les règles de cette étape, sans règles manquantes ni ajoutées.');
report(cssOK?'info':'error',cssOK?'✔ La feuille CSS est syntaxiquement valide.':'✘ Corrigez les erreurs de syntaxe CSS.');
var success=cssOK&&matched&&hasTarget;report(success?'info':'system',success?'Exercice réussi : la fiche Pong est correctement mise en forme.':'Exercice non validé : corrigez la règle et relancez les tests.');
ex.dispatchEvent(new CustomEvent('spriteworks:exercise-run',{bubbles:true,detail:{passed:success?1:0,total:1,success:success}}));}
ex.querySelector('.pg-run').addEventListener('click',execute);
ex.querySelector('.pg-reset').addEventListener('click',function(){htmlArea.value=initialHTML;cssArea.value=initialCSS;try{localStorage.removeItem(draftKey);localStorage.removeItem(cssDraftKey);}catch(e){}frame.classList.remove('is-mobile');sizes[0].classList.add('is-active');sizes[1].classList.remove('is-active');execute();});
[htmlArea,cssArea].forEach(function(area){area.addEventListener('input',saveDraft);area.addEventListener('keydown',function(event){if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();execute();}if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();area.setRangeText('  ',area.selectionStart,area.selectionEnd,'end');}});});execute();
})();