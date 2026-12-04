# LUMO SCHOOL

Plateforme SaaS de gestion scolaire multi-établissements, prévue en français, anglais et arabe.

## Gouvernance

Le Fondateur détient l'autorité globale sur la plateforme. Dans chaque établissement, les unités peuvent être organisées par niveau : Directeur du primaire, DG du collège, Proviseur du lycée, Directeur de l'enseignement technique ou Recteur du supérieur. Les unités peuvent avoir un Directeur adjoint, un Secrétaire général, des enseignants et un comptable affectés.

La hiérarchie est modélisée avec `school_units` et `school_unit_memberships`. Les droits effectifs doivent être appliqués par les politiques PostgreSQL RLS, pas uniquement par l'interface.

## État du projet

La branche `feat/platform-foundation` contient :
- Le socle multi-écoles Supabase et les rôles de base.
- Les codes de licence à usage unique de 3, 6 ou 9 mois.
- Les périmètres parents/enfants et affectations enseignants.
- La fondation hiérarchique des unités pédagogiques (primaire, collège, lycée, technique, supérieur).
- Les permissions frontend pour Fondateur, directions de niveau, adjoints, secrétariat, enseignants, élèves, parents et comptables.

Les paiements électroniques Stripe / Chariow sont volontairement reportés.

## Développement

```bash
npm install
npm run dev
npm run build
```

## Configuration Supabase

Appliquer les migrations dans l'ordre :
1. `supabase/migrations/0001_platform_foundation.sql`
2. `supabase/migrations/0002_role_scope_and_licenses.sql`
3. `supabase/migrations/0003_hierarchical_school_management.sql`

Configurer `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans l'environnement. Ne jamais exposer une clé `service_role` dans le navigateur ou dans une variable `VITE_`.

## Sécurité et limites

Cette livraison reste une fondation technique et non une version prête pour les données réelles. Les écrans complets de connexion, invitations, affectation des responsables, tableaux de bord, modules métier, politiques RLS par unité et tests de sécurité doivent encore être développés et validés. Les migrations Supabase ne sont pas appliquées automatiquement par le déploiement Vercel.
