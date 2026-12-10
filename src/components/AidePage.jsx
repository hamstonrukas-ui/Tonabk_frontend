
// Aide de la page en cours : bouton « ? » flottant toujours visible ; la carte s'ouvre aussi toute seule
// la première fois qu'on visite une page. Elle propose « Écouter » (audio) et « Voir la vidéo » (envoyées depuis l'admin).
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Volume2, VolumeX, Play, X, HelpCircle } from "lucide-react";
import { API_URL } from "../lib/api";
import { useCachedData } from "../lib/useCachedData";
import { AIDES, idAide, aideVue, marquerAideVue, guideVu } from "../lib/guide";

export default function AidePage() {
  const { pathname, search } = useLocation();
  const id = idAide(pathname, search);
  const [ouvert, setOuvert] = useState(false);
  const [lecture, setLecture] = useState(false);
  const [video, setVideo] = useState(null);
  const audio = useRef(null);
  const { data } = useCachedData("guide_audios", `${API_URL}/api/guide`);
  const { data: dv } = useCachedData("aide_videos", `${API_URL}/api/aide-videos`);
  const url = (id && data?.audios?.[id]) || null;
  const videos = id ? (dv?.videos || []).filter((v) => v.page_id === id) : [];

  const arreter = () => {
    if (audio.current) { audio.current.pause(); audio.current = null; }
    setLecture(false);
  };

  // À chaque changement de page : on ferme, et on ouvre seul la toute première fois
  useEffect(() => {
    arreter();
    setOuvert(false);
    setVideo(null);
    if (!id || aideVue(id) || !guideVu()) return; // le guide de bienvenue passe en premier
    const t = setTimeout(() => { setOuvert(true); marquerAideVue(id); }, 900);
    return () => clearTimeout(t);
  }, [id]);
  useEffect(() => arreter, []);
  // Ouverture à la demande (depuis un menu) : window.dispatchEvent(new Event("tonabk:aide"))
  useEffect(() => {
    const ouvrir = () => setOuvert(true);
    window.addEventListener("tonabk:aide", ouvrir);
    return () => window.removeEventListener("tonabk:aide", ouvrir);
  }, []);

  if (!id || !AIDES[id]) return null;

  const fermer = () => { arreter(); setOuvert(false); marquerAideVue(id); };
  const ecouter = () => {
    if (lecture) return arreter();
    const a = new Audio(url);
    audio.current = a;
    a.onended = () => setLecture(false);
    a.onerror = () => setLecture(false);
    a.play().then(() => setLecture(true)).catch(() => setLecture(false));
  };
  const voir = (v) => {
    arreter();
    setVideo(v);
    fetch(`${API_URL}/api/aide-videos/${v.id}/vue`, { method: "POST" }).catch(() => {});
  };

  return (
    <>
      {!ouvert && !video && (
        <button
          onClick={() => setOuvert(true)}
          aria-label="Aide"
          className="fixed left-3 bottom-24 z-40 flex items-center gap-1.5 bg-white text-[#F5720C] font-extrabold text-xs rounded-full pl-2.5 pr-3.5 py-2.5 shadow-lg border border-[#F5720C]/30 active:scale-95"
        >
          <HelpCircle size={18} /> {videos.length > 0 ? "Aide ▶" : "Aide"}
        </button>
      )}

      {ouvert && (
        <div className="fixed left-3 right-3 bottom-24 z-50 max-w-sm bg-white rounded-2xl shadow-xl border border-[#F5720C]/30 p-4">
          <p className="text-xs font-extrabold text-[#F5720C]">💡 Comment ça marche ici ?</p>
          <p className="text-[13px] text-gray-700 mt-1.5 leading-snug">{AIDES[id]}</p>
          {videos.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {videos.map((v) => (
                <button key={v.id} onClick={() => voir(v)} className="w-full flex items-center gap-2.5 bg-[#F5720C] text-white text-xs font-bold rounded-xl px-3 py-2.5 text-left">
                  <span className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center flex-shrink-0"><Play size={14} fill="white" /></span>
                  <span className="flex-1 min-w-0 truncate">Voir la vidéo : {v.titre}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 mt-3">
            {url && (
              <button onClick={ecouter} className="flex items-center gap-1.5 bg-[#FFF3E8] text-[#C9560A] text-xs font-bold rounded-full px-3.5 py-2">
                {lecture ? <VolumeX size={14} /> : <Volume2 size={14} />} {lecture ? "Arrêter" : "Écouter"}
              </button>
            )}
            <button onClick={fermer} className="ml-auto bg-gray-100 text-gray-700 text-xs font-extrabold rounded-full px-4 py-2">Fermer</button>
          </div>
        </div>
      )}

      {video && (
        <div className="fixed inset-0 z-[70] bg-black/95 flex flex-col">
          <div className="flex items-center gap-3 px-4 py-3">
            <p className="flex-1 text-white text-sm font-bold truncate">{video.titre}</p>
            <button onClick={() => setVideo(null)} aria-label="Fermer la vidéo" className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center"><X size={18} /></button>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-0">
            <video src={video.url} controls autoPlay playsInline className="max-w-full max-h-full" />
          </div>
          <p className="text-center text-white/60 text-[11px] pb-4">Touchez la croix pour revenir à la page</p>
        </div>
      )}
    </>
  );
}
