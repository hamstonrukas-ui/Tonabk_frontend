import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Send, Trash2, Flag } from "lucide-react";
import CarteStyle from "./CarteStyle";
import AvatarMembre from "../../components/AvatarMembre";
import { appeler, ilYa } from "../../lib/styles";

export default function DetailStyle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [commentaires, setCommentaires] = useState([]);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [info, setInfo] = useState("");
  const fin = useRef(null);

  useEffect(() => {
    appeler(`/posts/${id}`).then(setPost).catch((e) => setErreur(e.message));
    appeler(`/posts/${id}/commentaires`).then(setCommentaires).catch(() => {});
  }, [id]);

  const envoyer = async (e) => {
    e.preventDefault();
    if (!texte.trim() || envoi) return;
    setEnvoi(true); setInfo("");
    try {
      const c = await appeler(`/posts/${id}/commentaires`, { method: "POST", body: { texte }, compte: true });
      setCommentaires((l) => [...l, c]);
      setPost((p) => ({ ...p, comments_count: c.comments_count }));
      setTexte("");
      setTimeout(() => fin.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (err) { setInfo(err.message); }
    setEnvoi(false);
  };
  const supprimer = async (c) => {
    try {
      const r = await appeler(`/commentaires/${c.id}`, { method: "DELETE", compte: true });
      setCommentaires((l) => l.filter((x) => x.id !== c.id));
      setPost((p) => ({ ...p, comments_count: r.comments_count }));
    } catch (err) { setInfo(err.message); }
  };
  const signaler = async (c) => {
    try { await appeler("/signaler", { method: "POST", body: { commentaire_id: c.id, motif: "Commentaire inapproprié" }, compte: true }); setInfo("Merci, nous allons examiner ce commentaire"); }
    catch (err) { setInfo(err.message); }
  };

  const commentable = post?.statut === "actif";
  return (
    <div className="min-h-screen bg-[#F3F3F3]">
      <div className="bg-gradient-to-r from-[#F5720C] to-[#E0457B] px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
        <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/styles"))}><ArrowLeft size={20} className="text-white" /></button>
        <p className="text-base font-extrabold text-white">Style</p>
      </div>
      <div className="p-3 space-y-3 pb-28">
        {erreur && <p className="text-center text-sm text-gray-500 py-12">Cette publication n'existe plus.</p>}
        {post && <CarteStyle post={post} detail />}
        {post && commentable && (
          <div className="bg-white rounded-2xl p-3">
            <p className="text-sm font-extrabold mb-2">Commentaires ({post.comments_count})</p>
            {commentaires.length === 0 && <p className="text-xs text-gray-400 py-3">Aucun commentaire. Donnez votre avis !</p>}
            <div className="space-y-3">
              {commentaires.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <AvatarMembre profil={c.auteur} taille={30} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs"><span className="font-bold">@{c.auteur.pseudo}</span> <span className="text-gray-400">· {ilYa(c.created_at)}</span></p>
                    <p className="text-sm text-[#1B1B1B] break-words">{c.texte}</p>
                  </div>
                  {c.est_moi || post.est_moi
                    ? <button onClick={() => supprimer(c)} aria-label="Supprimer" className="text-gray-400 self-start p-1"><Trash2 size={14} /></button>
                    : <button onClick={() => signaler(c)} aria-label="Signaler" className="text-gray-300 self-start p-1"><Flag size={14} /></button>}
                </div>
              ))}
            </div>
            <div ref={fin} />
            {info && <p className="text-xs text-center text-[#E0457B] mt-3">{info}</p>}
          </div>
        )}
      </div>
      {post && commentable && (
        <form onSubmit={envoyer} className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 px-3 py-2.5 flex gap-2 max-w-6xl mx-auto">
          <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={500} placeholder="Votre avis sur ce style…" className="flex-1 bg-[#F3F3F3] rounded-full px-4 py-2.5 text-sm outline-none" />
          <button disabled={!texte.trim() || envoi} className="w-10 h-10 rounded-full bg-[#F5720C] text-white flex items-center justify-center disabled:opacity-40"><Send size={17} /></button>
        </form>
      )}
    </div>
  );
}
