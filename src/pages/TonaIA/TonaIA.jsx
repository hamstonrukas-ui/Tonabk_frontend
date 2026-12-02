import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Send, Sparkles, Loader2, Info } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { API_URL } from "../../lib/api";

const SUGGESTIONS = [
  "Quel est le prix d'une veste ?",
  "Comment créer ma boutique sur TonaBk ?",
  "Où se trouve le marché de Kadutu ?",
  "Quel business lancer avec 200 $ ?",
  "Décris-moi le quartier Nyalukemba",
  "Comment louer une maison ?",
];

const BIENVENUE = {
  role: "assistant",
  texte: "Bonjour, je suis Tona IA, l'assistante de TonaBk à Bukavu. Je peux vous aider sur :\n\n• TonaBk : comment fonctionne l'application (boutique, commande, location, requête, expédition de colis…)\n• Les articles et leurs prix actuellement en vente\n• Bukavu : communes, quartiers, points de repère, adresses (stade, marchés…)\n• Le business : quelle activité lancer, les démarches, ce qui est rentable\n\nPosez votre question ci-dessous.",
};

export default function TonaIA() {
  const [messages, setMessages] = useState([BIENVENUE]);
  const [texte, setTexte] = useState("");
  const [attente, setAttente] = useState(false);
  const bas = useRef(null);

  useEffect(() => { bas.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, attente]);

  async function envoyer(q) {
    const question = (q ?? texte).trim();
    if (question.length < 3 || attente) return;
    const historique = messages.filter((m) => m !== BIENVENUE && !m.erreur).map((m) => ({ role: m.role, texte: m.texte }));
    setMessages((m) => [...m, { role: "user", texte: question }]);
    setTexte("");
    setAttente(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch(`${API_URL}/api/tona-ia/question`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ question, historique }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Erreur, réessayez");
      setMessages((m) => [...m, { role: "assistant", texte: d.reponse, sources: d.sources, articles: d.articles, transmise: d.transmise }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", texte: e.message || "Impossible de contacter le serveur", erreur: true }]);
    }
    setAttente(false);
  }

  return (
    <div className="flex flex-col" style={{ minHeight: "calc(100vh - 80px)" }}>
      <div className="bg-[#1B1B1B] text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <Link to="/" aria-label="Retour"><ArrowLeft size={20} /></Link>
        <div className="w-8 h-8 rounded-full bg-[#F5720C] flex items-center justify-center"><Sparkles size={16} /></div>
        <div>
          <p className="text-sm font-bold leading-tight">Tona IA</p>
          <p className="text-[10px] text-gray-300 leading-tight">Application, prix, Bukavu et business</p>
        </div>
      </div>

      <div className="flex-1 px-3 py-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-[#F5720C] text-white rounded-br-sm" : m.erreur ? "bg-red-50 text-red-700 rounded-bl-sm" : "bg-white text-[#1B1B1B] shadow-sm rounded-bl-sm"}`}>
              {m.texte}
              {m.sources?.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-100 text-[10px] text-gray-500 space-y-0.5">
                  {m.sources.map((s, k) => <p key={k}>📍 {s.titre} · {s.source}{s.date ? ` · relevé le ${s.date}` : ""}</p>)}
                </div>
              )}
              {m.articles?.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {m.articles.map((a) => (
                    <Link key={a.id} to={`/boutique/produit/${a.id}`} className="bg-gray-50 rounded-xl overflow-hidden border border-gray-100 block">
                      {a.photo && <img src={a.photo} alt="" loading="lazy" className="w-full h-24 object-cover" />}
                      <div className="p-2">
                        <p className="text-[11px] font-semibold leading-tight line-clamp-2">{a.nom}</p>
                        <p className="text-xs font-extrabold text-[#F5720C]">{a.prix} {a.devise}</p>
                        <p className="text-[10px] text-gray-500 truncate">{a.boutique}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              {m.transmise && <p className="mt-2 text-[10px] text-[#F5720C] font-semibold">Votre question a été transmise à l'équipe TonaBk pour compléter nos informations.</p>}
            </div>
          </div>
        ))}
        {attente && <div className="flex"><div className="bg-white rounded-2xl px-3 py-2 shadow-sm"><Loader2 size={16} className="animate-spin text-[#F5720C]" /></div></div>}

        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => envoyer(s)} className="text-xs bg-white border border-[#F5720C]/40 text-[#1B1B1B] rounded-full px-3 py-1.5 text-left">{s}</button>
            ))}
          </div>
        )}
        <div ref={bas} />
      </div>

      <div className="sticky bottom-16 bg-[#F3F3F3] px-3 pt-1 pb-2">
        <p className="text-[10px] text-gray-500 flex items-start gap-1 mb-1.5"><Info size={11} className="mt-0.5 shrink-0" /> Informations indicatives qui évoluent : vérifiez avant de décider. Ce n'est pas un conseil juridique ou financier.</p>
        <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="flex gap-2">
          <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={600} placeholder="Posez votre question…" className="flex-1 bg-white rounded-full px-4 py-2.5 text-sm border border-gray-200 outline-none focus:border-[#F5720C]" />
          <button type="submit" disabled={attente || texte.trim().length < 3} className="w-10 h-10 rounded-full bg-[#F5720C] text-white flex items-center justify-center disabled:opacity-40" aria-label="Envoyer"><Send size={16} /></button>
        </form>
      </div>
    </div>
  );
}
