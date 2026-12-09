import { supabase } from "./supabaseClient";
import { API_URL, SITE_URL } from "./api";

// Crée en silence un compte « visiteur » la première fois qu'il publie, aime ou commente.
// La session reste dans le téléphone : à son retour, on le reconnaît et on retrouve ses styles.
export async function assurerCompte() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return session;
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data?.session) {
    console.error("Compte automatique :", error);
    throw new Error("Impossible de créer votre espace pour l'instant. Réessayez dans un moment.");
  }
  return data.session;
}

// compte:true = action qui demande un compte (le crée au besoin) ; sinon la lecture reste publique
export async function appeler(chemin, { method = "GET", body, formData, compte = false } = {}) {
  let session = null;
  if (compte) session = await assurerCompte();
  else ({ data: { session } } = await supabase.auth.getSession());
  const entetes = {};
  if (session) entetes.Authorization = `Bearer ${session.access_token}`;
  if (body) entetes["Content-Type"] = "application/json";
  const res = await fetch(`${API_URL}/api/styles${chemin}`, {
    method, headers: entetes, body: formData || (body ? JSON.stringify(body) : undefined),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || "Une erreur est survenue"), { status: res.status });
  return json;
}

export function ilYa(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export async function partagerStyle(post) {
  const url = `${SITE_URL}/styles/post/${post.id}`;
  const texte = `Regarde ce style sur TonaBk 👗🔥`;
  try { if (navigator.share) return await navigator.share({ title: "Style — TonaBk", text: texte, url }); } catch { return; }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texte}\n${url}`)}`, "_blank");
}

export const formaterPrix = (p, d) => (p == null ? "" : `${Number(p).toLocaleString("fr-FR")} ${d || "USD"}`);
export const STATUTS = {
  en_attente: ["En attente de validation", "bg-amber-100 text-amber-800"],
  actif: ["Publié", "bg-green-100 text-green-800"],
  refuse: ["Refusé", "bg-red-100 text-red-700"],
  signale: ["En vérification", "bg-amber-100 text-amber-800"],
  masque: ["Masqué", "bg-gray-200 text-gray-700"],
};
