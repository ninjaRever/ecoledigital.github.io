// Configuration publique du site. La clé "publishable" est faite pour être visible dans le navigateur :
// la sécurité repose sur les règles RLS de supabase/setup.sql. N'ajoutez JAMAIS ici de clé secrète / service_role ni de mot de passe de base.
window.CONFIG = {
  SUPABASE_URL: "https://rwrcqqsoudjdeawxboug.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_lu--FSV4T_ZLxsP3NY63TQ_HNnuFVce",
  WAVE_LINK: "https://pay.wave.com/m/M_sn_fh5G20GgEckc/c/sn/", // le montant (?amount=) est ajouté automatiquement selon le livre
  EMAIL_PAIEMENT: "",
  GUEST_MAX_DOCS: 3,
  SOCIAL: { facebook: "", instagram: "", tiktok: "", youtube: "", x: "" }, // collez ici vos liens complets (https://…) : les icônes du pied de page apparaissent automatiquement
};
