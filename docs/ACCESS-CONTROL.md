# LUMO SCHOOL — architecture hiérarchique et contrôle d'accès

## Autorité et organisation

Le **Fondateur** est l'autorité suprême de la plateforme LUMO SCHOOL. Son rôle `super_admin` est global et réservé à son compte par `auth.users.app_metadata.platform_role`, configuré par un processus administrateur de confiance. Il supervise les établissements, licences, abonnements, paramètres et responsables. Aucun compte créé depuis l'application ne peut s'attribuer ce rôle.

Dans chaque établissement, l'organisation peut être répartie en unités pédagogiques indépendantes :
- Primaire — Directeur de l'école primaire.
- Collège — Directeur général (DG) du collège.
- Lycée — Proviseur du lycée.
- Enseignement technique — Directeur de l'enseignement technique.
- Enseignement supérieur — Recteur.

Chaque unité peut aussi avoir un Directeur adjoint et un Secrétaire général. Les enseignants et comptables peuvent être rattachés à une unité. Les intitulés et unités activées sont configurables par établissement.

## Périmètres de responsabilité

| Fonction | Périmètre | Pouvoirs principaux | Limites |
|---|---|---|---|
| Fondateur | Toute la plateforme et tous les établissements | Contrôle global, licences, abonnements, paramètres, nomination/révocation des responsables | Compte privilégié non auto-attribuable |
| Administrateur d'établissement | Établissement entier | Gestion de la configuration locale et des adhésions de son établissement | Aucun contrôle des autres établissements ni des licences globales ; ne remplace pas les responsables pédagogiques des unités |
| Directeur primaire | Unité primaire | Élèves, classes, personnel, calendrier, résultats et rapports du primaire | Aucun accès de gestion aux unités collège/lycée |
| DG collège | Unité collège | Gestion pédagogique et administrative du collège | Aucun accès de gestion aux autres unités |
| Proviseur | Unité lycée | Gestion pédagogique et administrative du lycée | Aucun accès de gestion aux autres unités |
| Directeur technique / Recteur | Unité correspondante | Gestion de son unité | Aucun accès de gestion aux autres unités |
| Directeur adjoint | Unité affectée | Délégation opérationnelle selon permissions | Pas de privilèges de fondateur ni de gestion globale |
| Secrétaire général | Unité affectée | Suivi administratif et documents | Pas de gestion des licences ou des notes |
| Enseignant | Classes et matières affectées | Présences, devoirs, évaluations et notes selon affectations | Pas d'accès aux autres classes ou unités |
| Comptable | Périmètre financier affecté | Frais, paiements, reçus et rapports | Pas de gestion pédagogique |
| Élève / Parent | Données propres ou enfants liés | Consultation des informations autorisées | Aucune gestion administrative |

## Modèle technique

- `school_memberships` conserve l'adhésion au niveau de l'établissement et le rôle général (`school_admin`, enseignant, élève, parent ou comptable). Le rôle `school_admin` est distinct du Directeur du primaire.
- `school_units` représente les unités primaire, collège, lycée, technique ou supérieur.
- `school_unit_memberships` attribue un rôle à un utilisateur dans une unité précise.
- Les données métier doivent porter `school_id` et, lorsqu'elles sont propres à un niveau, `unit_id`.
- Les politiques PostgreSQL RLS constituent la véritable frontière de sécurité. Les permissions frontend ne servent qu'à adapter l'interface.
- Les unités et adhésions sont isolées par établissement grâce aux clés étrangères composites et aux politiques RLS.

## État de livraison et limites

La migration 0003 ajoute les tables des unités et des adhésions hiérarchiques ainsi que leurs politiques RLS. Le fichier frontend décrit les rôles et leurs permissions d'interface.

Cela ne signifie pas que toutes les interfaces d'administration, invitations, délégations, affectations, modules métier ou tests de sécurité sont terminés. Les responsables d'unité ne doivent pas encore administrer de vraies données scolaires tant que les tables métier n'appliquent pas toutes les politiques RLS basées sur l'unité et que les tests ne sont pas passés.

## Installation Supabase

Appliquer dans SQL Editor, dans cet ordre :
1. `supabase/migrations/0001_platform_foundation.sql`
2. `supabase/migrations/0002_role_scope_and_licenses.sql`
3. `supabase/migrations/0003_hierarchical_school_management.sql`

Créer ensuite le compte du Fondateur et faire définir son `app_metadata.platform_role = super_admin` par un processus administrateur de confiance. Ne jamais utiliser `user_metadata` pour attribuer le rôle fondateur.

Ne jamais exposer la clé `service_role` dans le navigateur, dans les variables `VITE_*` ou dans GitHub. Les paiements Stripe/Chariow restent reportés.
