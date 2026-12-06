# EcoleDigitale — mise en production

## 1. Base de données (≈5 min)

1. Supabase > **SQL Editor** > New query > collez tout `supabase/setup.sql` > **Run** (rejouable sans risque).
2. **Authentication > URL Configuration** : _Site URL_ = l'adresse du site ; _Redirect URLs_ = `…/connexion.html` et `…/compte.html`.
3. **Emails** : le service d'envoi par défaut de Supabase est fortement limité. Configurez un SMTP personnalisé (Resend, Brevo…) ou désactivez « Confirm email ».
4. **Devenir administrateur** : créez votre compte sur le site, puis exécutez **une seule fois** dans le SQL Editor :

```sql
insert into public.admins(user_id) select id from auth.users where email='VOTRE_EMAIL';
```

## 2. Mise en ligne (GitHub Pages)

- Copiez ces fichiers à la racine du dépôt (gardez `image/`, `supports/`, `electro-meca/`). Supprimez les anciens `html/`, `css/`, `js/`, `default.css` et les `.html` de `electro-meca/cours/*/`. Settings > Pages > branche `main`, dossier `/`.
- Adresse supposée : `https://ecoledigital.github.io/` (voir `robots.txt`, `sitemap.xml`). Sinon, corrigez ces deux fichiers.
- **À chaque mise à jour, changez `VERSION` dans `sw.js`** pour renouveler le cache des visiteurs.

## 3. Administration (`admin.html`, lien « 🛠 Administration » en bas de page)

Tableau de bord · **Paiements** (valider / refuser, accorder un livre, journal) · **Livres** (ajout, prix, remise, envoi des PDF) · **Forum** (modération) · **Messages et newsletter** · **Questions** (ajout, import JSON) · **Membres**.

- Paiement Wave : comparez le montant reçu dans Wave Business avec le montant affiché avant de valider (l'acheteur peut modifier le montant du lien).
- Livres payants : bucket privé `books` ; livres gratuits, couvertures, aperçus : bucket public `library`. Taille maximale par fichier selon votre offre Supabase.
- Cours : `data/catalog.json` (les PDF restent dans le dépôt).

## 4. Sécurité

Lisez `SECURITE.md` (checklist avant ouverture, protections en place, limites connues). Ne mettez jamais dans le dépôt le mot de passe de la base, la chaîne `postgresql://…` ni une clé secrète / `service_role`.

## 5. Pied de page et « À propos »

- `apropos.html` : texte, équipe et témoignages à modifier directement dans le fichier (remplacez les témoignages par de vrais avis).
- Réseaux sociaux : renseignez vos liens dans `SOCIAL` de `assets/js/config.js` ; les boutons n'apparaissent que pour les liens renseignés.
