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
    if (Notification.permission !== "default") return;
    let testeur = false;
    try { testeur = localStorage.getItem("tonabk_testeur") === "1"; } catch {}
    let ignore = 0;
    try { ignore = Number(localStorage.getItem(CLE) || 0); } catch {}
    if (!testeur && Date.now() - ignore < 14 * 86400000) return;
    const t = setTimeout(() => setVisible(true), testeur ? 1500 : 15000);
    return () => clearTimeout(t);
  }, []);

  const activer = async () => {
    const r = await activerNotifications();
    if (r === "ok") { setEtat("ok"); setTimeout(() => setVisible(false), 2500); }
    else if (r === "refuse") ignorer();
    else setEtat("erreur");
  };
  const ignorer = () => {
    try { localStorage.setItem(CLE, String(Date.now())); } catch {}
    setVisible(false);
  };

  if (!visible) return null;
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
