// Styles : les tenues par occasion (fac, église, cérémonie, rendez-vous couple…), proposées par TonaBk et publiées par les membres.
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, Loader2, User, ArrowLeft } from "lucide-react";
import CarteStyle from "./CarteStyle";
import { appeler } from "../../lib/styles";

export default function ListeStyles() {
  const navigate = useNavigate();
  const { slug } = useParams();
  const [categories, setCategories] = useState([]);
  const [tri, setTri] = useState("recent");
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [aPlus, setAPlus] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => { appeler("/categories").then(setCategories).catch(() => {}); }, []);

  const charger = useCallback(async (p, reinit) => {
    setChargement(true); setErreur("");
    try {
      const q = new URLSearchParams({ tri, page: p });
      if (slug) q.set("categorie", slug);
      const r = await appeler(`/posts?${q}`);
      setPosts((l) => (reinit ? r.data : [...l, ...r.data]));
      setAPlus(r.aPlus); setPage(p);
    } catch (e) { setErreur(e.message); }
    setChargement(false);
  }, [tri, slug]);

  useEffect(() => { setPosts([]); charger(1, true); }, [charger]);

  const courante = categories.find((c) => c.slug === slug);
  const publier = () => navigate(`/styles/publier${slug ? `?c=${slug}` : ""}`);
  const chip = (actif) => `flex-shrink-0 text-xs font-bold px-3.5 py-2 rounded-full whitespace-nowrap ${actif ? "bg-white text-[#E0457B]" : "bg-white/20 text-white"}`;

  return (
    <div className="min-h-screen bg-[#F3F3F3]">
      <div className="bg-gradient-to-r from-[#F5720C] to-[#E0457B] px-4 pt-4 pb-3 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Link to="/"><ArrowLeft size={20} className="text-white" /></Link>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-extrabold text-white leading-tight truncate">{courante ? `${courante.emoji} ${courante.nom}` : "Styles"}</p>
            <p className="text-[11px] text-white/85">Comment s'habiller selon l'occasion</p>
          </div>
          <Link to="/styles/moi" aria-label="Mon espace" className="w-9 h-9 rounded-full bg-white/25 flex items-center justify-center"><User size={18} className="text-white" /></Link>
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link to="/styles" className={chip(!slug)}>Tous</Link>
          {categories.map((c) => <Link key={c.id} to={`/styles/c/${c.slug}`} className={chip(slug === c.slug)}>{c.emoji} {c.nom}</Link>)}
        </div>
      </div>

      <div className="flex gap-2 px-3 pt-3">
        {[["recent", "Récents"], ["populaire", "Populaires"]].map(([k, n]) => (
          <button key={k} onClick={() => setTri(k)} className={`text-xs font-bold px-3.5 py-1.5 rounded-full ${tri === k ? "bg-[#1B1B1B] text-white" : "bg-white text-gray-600"}`}>{n}</button>
        ))}
      </div>

      <div className="p-3 space-y-3 pb-28">
        {erreur && <p className="text-center text-sm text-red-600 py-6">{erreur}</p>}
        {!chargement && !erreur && posts.length === 0 && (
          <div className="text-center py-14 px-6">
            <p className="text-4xl mb-2">{courante?.emoji || "👗"}</p>
            <p className="text-sm font-bold text-[#1B1B1B]">Aucun style ici pour l'instant</p>
            <p className="text-xs text-gray-500 mt-1">Soyez le premier à montrer votre tenue !</p>
          </div>
        )}
        {posts.map((p) => <CarteStyle key={p.id} post={p} onSupprime={(id) => setPosts((l) => l.filter((x) => x.id !== id))} />)}
        {chargement && <div className="flex justify-center py-6"><Loader2 className="animate-spin text-[#F5720C]" /></div>}
        {!chargement && aPlus && <button onClick={() => charger(page + 1, false)} className="w-full text-sm font-bold text-[#F5720C] bg-white rounded-xl py-3">Voir plus</button>}
      </div>

      <button onClick={publier} className="fixed bottom-24 right-4 z-30 bg-gradient-to-r from-[#F5720C] to-[#E0457B] text-white font-extrabold text-sm rounded-full pl-4 pr-5 py-3 shadow-xl flex items-center gap-1.5">
        <Plus size={18} /> Montrer mon style
      </button>
    </div>
  );
}
