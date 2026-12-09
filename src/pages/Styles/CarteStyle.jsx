// Une publication « Style » : médias, j'aime, commentaires, partage, articles TonaBk identifiés.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Share2, MoreHorizontal, X, MapPin, Tag, BadgeCheck } from "lucide-react";
import AvatarMembre from "../../components/AvatarMembre";
import { appeler, ilYa, partagerStyle, formaterPrix, STATUTS } from "../../lib/styles";

const MOTIFS = ["Contenu inapproprié ou choquant", "Spam ou faux compte", "Harcèlement ou moquerie", "Vente interdite ou arnaque", "Autre"];

export default function CarteStyle({ post: initial, onSupprime, detail = false }) {
  const navigate = useNavigate();
  const [post, setPost] = useState(initial);
  const [menu, setMenu] = useState(false);
  const [signalement, setSignalement] = useState(false);
  const [message, setMessage] = useState("");
  const prevenir = (t) => { setMessage(t); setTimeout(() => setMessage(""), 2800); };

  const aimer = async () => {
    const avant = post;
    setPost({ ...post, aime: !post.aime, likes_count: post.likes_count + (post.aime ? -1 : 1) });
    try {
      const r = await appeler(`/posts/${post.id}/like`, { method: "POST", compte: true });
      setPost((p) => ({ ...p, aime: r.aime, likes_count: r.likes }));
    } catch (e) { setPost(avant); prevenir(e.message); }
  };

  const supprimer = async () => {
    if (!window.confirm("Supprimer cette publication ?")) return;
    try { await appeler(`/posts/${post.id}`, { method: "DELETE", compte: true }); onSupprime?.(post.id); if (detail) navigate("/styles"); } catch (e) { prevenir(e.message); }
  };
  const signaler = async (motif) => {
    setSignalement(false); setMenu(false);
    try { await appeler("/signaler", { method: "POST", body: { style_id: post.id, motif }, compte: true }); prevenir("Merci, nous allons examiner cette publication"); }
    catch (e) { prevenir(e.message); }
  };
  const bloquer = async () => {
    if (!window.confirm(`Bloquer @${post.auteur.pseudo} ? Vous ne verrez plus ses publications.`)) return;
    try { await appeler(`/bloquer/${post.user_id}`, { method: "POST", compte: true }); onSupprime?.(post.id); if (detail) navigate("/styles"); } catch (e) { prevenir(e.message); }
  };

  const statut = STATUTS[post.statut];
  return (
    <article className="bg-white rounded-2xl overflow-hidden shadow-sm relative">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <AvatarMembre profil={post.auteur} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#1B1B1B] truncate flex items-center gap-1">
            {post.auteur.officiel ? "TonaBk" : `@${post.auteur.pseudo}`}
            {post.auteur.officiel && <BadgeCheck size={14} className="text-[#F5720C]" />}
          </p>
          <p className="text-[10px] text-gray-400">{ilYa(post.created_at)}{post.categorie && ` · ${post.categorie.emoji} ${post.categorie.nom}`}</p>
        </div>
        <button onClick={() => setMenu(true)} aria-label="Plus d'options" className="p-1 text-gray-500"><MoreHorizontal size={20} /></button>
      </div>

      {post.statut !== "actif" && statut && (
        <p className={`mx-3 mb-2 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 ${statut[1]}`}>
          {statut[0]}{post.statut === "refuse" && post.refus_motif ? ` : ${post.refus_motif}` : ""}
        </p>
      )}

      <div className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-black">
        {post.medias.map((m, i) => (
          <div key={i} className="snap-center flex-shrink-0 w-full aspect-[4/5] bg-black flex items-center justify-center">
            {m.type === "video" ? (
              <video src={m.url} controls playsInline preload="metadata" className="w-full h-full object-contain" />
            ) : (
              <img src={m.url} alt="" loading="lazy" className="w-full h-full object-cover" onDoubleClick={() => !post.aime && aimer()} />
            )}
          </div>
        ))}
      </div>
      {post.medias.length > 1 && <p className="text-center text-[10px] text-gray-400 pt-1.5">{post.medias.length} médias — faites glisser →</p>}

      <div className="flex items-center gap-4 px-3 pt-2.5">
        <button onClick={aimer} className="flex items-center gap-1.5 text-sm font-bold text-[#1B1B1B]">
          <Heart size={22} className={post.aime ? "fill-[#E0245E] text-[#E0245E]" : ""} /> {post.likes_count}
        </button>
        <Link to={`/styles/post/${post.id}`} className="flex items-center gap-1.5 text-sm font-bold text-[#1B1B1B]"><MessageCircle size={22} /> {post.comments_count}</Link>
        <button onClick={() => partagerStyle(post)} aria-label="Partager" className="flex items-center text-[#1B1B1B]"><Share2 size={21} /></button>
      </div>

      <div className="px-3 pt-2 pb-3 space-y-2">
        {post.description && <p className="text-sm text-[#1B1B1B] whitespace-pre-line break-words">{post.description}</p>}
        {(post.provenance || post.prix_info) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600">
            {post.provenance && <span className="flex items-center gap-1"><MapPin size={12} className="text-gray-400" /> {post.provenance}</span>}
            {post.prix_info && <span className="flex items-center gap-1"><Tag size={12} className="text-gray-400" /> {post.prix_info}</span>}
          </div>
        )}
        {post.produits.length > 0 && (
          <div>
            <p className="text-[11px] font-bold text-gray-500 mb-1.5">Disponible sur TonaBk</p>
            <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {post.produits.map((p) => (
                <Link key={p.id} to={`/boutique/produit/${p.id}`} className="flex-shrink-0 w-[150px] flex items-center gap-2 bg-[#F7F7F7] rounded-xl p-1.5">
                  {p.photo ? <img src={p.photo} alt="" loading="lazy" className="w-11 h-11 rounded-lg object-cover" /> : <div className="w-11 h-11 rounded-lg bg-gray-200" />}
                  <div className="min-w-0"><p className="text-[11px] font-semibold text-[#1B1B1B] truncate">{p.nom}</p><p className="text-[11px] font-extrabold text-[#F5720C]">{formaterPrix(p.prix, p.devise)}</p></div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {message && <div className="absolute left-3 right-3 bottom-3 bg-[#1B1B1B] text-white text-xs rounded-xl px-3 py-2 text-center">{message}</div>}

      {menu && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end" onClick={() => { setMenu(false); setSignalement(false); }}>
          <div className="bg-white w-full rounded-t-2xl p-4 pb-8 max-w-6xl mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <p className="font-extrabold text-sm">{signalement ? "Pourquoi signaler ?" : "Options"}</p>
              <button onClick={() => { setMenu(false); setSignalement(false); }}><X size={18} /></button>
            </div>
            {signalement ? MOTIFS.map((m) => <button key={m} onClick={() => signaler(m)} className="w-full text-left text-sm py-3 border-b border-gray-100">{m}</button>) : (
              <>
                <button onClick={() => { setMenu(false); partagerStyle(post); }} className="w-full text-left text-sm py-3 border-b border-gray-100">Partager</button>
                {post.est_moi ? (
                  <button onClick={() => { setMenu(false); supprimer(); }} className="w-full text-left text-sm py-3 text-red-600 font-semibold">Supprimer ma publication</button>
                ) : (
                  <>
                    <button onClick={() => setSignalement(true)} className="w-full text-left text-sm py-3 border-b border-gray-100 text-red-600 font-semibold">Signaler</button>
                    {!post.auteur.officiel && <button onClick={() => { setMenu(false); bloquer(); }} className="w-full text-left text-sm py-3">Bloquer @{post.auteur.pseudo}</button>}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
