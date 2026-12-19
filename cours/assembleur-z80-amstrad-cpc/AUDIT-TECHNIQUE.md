# Audit technique — Assembleur Z80 sur Amstrad CPC

Date : 19 décembre 2026  
Périmètre : dix chapitres publiés (chapitres 01 à 10), assembleur, cœur Z80, Worker et interface du simulateur.  
Hors périmètre : développement des cinq chapitres non publiés du module « Sprites et jeu ».

## Résumé

L'audit statique des dix chapitres et des composants du bac à sable a été effectué. Deux corrections techniques ont été apportées :

1. Le nombre d'états T annoncé pour la boucle 16 bits du chapitre 5 était erroné. Le total est **26 005 états T** : 10 pour `LD BC,1000`, 999 itérations avec saut pris à 26 états T, puis une dernière itération avec saut non pris à 21 états T.
2. Le vecteur firmware `&BB18` (`KM WAIT KEY`) était simulé comme une lecture immédiate qui renvoyait zéro si aucune touche n'était disponible. Le véritable firmware attend une touche, renvoie son code dans A et sort avec Carry à 1. Le Worker reproduit désormais ce contrat lorsque la file simulée contient une touche ; si elle est vide, il arrête proprement l'exécution avec un message explicite, car le bac à sable ne peut pas bloquer en attente d'une saisie réelle.

**Rectification d'un constat antérieur :** le tableau du chapitre 5 concernant `ADD HL,rr` était déjà correct. Cette instruction calcule H et C, remet N à zéro et préserve S, Z et P/V. Il ne fallait donc pas la corriger.

## Revue des dix chapitres

| Chapitre | Domaine vérifié | Conclusion |
|---|---|---|
| 01 — Binaire, hexadécimal, octets et mémoire | Bases numériques, plages 8/16 bits, little-endian, DEFB/DEFW, adresses | Cohérent. Les limites du bac à sable sont signalées. |
| 02 — Registres, LD et ADD | Registres, transferts, arithmétique 8 bits, paires de registres | Cohérent. La distinction entre dépassement 8 bits et retenue est expliquée. |
| 03 — Mémoire, (HL) et texte | Modes d'adressage, lecture/écriture indirecte, pointeur HL, TXT OUTPUT | Cohérent dans le sous-ensemble annoncé. Le firmware reste simulé. |
| 04 — Drapeaux et boucles | CP, JP/JR, conditions, DJNZ, boucles et sentinelles | Cohérent pour les usages 8 bits présentés. Le chapitre annonce volontairement une première sélection de drapeaux. |
| 05 — Arithmétique 16 bits | ADD/ADC/SBC HL, propagation de retenue, comparaison, compteurs | Tableau des drapeaux correct. Décompte de la boucle corrigé à 26 005 états T. |
| 06 — Logique et manipulation des bits | AND/OR/XOR, CPL, BIT/SET/RES, rotations et décalages | Cohérent avec les instructions documentées et le comportement du cœur examiné. |
| 07 — Pile, CALL et RET | SP, PUSH/POP, appels et conventions de sous-programmes | Modèle pédagogique cohérent. Le Worker initialise une pile et une adresse de retour synthétiques ; ce n'est pas le contexte d'appel BASIC réel. |
| 08 — Firmware, texte et clavier | Jumpblock, TXT OUTPUT, KM WAIT CHAR, KM READ CHAR, saisie | Correction de KM WAIT KEY (&BB18) intégrée au Worker, à l'interface et au cours. Le modèle de touches reste une file de caractères simulés. |
| 09 — Appeler depuis BASIC | CALL, placement mémoire, chargement et échange de données | Parcours cohérent. Le listing BASIC généré par le playground est une aide de démonstration, pas l'exécution d'un interpréteur BASIC CPC. |
| 10 — Écran, modes et palette | Modes 0/1/2, palette, mémoire vidéo, entrelacement vertical et pixels | Formules et correspondances des modes cohérentes avec le modèle CPC présenté. L'affichage est une visualisation logicielle, pas une émulation du Gate Array/CRTC. |

## Simulateur : limites à conserver visibles

Le bac à sable est un **simulateur pédagogique d'un sous-ensemble Z80**, pas un émulateur complet CPC.

- Le cœur annonce les instructions et préfixes pris en charge ; les formes non documentées doivent rester signalées comme non gérées.
- Les cycles sont comptés sans contention mémoire. Les routines firmware sont traitées comme des hooks atomiques ; leurs durées réelles ne sont pas reproduites fidèlement.
- Le Worker fournit un environnement mémoire, une pile, une sortie texte, une file de touches et une mémoire vidéo simplifiée.
- La simulation du clavier ne reproduit pas le balayage matériel, les touches d'expansion ni toutes les fonctions du Key Manager.
- La simulation écran ne reproduit pas la synchronisation vidéo, les timings du Gate Array/CRTC ni les effets matériels.
- Les registres et l'état initial sont définis artificiellement par le simulateur ; ils ne représentent pas des valeurs garanties à la mise sous tension d'un vrai Z80/CPC.

Ces limites ne rendent pas le cours invalide : elles doivent simplement rester explicites chaque fois qu'un exemple est présenté comme transposable sur machine réelle.

## Modifications effectuées

- `cours/assembleur-z80-amstrad-cpc/chapitres/05-arithmetique-16-bits.html` : correction du décompte de la boucle.
- `cours/assembleur-z80-amstrad-cpc/chapitres/08-firmware-texte-clavier.html` : ajout du contrat de KM WAIT KEY et d'un exemple exécutable.
- `js/z80/z80-worker.js` : KM WAIT KEY consomme une touche simulée, place son code dans A et met Carry à 1 ; file vide = arrêt explicite.
- `js/z80/z80-playground.js` : description de la routine alignée sur son contrat.

## Vérifications et réserves

- Relecture statique des dix pages et des composants `z80-asm.js`, `z80-core.js`, `z80-worker.js` et `z80-playground.js`.
- Comptage structurel des exercices obligatoires : 27 au total sur les dix chapitres.
- Les quiz de chaque chapitre comportent neuf questions dans le balisage ; le mécanisme de tirage peut en présenter un sous-ensemble.
- Le présent audit n'affirme pas avoir exécuté les 27 exercices dans un navigateur ni effectué une comparaison exhaustive sur WinAPE ou sur un Amstrad CPC réel. Ces tests de non-régression sur navigateur et émulateur restent à réaliser avant de qualifier la compatibilité matérielle de certifiée.

Aucun chapitre du module « Sprites et jeu » non publié n'a été créé ou modifié.
