# Phase 2 — contrôles de sécurité des examens

Cette liste accompagne la migration `20261220110000_exam_input_validation_and_start_lock.sql`.
Elle doit être exécutée sur un environnement de préproduction avec des comptes de test distincts.

## Contrôles fonctionnels
- Un apprenant connecté peut démarrer ou reprendre une seule tentative active par formation.
- Deux démarrages simultanés du même compte et de la même formation ne créent pas deux tentatives.
- Les conditions de publication, disponibilité de la formation, complétion des chapitres et quota quotidien restent appliquées.
- Un administrateur conserve l'aperçu CSS non publié.

## Contrôles de soumission
- Une tentative d'un autre utilisateur reste inaccessible.
- Une tentative déjà remise ne peut pas être remise une seconde fois.
- Une liste de réponses de longueur incorrecte est rejetée, y compris après expiration.
- Un indice de réponse négatif autre que -1 pour l'examen général est rejeté.
- Un indice hors des options de la question est rejeté.
- L'examen CSS rejette les réponses QCM manquantes, hors plage, ou les réponses d'analyse vides / supérieures à 10 000 caractères.
- Le CSS supérieur à 50 000 caractères est rejeté.
- Une copie remise après le délai conserve le résultat expiré à zéro, sans contourner les validations de forme.

## Contrôles de droits
- Un utilisateur non administrateur ne peut ni consulter les copies CSS, ni les corriger, ni modifier la publication.
- Un utilisateur anonyme ne peut appeler aucune fonction de démarrage, sauvegarde, soumission, correction ou émission de certificat.
- La vérification publique de certificat ne retourne que les champs prévus pour la vérification publique.

## Après migration
- Vérifier les signatures RPC exposées dans Supabase.
- Faire un parcours complet de l'examen général et de l'examen CSS.
- Vérifier la reprise après rechargement, la sauvegarde automatique, le rendu et l'émission de certificat.
- Contrôler les logs Postgres pour les erreurs SQL, puis exécuter les tests négatifs ci-dessus.

Aucune migration n'est appliquée à la base de production par ce changement.
