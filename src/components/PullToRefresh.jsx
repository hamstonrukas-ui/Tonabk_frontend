// Actualisation par glissement : on tire la page vers le bas quand on est tout en haut.
// Remplace le bouton orange « actualiser ».
import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";

const SEUIL = 60;

export default function PullToRefresh() {
  const [dist, setDist] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const debut = useRef(null);
  const distRef = useRef(0);

  useEffect(() => {
    // empêche le rechargement complet du navigateur : c'est notre actualisation qui prend le relais
    const ancien = document.body.style.overscrollBehaviorY;
    document.body.style.overscrollBehaviorY = "contain";

    const actualiser = () => {
      window.dispatchEvent(new Event("tonabk:revalidate"));
      // cherche aussi une nouvelle version de l'application : si elle existe, elle s'installe toute seule
      navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
      setEnCours(true);
      setTimeout(() => setEnCours(false), 1100);
    };

    const surDebut = (e) => {
      debut.current = null;
      if (window.scrollY > 0) return;
      if (e.target.closest?.(".fixed, [data-no-ptr]")) return; // plein écran (menu, TikTok, nouveautés...)
      debut.current = e.touches[0].clientY;
    };
    const surMouvement = (e) => {
      if (debut.current === null) return;
      const dy = e.touches[0].clientY - debut.current;
      if (dy <= 0 || window.scrollY > 0) { distRef.current = 0; setDist(0); return; }
      distRef.current = Math.min(90, dy * 0.5);
      setDist(distRef.current);
    };
    const surFin = () => {
      if (debut.current !== null && distRef.current >= SEUIL) actualiser();
      debut.current = null;
      distRef.current = 0;
      setDist(0);
    };

    window.addEventListener("touchstart", surDebut, { passive: true });
    window.addEventListener("touchmove", surMouvement, { passive: true });
    window.addEventListener("touchend", surFin, { passive: true });
    window.addEventListener("touchcancel", surFin, { passive: true });
    return () => {
      document.body.style.overscrollBehaviorY = ancien;
      window.removeEventListener("touchstart", surDebut);
      window.removeEventListener("touchmove", surMouvement);
      window.removeEventListener("touchend", surFin);
      window.removeEventListener("touchcancel", surFin);
    };
  }, []);

  if (dist === 0 && !enCours) return null;
  const visible = enCours ? 56 : dist;
  return (
    <div className="fixed left-0 right-0 top-0 z-[60] flex justify-center pointer-events-none" style={{ transform: `translateY(${Math.max(8, visible - 28)}px)` }}>
      <div className="w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center">
        <RotateCw size={18} className={`text-[#F5720C] ${enCours ? "animate-spin" : ""}`} style={enCours ? undefined : { transform: `rotate(${dist * 4}deg)` }} />
      </div>
    </div>
  );
}
