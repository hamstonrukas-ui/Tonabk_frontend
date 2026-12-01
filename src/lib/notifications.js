import { API_URL } from "./api";

// URL ?testeur=1 : cet appareil recevra aussi les messages de test envoyés depuis l'admin
try { if (new URLSearchParams(location.search).get("testeur") === "1") localStorage.setItem("tonabk_testeur", "1"); } catch {}
const estTesteur = () => { try { return localStorage.getItem("tonabk_testeur") === "1"; } catch { return false; } };

export const pushDispo = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function cleEnOctets(b64) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function enregistrer(sub) {
  await fetch(`${API_URL}/api/notifications/abonner`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscription: sub.toJSON(), testeur: estTesteur() }),
  });
}

// Demande la permission puis abonne l'appareil. Retourne "ok" | "refuse" | "indisponible" | "erreur"
export async function activerNotifications() {
  if (!pushDispo()) return "indisponible";
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return "refuse";
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const r = await fetch(`${API_URL}/api/notifications/cle`);
      if (!r.ok) return "erreur";
      const { cle } = await r.json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleEnOctets(cle) });
    }
    await enregistrer(sub);
    return "ok";
  } catch {
    return "erreur";
  }
}

// Déjà autorisé : on rafraîchit discrètement l'abonnement côté serveur (une fois par semaine)
export async function synchroniserAbonnement() {
  if (!pushDispo() || Notification.permission !== "granted") return;
  try {
    const derniere = Number(localStorage.getItem("tonabk_push_sync") || 0);
    if (Date.now() - derniere < 7 * 86400000) return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) { await enregistrer(sub); localStorage.setItem("tonabk_push_sync", String(Date.now())); }
  } catch {}
}
