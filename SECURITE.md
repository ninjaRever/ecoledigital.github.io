# Sécurité — EcoleDigital

## Principe

Le site est statique : tout ce qui est visible dans le navigateur est public (y compris `config.js` et la clé `sb_publishable_…`). **La sécurité repose sur les règles de la base** (`supabase/setup.sql`, RLS). Le panneau d'administration n'est qu'une interface : même modifié, un navigateur ne peut rien faire que la base n'autorise (rôle `admins`, fonctions `admin_*`).

## Protections en place

- Accès admin : table `admins` (écriture impossible depuis le site), fonctions réservées, **journal** des validations/refus/accès accordés, déconnexion après 20 min d'inactivité.
- XP, niveaux, bonnes réponses : calculés par le serveur (plafonds journaliers) ; réponses de quiz jamais envoyées avec les questions.
- Paiements : un n° de transaction ne sert qu'une fois ; un statut ne se change que par l'admin ; les livres payants sont dans un bucket privé (liens signés 1 h).
- Forum : le nom d'auteur est imposé par le serveur ; modification limitée aux colonnes utiles ; plafonds d'envoi par utilisateur ; formulaires publics plafonnés (anti-inondation) + champ piège anti-robot.
- Navigateur : politique CSP (scripts limités aux fichiers du site et aux 2 bibliothèques exactes), contenu échappé à l'affichage, redirections de connexion validées, anti-intégration dans une iframe.

- Données personnelles : informations privées (nom complet, établissement, ville) dans une table séparée, lisible seulement par le titulaire et les administrateurs ; suppression du compte en un clic (fonction `delete_account`).

## Avant d'ouvrir au public

1. Exécuter `setup.sql` **avant** de publier le site.
2. Supabase > Authentication : email de confirmation actif + SMTP personnalisé ; longueur minimale du mot de passe 8 ; activer la protection contre les mots de passe compromis si votre offre le permet ; envisager un CAPTCHA.
3. Compte administrateur : mot de passe long et unique. Activez aussi la double authentification sur GitHub et sur votre compte Supabase, et protégez la branche `main`.
4. Si un mot de passe de base ou une clé secrète a été partagé : le changer (Project Settings > Database / API).

## Limites connues

- Les PDF des cours sont dans le dépôt public : la limite « visiteur » est une incitation, pas une protection.
- Les 2 bibliothèques externes (Supabase, PDF.js) sont figées à une version précise mais sans empreinte d'intégrité (SRI) ; l'auto-hébergement les supprimerait.
- GitHub Pages n'envoie pas d'en-têtes de sécurité personnalisés ; un CDN (ex. Cloudflare) devant le site permettrait de les ajouter.
- Un visiteur peut vérifier si un email est déjà inscrit à la newsletter ; les réponses d'un quiz peuvent être récupérées une par une (au prix de l'XP).
- Le montant d'un lien Wave est modifiable par l'acheteur : la vérification reste manuelle.

## En cas de compromission du compte admin

`delete from public.admins where user_id=…;` · Authentication > Users : déconnecter / changer le mot de passe · relire `admin_log` et `purchases`.
