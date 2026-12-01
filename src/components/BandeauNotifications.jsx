import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { activerNotifications, pushDispo, synchroniserAbonnement } from "../lib/notifications";

const CLE = "tonabk_notif_ignore";

export default function BandeauNotifications() {
  const [visible, setVisible] = useState(false);
  const [etat, setEtat] = useState("");

  useEffect(() => {
    if (!pushDispo()) return;
    if (Notification.permission === "granted") { synchroniserAbonnement(); return; }
    // Notifications bloquées : le navigateur ne permet plus de redemander, mais on explique comment les réactiver
    if (Notification.permission === "denied") {
      try { if (sessionStorage.getItem(CLE)) return; } catch {}
      const t2 = setTimeout(() => { setEtat("bloque"); setVisible(true); }, 4000);
      return () => clearTimeout(t2);
    }
    if (Notification.permission !== "default") return;
    // Proposé à CHAQUE ouverture tant que l'utilisateur n'a pas accepté (la fermeture ne vaut que pour la session en cours)
    try { if (sessionStorage.getItem(CLE)) return; } catch {}
    const t = setTimeout(() => setVisible(true), 2000);
    return () => clearTimeout(t);
  }, []);

  const activer = async () => {
    const r = await activerNotifications();
    if (r === "ok") { setEtat("ok"); setTimeout(() => setVisible(false), 2500); }
    else if (r === "refuse") ignorer();
    else setEtat("erreur");
  };
  const ignorer = () => {
    try { sessionStorage.setItem(CLE, "1"); } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  if (etat === "bloque") {
    return (
      <div className="fixed bottom-20 left-3 right-3 z-40 max-w-md mx-auto bg-[#1B1B1B] rounded-xl p-3 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#F5720C] flex items-center justify-center flex-shrink-0">
            <Bell size={18} className="text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white">Les notifications sont bloquées</p>
            <p className="text-[11px] text-gray-300 mt-0.5">
              Pour recevoir les soldes et nouveautés : touchez le cadenas à côté de l'adresse du site, puis « Autorisations » ou « Paramètres du site » → « Notifications » → « Autoriser ». Revenez ensuite sur TonaBk.
            </p>
          </div>
          <button onClick={ignorer} className="text-gray-400 flex-shrink-0"><X size={16} /></button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 max-w-md mx-auto bg-[#1B1B1B] rounded-xl p-3 flex items-center gap-3 shadow-lg">
      <div className="w-10 h-10 rounded-lg bg-[#F5720C] flex items-center justify-center flex-shrink-0">
        <Bell size={18} className="text-white" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-bold text-white">{etat === "ok" ? "Notifications activées ✓" : "Ne ratez aucune bonne affaire"}</p>
        <p className="text-[11px] text-gray-300">
          {etat === "erreur" ? "Impossible pour le moment, réessayez plus tard." : "Soldes, nouveautés et offres TonaBk sur votre téléphone."}
        </p>
      </div>
      {etat !== "ok" && (
        <>
          <button onClick={activer} className="bg-[#F5720C] text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex-shrink-0">Activer</button>
          <button onClick={ignorer} className="text-gray-400 flex-shrink-0"><X size={16} /></button>
        </>
      )}
    </div>
  );
}
