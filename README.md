# LUMO SCHOOL

Plateforme SaaS de gestion scolaire multi-établissements, prévue en français, anglais et arabe.

## État du projet

Le dépôt contient actuellement un prototype frontend et une première fondation technique Supabase sur la branche `feat/platform-foundation`.

- Client Supabase initialisé via variables d'environnement.
- Schéma multi-écoles : profils, établissements, adhésions, abonnements, élèves, liens parents et affectations enseignants.
- Permissions par rôle avec RLS; un enseignant ne lit que les élèves de ses classes affectées.
- Codes de licence à usage unique, durées de 3, 6 ou 9 mois; seul le hash est conservé.
- Politiques RLS de base pour isoler les établissements.
- Durées de licence prévues : 3, 6 et 9 mois.
- Les paiements électroniques (Stripe / Chariow) sont volontairement reportés.

## Développement

```bash
npm install
npm run dev
npm run build
```

## Configuration Supabase

Voir [docs/FOUNDATION.md](docs/FOUNDATION.md) et appliquer la migration `supabase/migrations/0001_platform_foundation.sql` depuis le SQL Editor de Supabase.

Copier `.env.example` vers `.env.local` pour le développement local, puis renseigner :
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Ne jamais exposer une clé `service_role` dans le navigateur ou dans une variable `VITE_`.

## Sécurité et limites

Cette livraison n'est pas une version de production. L'interface actuelle utilise encore des données de démonstration dans le navigateur. Les écrans de connexion, le parcours d'inscription d'une école, les écrans de connexion et d'administration, les invitations contrôlées, les modules scolaires et les tests complets restent à développer et tester. Ne pas saisir de données scolaires réelles avant validation complète de l'authentification, de la séparation multi-tenant et des règles RLS.
