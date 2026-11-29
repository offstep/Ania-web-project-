# LURANIA
Your skin. Your ritual. Your glow.

Front React (Vite) de la plateforme LURANIA : Home, Discover, Routine Builder, Shop, Digital Corner et My Glow.

## Lancer en local
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Backend Supabase
Le schéma initial est dans `supabase/schema.sql`. Il est prévu pour un projet Supabase dédié à LURANIA.

1. Créer le projet Supabase LURANIA.
2. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` dans les variables d'environnement.
3. Exécuter `supabase/schema.sql` dans le SQL Editor du projet.
4. Dans Authentication > URL Configuration, ajouter les URL locales et de production.
5. Activer les fournisseurs Google et Apple uniquement après avoir configuré leurs identifiants OAuth.
6. Attribuer le rôle admin depuis les claims `app_metadata.role = admin` via un environnement de confiance. Ne jamais utiliser `user_metadata` pour autoriser un administrateur.

Le schéma active RLS sur toutes les tables exposées, isole les données clients et crée les buckets Storage. Les tables catalogue sont en lecture publique uniquement pour les contenus actifs/publiés. Les commandes doivent être créées côté serveur après confirmation du paiement par le prestataire : aucune clé secrète n'est utilisée dans le navigateur.

## État actuel
- Auth email/mot de passe, lien magique, réinitialisation et OAuth Google/Apple : intégrés côté client, à activer/configurer dans Supabase.
- Newsletter : insertion avec consentement.
- Schéma DB/RLS/Storage : préparé, à appliquer sur le nouveau projet.
- Catalogue, routines, favoris, commandes et paiement : connexion et flux métier à terminer.
- Les produits et articles visibles dans l'interface sont encore des données de démonstration.

## Déployer
Importer le dépôt sur Vercel ou Netlify (framework : Vite, build : `npm run build`, dossier : `dist`).
