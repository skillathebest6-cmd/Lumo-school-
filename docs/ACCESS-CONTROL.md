# LUMO SCHOOL — foundation technique

## Architecture et règles d'accès

LUMO SCHOOL est un SaaS multi-écoles. Chaque donnée métier porte un `school_id`. Les règles Row Level Security (RLS) de PostgreSQL sont obligatoires : masquer un bouton dans l'interface ne constitue jamais une autorisation.

### Rôles et limites

| Rôle | Accès autorisé | Limites |
|---|---|---|
| Super Admin plateforme | Toutes les écoles, statuts, licences et abonnements; émission/révocation de codes | Compte réservé à l'exploitant de la plateforme; aucun accès par simple inscription |
| Directeur | Espace de son école; élèves, personnel, classes, matières, emplois du temps, paramètres et rapports | Ne voit/modifie aucune autre école; ne peut pas émettre de licences plateforme |
| Enseignant | Ses classes/matières affectées; présence, devoirs, évaluations et notes selon affectations | Pas de gestion des licences, finances globales, ni des autres écoles |
| Élève | Son profil, emploi du temps, devoirs, résultats et annonces publiées | Lecture de ses propres informations; aucune modification des notes ou données administratives |
| Parent | Enfants explicitement reliés à son compte; absences, résultats, annonces et reçus publiés | Ne voit aucun autre élève; ne modifie pas les dossiers ou notes |
| Comptable | Frais, encaissements, reçus, soldes et rapports financiers de son école | Pas d'accès aux paramètres plateforme, licences ou notes pédagogiques |

Les rôles sont attribués dans `school_memberships`, école par école. Une personne peut avoir des rôles différents dans deux écoles distinctes, sans jamais franchir leurs frontières de données.

## Parcours d'accès

1. Le Super Admin se connecte avec son compte. Son rôle plateforme doit être défini par un administrateur de confiance dans `auth.users.app_metadata` (`platform_role: super_admin`); aucun utilisateur ne peut se l'attribuer depuis son profil.
2. Le Super Admin génère un code de 3, 6 ou 9 mois via la fonction sécurisée `issue_license_code`. Le code en clair n'est retourné qu'une fois; seul son hash est conservé.
3. Le responsable crée un compte puis soumet le code, le nom et le slug de son école via `redeem_license`. Le code est verrouillé et consommé une seule fois; le compte devient Directeur de cette école.
4. Après connexion, l'application charge les adhésions du compte et n'affiche que les espaces autorisés.
5. Les rôles des membres sont stockés par école dans `school_memberships`. L'écran d'invitation et l'attribution contrôlée des rôles sont encore à développer; aucun formulaire public ne doit permettre de choisir son propre rôle.

## État de cette livraison

Ces migrations posent le socle des profils, écoles, adhésions, rôles, licences, abonnements, liens parents-élèves et affectations enseignants. Les politiques RLS sont actives; les enseignants ne peuvent lire que les élèves des classes qui leur sont affectées. Les modules métier (notes, présence, paiements scolaires, messagerie, etc.), les invitations contrôlées, les interfaces de connexion/administration et les tests de sécurité restent à construire.

## Installation Supabase

1. Dans Supabase, ouvrir **SQL Editor** puis **New query**.
2. Exécuter dans l'ordre `supabase/migrations/0001_platform_foundation.sql`, puis `supabase/migrations/0002_role_scope_and_licenses.sql`.
3. Créer ton compte propriétaire dans Authentication.
4. Faire définir `app_metadata.platform_role = super_admin` pour ton utilisateur par un processus administrateur de confiance. Ne pas modifier `user_metadata` pour ce rôle.
5. Ne jamais mettre la clé `service_role` dans le navigateur ni dans GitHub.

## Variables d'environnement

Copier `.env.example` vers `.env.local` en local. Dans Vercel, ajouter les variables dans Project → Settings → Environment Variables. Les valeurs réelles ne doivent pas être publiées dans le dépôt.

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Le paiement Stripe/Chariow n'est volontairement pas inclus dans cette phase.
