// Envoi des vidéos vers Supabase Storage (directement depuis le téléphone) + outils sur les vidéos
import { supabase } from "./supabaseClient";
import { API_URL } from "./api";

export const VIDEO_TAILLE_MAX = 40 * 1024 * 1024;
export const VIDEO_DUREE_MAX = 30; // secondes

const entetes = (session) => ({ Authorization: `Bearer ${session.access_token}` });

// Envoie la vidéo et retourne son adresse publique
export async function televerserVideo({ session, boutiqueId, blob }) {
  const type = (blob.type || "video/mp4").split(";")[0];
  const r = await fetch(`${API_URL}/api/studio/video/url-envoi`, {
    method: "POST",
    headers: { ...entetes(session), "Content-Type": "application/json" },
    body: JSON.stringify({ boutique_id: boutiqueId, type, taille: blob.size }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Impossible de préparer l'envoi de la vidéo");
  const { error } = await supabase.storage.from("videos-pub").uploadToSignedUrl(d.chemin, d.token, new Blob([blob], { type }), { contentType: type });
  if (error) throw new Error("Échec de l'envoi de la vidéo. Vérifiez votre connexion et réessayez.");
  return d.url_publique;
}

// Envoie une image (miniature de la vidéo) dans le stockage des nouveautés et retourne son adresse
export async function televerserMiniature({ session, blob }) {
  const f = new FormData();
  f.append("photo", new File([blob], "miniature.jpg", { type: "image/jpeg" }));
  const r = await fetch(`${API_URL}/api/upload/photo-nouveaute`, { method: "POST", headers: entetes(session), body: f });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Échec de l'envoi de la miniature");
  return d.url;
}

// Durée et image de couverture d'une vidéo choisie sur le téléphone
export function lireVideo(fichier) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const v = document.createElement("video");
    v.preload = "metadata"; v.muted = true; v.playsInline = true;
    const fin = (err, val) => { URL.revokeObjectURL(url); err ? reject(err) : resolve(val); };
    v.onerror = () => fin(new Error("Vidéo illisible sur cet appareil"));
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); };
    v.onseeked = () => {
      try {
        const r = Math.min(1, 1000 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * r); c.height = Math.round(v.videoHeight * r);
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
        c.toBlob((b) => fin(b ? null : new Error("Image de couverture impossible"), { duree: v.duration, miniature: b }), "image/jpeg", 0.85);
      } catch (e) { fin(e); }
    };
    v.src = url;
  });
}
