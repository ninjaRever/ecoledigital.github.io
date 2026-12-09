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

## 6. Organiser les cours par cursus et par classe

- **`data/curriculum.json`** : l'arbre des cursus (Primaire CI→CM2, Collège 6e→3e, Lycée 2nde→Terminale avec séries, Technique par filière, Université par filière et année). Ajoutez une classe, une série ou une filière en ajoutant une ligne. `planned` liste des matières « bientôt » affichées en grisé.
- **`data/catalog.json`** : chaque cours porte un champ `where` qui dit où il apparaît, par exemple `"where":[{"cursus":"lycee","level":"tle","serie":"s1"}]` ou `[{"cursus":"universite","track":"ida","level":"l1"}]`. Sans `level` (ou `serie`), le cours est « commun à toutes les années » de la filière. Un cours peut avoir plusieurs entrées `where`.
- Les niveaux vides affichent « Les cours arrivent bientôt » avec un bouton **Demander ce cours** : les demandes arrivent dans vos messages (panneau d'administration), ce qui vous indique quels cours publier en premier.
- **Questions d'exercice** : le fichier `questions-ida.json` (fourni à part, à ne PAS mettre dans le dépôt car il contient les réponses) s'importe depuis l'administration > Questions > Importer (JSON).

## 7. Inscription, profils et données personnelles

- L'inscription demande : prénom, nom, nom affiché, email, mot de passe, **parcours** (cursus, filière, classe, série) et, en option, établissement et ville. Il faut accepter les conditions (`conditions.html`) et la politique de confidentialité (`confidentialite.html`) : **faites relire ces deux textes** avant publication.
- Public : nom affiché, avatar, bio, parcours, points, badges. Privé (vous + équipe) : nom complet, établissement, ville (table `profile_private`).
- Chacun modifie son profil depuis `profil.html` et peut supprimer son compte (Paramètres). L'administration > Membres montre le parcours, l'établissement et la ville de chaque inscrit.
- Après mise à jour, **rejouez `supabase/setup.sql`** (nouvelles colonnes et table `profile_private`, fonction `delete_account`).
