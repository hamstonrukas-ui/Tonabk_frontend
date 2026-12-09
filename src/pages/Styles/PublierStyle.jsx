// Publier son style : photo/vidéo directe ou importée, occasion obligatoire, articles TonaBk optionnels.
// Aucun compte à créer : un espace est ouvert automatiquement sur ce téléphone.
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, Camera, Video, ImagePlus, X, Loader2, Search, Plus } from "lucide-react";
import { appeler, assurerCompte, formaterPrix } from "../../lib/styles";
import { reduireImage } from "../../lib/image";

const MAX_MEDIAS = 5, MAX_VIDEO_S = 30, MAX_MO = 25;

const dureeVideo = (fichier) => new Promise((ok) => {
  const v = document.createElement("video");
  const url = URL.createObjectURL(fichier);
  v.preload = "metadata";
  v.onloadedmetadata = () => { URL.revokeObjectURL(url); ok(v.duration); };
  v.onerror = () => { URL.revokeObjectURL(url); ok(0); };
  v.src = url;
});

export default function PublierStyle() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [cat, setCat] = useState("");
  const [fichiers, setFichiers] = useState([]); // {file, apercu, type}
  const [description, setDescription] = useState("");
  const [provenance, setProvenance] = useState("");
  const [prixInfo, setPrixInfo] = useState("");
  const [pseudo, setPseudo] = useState("");
  const [profil, setProfil] = useState(null);
  const [recherche, setRecherche] = useState("");
  const [resultats, setResultats] = useState([]);
  const [produits, setProduits] = useState([]);
  const [envoi, setEnvoi] = useState("");
  const [erreur, setErreur] = useState("");
  const refPhoto = useRef(), refVideo = useRef(), refImport = useRef();

  useEffect(() => {
    appeler("/categories").then((l) => { setCategories(l); const c = l.find((x) => x.slug === params.get("c")); if (c) setCat(c.id); }).catch(() => {});
    // Si ce téléphone a déjà un espace, on récupère son pseudo
    appeler("/moi").then(setProfil).catch(() => {});
  }, []); // eslint-disable-line

  useEffect(() => {
    if (recherche.trim().length < 2) { setResultats([]); return; }
    const t = setTimeout(() => appeler(`/produits?q=${encodeURIComponent(recherche.trim())}`).then(setResultats).catch(() => {}), 350);
    return () => clearTimeout(t);
  }, [recherche]);

  const ajouter = async (liste) => {
    setErreur("");
    const nouveaux = [];
    for (const f of Array.from(liste || [])) {
      const video = f.type.startsWith("video/");
      if (!video && !f.type.startsWith("image/")) { setErreur("Choisissez une photo ou une vidéo"); continue; }
      if (video) {
        if (f.size > MAX_MO * 1024 * 1024) { setErreur(`Vidéo trop lourde (${MAX_MO} Mo maximum)`); continue; }
        const d = await dureeVideo(f);
        if (d > MAX_VIDEO_S + 1) { setErreur(`Vidéo trop longue (${MAX_VIDEO_S} secondes maximum)`); continue; }
        if (fichiers.some((x) => x.type === "video") || nouveaux.some((x) => x.type === "video")) { setErreur("Une seule vidéo par publication"); continue; }
      }
      nouveaux.push({ file: f, apercu: URL.createObjectURL(f), type: video ? "video" : "image" });
    }
    setFichiers((l) => [...l, ...nouveaux].slice(0, MAX_MEDIAS));
  };
  const retirer = (i) => setFichiers((l) => l.filter((_, k) => k !== i));

  const envoyer = async () => {
    setErreur("");
    if (!cat) return setErreur("Choisissez l'occasion de votre style");
    if (!fichiers.length) return setErreur("Ajoutez au moins une photo ou une vidéo");
    const p = pseudo.trim().toLowerCase();
    try {
      setEnvoi("Création de votre espace…");
      await assurerCompte();
      if (p && p !== profil?.pseudo) await appeler("/moi", { method: "PUT", body: { pseudo: p }, compte: true });
      const medias = [];
      for (let i = 0; i < fichiers.length; i++) {
        setEnvoi(`Envoi ${i + 1}/${fichiers.length}…`);
        const f = fichiers[i];
        const fichier = f.type === "image" ? await reduireImage(f.file, 1280, 0.8) : f.file;
        const fd = new FormData();
        fd.append("fichier", fichier);
        medias.push(await appeler("/upload", { method: "POST", formData: fd, compte: true }));
      }
      setEnvoi("Publication…");
      await appeler("/posts", { method: "POST", compte: true, body: { categorie_id: cat, medias, description, provenance, prix_info: prixInfo, produit_ids: produits.map((x) => x.id) } });
      navigate("/styles/moi?nouveau=1", { replace: true });
    } catch (e) { setErreur(e.message); setEnvoi(""); }
  };

  const bouton = "flex-1 bg-white border border-gray-200 rounded-xl py-3 flex flex-col items-center gap-1 text-[11px] font-bold text-[#1B1B1B] active:scale-95";
  const champ = "w-full bg-white rounded-xl px-3.5 py-3 text-sm outline-none border border-gray-200 focus:border-[#F5720C]";

  return (
    <div className="min-h-screen bg-[#F3F3F3] pb-32">
      <div className="bg-gradient-to-r from-[#F5720C] to-[#E0457B] px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} className="text-white" /></button>
        <p className="text-base font-extrabold text-white">Montrer mon style</p>
      </div>

      <div className="p-4 space-y-5">
        <section>
          <p className="text-sm font-extrabold mb-2">1. Pour quelle occasion ? <span className="text-red-500">*</span></p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`text-xs font-bold px-3.5 py-2 rounded-full ${cat === c.id ? "bg-[#F5720C] text-white" : "bg-white text-gray-700 border border-gray-200"}`}>{c.emoji} {c.nom}</button>
            ))}
          </div>
        </section>

        <section>
          <p className="text-sm font-extrabold mb-2">2. Votre photo ou vidéo <span className="text-red-500">*</span></p>
          <div className="flex gap-2">
            <button type="button" onClick={() => refPhoto.current.click()} className={bouton}><Camera size={22} className="text-[#F5720C]" /> Prendre une photo</button>
            <button type="button" onClick={() => refVideo.current.click()} className={bouton}><Video size={22} className="text-[#E0457B]" /> Filmer</button>
            <button type="button" onClick={() => refImport.current.click()} className={bouton}><ImagePlus size={22} className="text-gray-600" /> Importer</button>
          </div>
          <input ref={refPhoto} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
          <input ref={refVideo} type="file" accept="video/*" capture="environment" hidden onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
          <input ref={refImport} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
          <p className="text-[11px] text-gray-500 mt-1.5">Jusqu'à {MAX_MEDIAS} médias · 1 vidéo de {MAX_VIDEO_S} secondes maximum.</p>
          {fichiers.length > 0 && (
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {fichiers.map((f, i) => (
                <div key={i} className="relative flex-shrink-0 w-24 h-32 rounded-xl overflow-hidden bg-black">
                  {f.type === "video" ? <video src={f.apercu} muted playsInline className="w-full h-full object-cover" /> : <img src={f.apercu} alt="" className="w-full h-full object-cover" />}
                  {f.type === "video" && <span className="absolute bottom-1 left-1 text-[9px] bg-black/60 text-white rounded px-1">Vidéo</span>}
                  <button onClick={() => retirer(i)} aria-label="Retirer" className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"><X size={13} /></button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2">
          <p className="text-sm font-extrabold">3. Dites-en plus <span className="text-gray-400 font-medium">(facultatif)</span></p>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} rows={3} placeholder="Ex : Ma tenue pour la fac, simple et confortable" className={champ} />
          <input value={provenance} onChange={(e) => setProvenance(e.target.value)} maxLength={120} placeholder="Où l'avez-vous acheté ? (ex : Marché de Kadutu)" className={champ} />
          <input value={prixInfo} onChange={(e) => setPrixInfo(e.target.value)} maxLength={60} placeholder="Prix payé (ex : 25 000 FC)" className={champ} />
        </section>

        <section>
          <p className="text-sm font-extrabold mb-1">4. Un article vient de TonaBk ? <span className="text-gray-400 font-medium">(facultatif)</span></p>
          <p className="text-[11px] text-gray-500 mb-2">Identifiez-le : les visiteurs pourront l'acheter directement.</p>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher un produit" className={`${champ} pl-9`} />
          </div>
          {resultats.length > 0 && (
            <div className="bg-white rounded-xl mt-1 divide-y divide-gray-100 border border-gray-200">
              {resultats.filter((r) => !produits.some((p) => p.id === r.id)).map((r) => (
                <button key={r.id} onClick={() => { if (produits.length < 6) setProduits((l) => [...l, r]); setRecherche(""); setResultats([]); }} className="w-full flex items-center gap-2.5 p-2 text-left">
                  {r.photo ? <img src={r.photo} alt="" className="w-10 h-10 rounded-lg object-cover" /> : <div className="w-10 h-10 rounded-lg bg-gray-200" />}
                  <div className="min-w-0 flex-1"><p className="text-xs font-semibold truncate">{r.nom}</p><p className="text-[10px] text-gray-500 truncate">{r.boutique} · {formaterPrix(r.prix, r.devise)}</p></div>
                  <Plus size={16} className="text-[#F5720C]" />
                </button>
              ))}
            </div>
          )}
          {produits.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {produits.map((p) => (
                <span key={p.id} className="flex items-center gap-1.5 bg-orange-50 text-[#F5720C] text-xs font-semibold rounded-full pl-3 pr-1.5 py-1.5">
                  {p.nom}<button onClick={() => setProduits((l) => l.filter((x) => x.id !== p.id))} aria-label="Retirer"><X size={13} /></button>
                </span>
              ))}
            </div>
          )}
        </section>

        <section>
          <p className="text-sm font-extrabold mb-2">Votre pseudo <span className="text-gray-400 font-medium">(facultatif)</span></p>
          <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={24} placeholder={profil?.pseudo ? `Actuel : @${profil.pseudo}` : "Un pseudo sera créé pour vous"} className={champ} autoCapitalize="none" />
        </section>

        <p className="text-[11px] text-gray-500 leading-relaxed">
          Aucun compte à créer : un espace est ouvert automatiquement sur ce téléphone pour retrouver vos styles. Les publications sont vérifiées par TonaBk avant d'apparaître.
        </p>
        {erreur && <p className="text-sm text-red-600 font-semibold text-center">{erreur}</p>}
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-100 p-3 max-w-6xl mx-auto">
        <button onClick={envoyer} disabled={!!envoi} className="w-full bg-gradient-to-r from-[#F5720C] to-[#E0457B] text-white font-extrabold rounded-xl py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-70">
          {envoi ? <><Loader2 size={17} className="animate-spin" /> {envoi}</> : "Publier mon style"}
        </button>
      </div>
    </div>
  );
}
