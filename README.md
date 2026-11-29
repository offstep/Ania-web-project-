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

Le projet Supabase LURANIA est créé et le schéma initial est appliqué.
1. Les identifiants publics du projet sont injectés au build GitHub Pages ; en local, renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Dans Authentication > URL Configuration, ajouter `https://offstep.github.io/Ania-web-project-/` à Site URL et Redirect URLs, ainsi que l'URL locale.
3. Activer Google et Apple uniquement après configuration de leurs identifiants OAuth.
4. Attribuer le rôle admin depuis `app_metadata.role = admin` via un environnement de confiance. Ne jamais utiliser `user_metadata` pour autoriser un administrateur.

Le schéma active RLS sur toutes les tables exposées, isole les données clients et crée les buckets Storage. Les tables catalogue sont en lecture publique uniquement pour les contenus actifs/publiés. Les commandes doivent être créées côté serveur après confirmation du paiement par le prestataire : aucune clé secrète n'est utilisée dans le navigateur.

## État actuel
- Auth email/mot de passe, lien magique, réinitialisation et OAuth Google/Apple : intégrés côté client, à activer/configurer dans Supabase.
- Newsletter : insertion avec consentement.
- Schéma DB/RLS/Storage : appliqué et vérifié sur le projet Supabase LURANIA.
- Catalogue produits : lecture des produits actifs depuis Supabase, avec repli sur les données de démonstration si le catalogue est vide.
- Favoris : lecture et synchronisation avec Supabase pour les utilisateurs connectés.
- Articles, routines et journal quotidien : encore partiellement en démonstration / état local.
- Commandes et paiement : non activés ; le bouton Checkout ne crée aucune commande et aucun paiement n'est encaissé.

## Déploiement
Le workflow `.github/workflows/deploy.yml` construit l'application et la publie automatiquement sur GitHub Pages à chaque push sur `main`.
URL prévue : https://offstep.github.io/Ania-web-project-/

Dans Settings > Pages, choisir **GitHub Actions** comme source de publication. Le build injecte uniquement la clé Supabase publishable (publique) et l'URL du projet ; aucune clé secrète/service_role n'est envoyée au navigateur.
