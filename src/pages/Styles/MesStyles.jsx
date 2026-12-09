// Mon espace : mes styles et leur statut. Le compte automatique peut être sauvegardé avec e-mail + mot de passe.
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Heart, MessageCircle, Loader2, Plus, ShieldCheck } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { appeler, STATUTS } from "../../lib/styles";

export default function MesStyles() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [moi, setMoi] = useState(null);
  const [posts, setPosts] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [sauve, setSauve] = useState(false);
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const [msg, setMsg] = useState("");
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setChargement(false); return; }
      try {
        const [m, p] = await Promise.all([appeler("/moi"), appeler("/moi/posts")]);
        setMoi(m); setPosts(p);
      } catch {}
      setChargement(false);
    })();
  }, []);

  const sauvegarder = async (e) => {
    e.preventDefault(); setMsg(""); setOccupe(true);
    const { error } = await supabase.auth.updateUser({ email: email.trim(), password: mdp });
    setOccupe(false);
    if (error) return setMsg(error.message.includes("at least") ? "Mot de passe trop court (6 caractères minimum)" : error.message);
    setMsg("Compte sauvegardé ✅ Si un e-mail de confirmation vous est envoyé, ouvrez-le pour terminer.");
    setSauve(true);
    setMoi((m) => ({ ...m, compte_automatique: false, email: email.trim() }));
  };
  const dejaCompte = async () => {
    if (!window.confirm("Se connecter avec un autre compte ? Les styles publiés sans compte sur ce téléphone resteront sur TonaBk mais ne seront plus liés à vous.")) return;
    await supabase.auth.signOut();
    navigate("/connexion");
  };

  const champ = "w-full bg-[#F3F3F3] rounded-xl px-3.5 py-3 text-sm outline-none";
  return (
    <div className="min-h-screen bg-[#F3F3F3] pb-28">
      <div className="bg-gradient-to-r from-[#F5720C] to-[#E0457B] px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
        <Link to="/styles"><ArrowLeft size={20} className="text-white" /></Link>
        <div className="flex-1"><p className="text-base font-extrabold text-white">Mon espace Styles</p>{moi && <p className="text-[11px] text-white/85">@{moi.pseudo}</p>}</div>
      </div>

      <div className="p-3 space-y-3">
        {params.get("nouveau") && (
          <div className="bg-green-50 text-green-800 text-sm rounded-2xl p-3.5 font-semibold">
            Merci ! 🎉 Votre style est envoyé. Il apparaîtra dès que TonaBk l'aura vérifié.
          </div>
        )}

        {moi?.compte_automatique && !sauve && (
          <form onSubmit={sauvegarder} className="bg-white rounded-2xl p-4 space-y-2.5">
            <p className="text-sm font-extrabold flex items-center gap-1.5"><ShieldCheck size={16} className="text-[#F5720C]" /> Sauvegardez votre espace</p>
            <p className="text-xs text-gray-500">Vos styles sont reconnus sur ce téléphone. Ajoutez un e-mail et un mot de passe pour les retrouver aussi si vous changez de téléphone.</p>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Votre e-mail" required className={champ} />
            <input type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} placeholder="Mot de passe (6 caractères min.)" required minLength={6} className={champ} />
            <button disabled={occupe} className="w-full bg-[#F5720C] text-white font-bold rounded-xl py-3 text-sm disabled:opacity-60">{occupe ? "…" : "Sauvegarder mon compte"}</button>
            <button type="button" onClick={dejaCompte} className="w-full text-xs text-gray-500 underline py-1">J'ai déjà un compte TonaBk</button>
          </form>
        )}
        {msg && <p className="text-xs text-center font-semibold text-[#1B1B1B] bg-white rounded-xl p-3">{msg}</p>}

        {chargement && <div className="flex justify-center py-10"><Loader2 className="animate-spin text-[#F5720C]" /></div>}
        {!chargement && posts.length === 0 && (
          <div className="text-center py-12 px-6">
            <p className="text-4xl mb-2">👗</p>
            <p className="text-sm font-bold">Vous n'avez pas encore publié de style</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {posts.map((p) => {
            const m = p.medias[0];
            const st = STATUTS[p.statut];
            return (
              <Link key={p.id} to={`/styles/post/${p.id}`} className="bg-white rounded-2xl overflow-hidden">
                <div className="aspect-[4/5] bg-black relative">
                  {m?.type === "video" ? <video src={m.url} muted playsInline preload="metadata" className="w-full h-full object-cover" /> : <img src={m?.url} alt="" loading="lazy" className="w-full h-full object-cover" />}
                  {st && <span className={`absolute top-1.5 left-1.5 text-[10px] font-bold rounded-full px-2 py-0.5 ${st[1]}`}>{st[0]}</span>}
                </div>
                <div className="flex items-center gap-3 px-2.5 py-2 text-xs font-bold text-gray-600">
                  <span className="flex items-center gap-1"><Heart size={13} /> {p.likes_count}</span>
                  <span className="flex items-center gap-1"><MessageCircle size={13} /> {p.comments_count}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <Link to="/styles/publier" className="fixed bottom-24 right-4 z-30 bg-gradient-to-r from-[#F5720C] to-[#E0457B] text-white font-extrabold text-sm rounded-full pl-4 pr-5 py-3 shadow-xl flex items-center gap-1.5"><Plus size={18} /> Nouveau style</Link>
    </div>
  );
}
