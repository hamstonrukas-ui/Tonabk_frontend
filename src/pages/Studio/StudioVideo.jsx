// Studio vidéo : le commerçant crée une vidéo pub à partir de photos de son article.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, Download, Share2, Sparkles, Store, X, RefreshCw } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { API_URL } from "../../lib/api";
import { reduireImage } from "../../lib/image";
import { chargerPhoto, creerVideo, dureeTotale, MUSIQUES, STYLES, studioDisponible } from "../../lib/studioVideo";
import { televerserMiniature, televerserVideo } from "../../lib/videoUpload";

const MAX_PHOTOS = 8;
const champ = "w-full border border-gray-200 rounded-lg p-3 text-sm bg-white";

export default function StudioVideo() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const [session, setSession] = useState(null);
  const [boutique, setBoutique] = useState(null);
  const [chargement, setChargement] = useState(true);

  const [etape, setEtape] = useState("photos"); // photos | texte | creation | resultat
  const [photos, setPhotos] = useState([]);     // [{ fichier, apercu }]
  const [nom, setNom] = useState("");
  const [prix, setPrix] = useState("");
  const [devise, setDevise] = useState("USD");
  const [tel, setTel] = useState("");
  const [description, setDescription] = useState("");
  const [accroche, setAccroche] = useState("");
  const [lignes, setLignes] = useState(["", "", ""]);
  const [style, setStyle] = useState("orange");
  const [musique, setMusique] = useState("joyeux");

  const [iaEnCours, setIaEnCours] = useState(false);
  const [progres, setProgres] = useState(0);
  const [resultat, setResultat] = useState(null); // { blob, url, mime, miniature }
  const [action, setAction] = useState("");        // message d'une action en cours
  const [erreur, setErreur] = useState("");
  const [info, setInfo] = useState("");

  const entetes = (s) => ({ Authorization: `Bearer ${s.access_token}` });

  useEffect(() => {
    (async () => {
      const { data: { session: s } } = await supabase.auth.getSession();
      if (!s) {
        alert("Connectez-vous d'abord pour créer une vidéo");
        return navigate("/inscription?redirect=/studio-video");
      }
      setSession(s);
      try {
        const r = await fetch(`${API_URL}/api/boutiques/mine`, { headers: entetes(s) });
        if (r.ok) { const b = (await r.json())[0] || null; setBoutique(b); if (b?.telephone) setTel(b.telephone); }
      } catch { setErreur("Impossible de contacter le serveur"); }
      setChargement(false);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const apercusRef = useRef([]);
  apercusRef.current = photos.map((p) => p.apercu);
  useEffect(() => () => {
    apercusRef.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const urlResultat = useRef(null);
  urlResultat.current = resultat?.url;
  useEffect(() => () => { if (urlResultat.current) URL.revokeObjectURL(urlResultat.current); }, []);

  const ajouterPhotos = (e) => {
    const fichiers = Array.from(e.target.files || []);
    e.target.value = "";
    if (!fichiers.length) return;
    const place = MAX_PHOTOS - photos.length;
    setErreur(fichiers.length > place ? `${MAX_PHOTOS} photos maximum` : "");
    setPhotos((p) => [...p, ...fichiers.slice(0, place).map((fichier) => ({ fichier, apercu: URL.createObjectURL(fichier) }))]);
  };
  const retirer = (i) => setPhotos((p) => { URL.revokeObjectURL(p[i].apercu); return p.filter((_, k) => k !== i); });
  const premiere = (i) => setPhotos((p) => { const c = [...p]; const [x] = c.splice(i, 1); return [x, ...c]; });

  const ecrireAvecIA = async () => {
    setErreur(""); setInfo(""); setIaEnCours(true);
    try {
      const f = new FormData();
      f.append("photo", await reduireImage(photos[0].fichier, 900, 0.75));
      if (nom) f.append("nom", nom);
      if (prix) { f.append("prix", prix); f.append("devise", devise); }
      if (boutique) f.append("boutique_id", boutique.id);
      const r = await fetch(`${API_URL}/api/studio/ia/pub`, { method: "POST", headers: entetes(session), body: f });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "L'IA n'a pas pu répondre");
      if (!nom) setNom(d.titre);
      setDescription(d.description || "");
      setAccroche(d.accroche || "");
      setLignes([0, 1, 2].map((i) => d.lignes?.[i] || ""));
      setInfo("Texte proposé : relisez-le et corrigez-le si besoin.");
    } catch (e) { setErreur(e.message); }
    setIaEnCours(false);
  };

  const creer = async () => {
    setErreur(""); setInfo("");
    if (!nom.trim()) return setErreur("Donnez un nom à l'article");
    if (!studioDisponible()) return setErreur("Ce navigateur ne sait pas créer de vidéo. Ouvrez TonaBk avec Chrome ou Safari à jour.");
    setEtape("creation"); setProgres(0);
    try {
      const images = [];
      for (const p of photos) images.push(await chargerPhoto(p.fichier));
      const r = await creerVideo(canvasRef.current, {
        photos: images, style, musique, boutique: boutique?.nom || "TonaBk", nom: nom.trim(), prix: prix.trim(), devise,
        accroche: accroche.trim(), lignes: lignes.map((l) => l.trim()).filter(Boolean), tel: tel.trim(),
      }, setProgres);
      if (resultat?.url) URL.revokeObjectURL(resultat.url);
      setResultat({ ...r, url: URL.createObjectURL(r.blob) });
      setEtape("resultat");
    } catch (e) {
      setErreur(e.message || "La création a échoué");
      setEtape("texte");
    }
  };

  const nomFichier = () => `${(nom || "pub").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "pub"}.${resultat.mime.includes("mp4") ? "mp4" : "webm"}`;
  const fichierVideo = () => new File([resultat.blob], nomFichier(), { type: resultat.mime });

  const telecharger = () => {
    const a = document.createElement("a");
    a.href = resultat.url; a.download = nomFichier(); document.body.appendChild(a); a.click(); a.remove();
  };
  const partager = async () => {
    const f = fichierVideo();
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: nom, text: `${nom} — ${boutique?.nom || "TonaBk"} sur tonabk.com` }); } catch { /* annulé */ }
    } else telecharger();
  };

  const publierMaliMupya = async () => {
    setErreur(""); setInfo("");
    if (!boutique) return setErreur("Il faut une boutique pour publier");
    try {
      setAction("Envoi de la vidéo…");
      const videoUrl = await televerserVideo({ session, boutiqueId: boutique.id, blob: resultat.blob });
      setAction("Publication…");
      const miniature = await televerserMiniature({ session, blob: resultat.miniature });
      const texte = [nom, prix && `${prix} ${devise}`].filter(Boolean).join(" — ").slice(0, 200);
      const r = await fetch(`${API_URL}/api/nouveautes`, {
        method: "POST", headers: { ...entetes(session), "Content-Type": "application/json" },
        body: JSON.stringify({ photos: [miniature], video_url: videoUrl, texte, boutique_id: boutique.id }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Échec de la publication");
      navigate("/nouveautes");
    } catch (e) { setErreur(e.message || "Erreur de connexion"); }
    setAction("");
  };

  const ajouterBoutique = async () => {
    setErreur(""); setInfo("");
    if (!boutique) return setErreur("Il faut une boutique pour ajouter un article");
    if (!prix || !(Number(prix) > 0)) return setErreur("Indiquez le prix de l'article (étape précédente)");
    try {
      setAction("Ajout à votre boutique…");
      const f = new FormData();
      f.append("photo", await reduireImage(photos[0].fichier));
      f.append("boutiqueId", boutique.id);
      const up = await fetch(`${API_URL}/api/upload/photo`, { method: "POST", headers: entetes(session), body: f });
      const du = await up.json().catch(() => ({}));
      if (!up.ok) throw new Error(du.message || du.error || "Échec de l'envoi de la photo");
      const r = await fetch(`${API_URL}/api/produits`, {
        method: "POST", headers: { ...entetes(session), "Content-Type": "application/json" },
        body: JSON.stringify({ boutique_id: boutique.id, nom: nom.trim(), prix: Number(prix), devise, stock: 1, description, photo_url: du.url, photo_thumb_url: du.url }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Échec de l'ajout de l'article");
      setInfo("Article ajouté à votre boutique ✓");
    } catch (e) { setErreur(e.message || "Erreur de connexion"); }
    setAction("");
  };

  const refaire = () => { setEtape("texte"); setErreur(""); setInfo(""); };

  const titres = { photos: "1. Vos photos", texte: "2. Votre pub", creation: "Création en cours…", resultat: "Votre vidéo est prête" };
  const duree = Math.round(dureeTotale(Math.max(1, photos.length)));

  return (
    <div className="min-h-screen bg-[#F3F3F3] pb-24">
      <div className="bg-[#F5720C] px-4 py-4 flex items-center gap-3">
        <Link to="/nouveautes/publier"><ArrowLeft size={20} className="text-white" /></Link>
        <div className="flex-1">
          <p className="text-base font-extrabold text-white">Studio vidéo</p>
          <p className="text-[11px] text-white/80">{titres[etape]}</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {chargement && <p className="text-center text-sm text-gray-400 py-10">Chargement...</p>}

        {!chargement && !boutique && (
          <div className="bg-white rounded-xl p-4 text-center">
            <p className="text-sm text-[#1B1B1B] mb-3">Il faut avoir une boutique pour créer une vidéo pub.</p>
            <Link to="/boutique/creer" className="inline-block bg-[#F5720C] text-white text-xs font-bold rounded-lg px-4 py-2.5">Créer ma boutique</Link>
          </div>
        )}

        {!chargement && boutique && (
          <>
            {/* Le canvas reste toujours dans la page (la création y dessine), il n'est visible que pendant la création */}
            <div className={etape === "creation" ? "bg-white rounded-xl p-4 text-center" : "hidden"}>
              <canvas ref={canvasRef} className="mx-auto rounded-lg bg-black" style={{ width: "min(70vw, 280px)", aspectRatio: "720 / 1280" }} />
              <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-[#F5720C]" style={{ width: `${progres * 100}%` }} /></div>
              <p className="text-xs text-gray-500 mt-2">Ne quittez pas cette page, la vidéo se fabrique ({Math.round(progres * 100)} %)</p>
            </div>

            {etape === "photos" && (
              <div className="bg-white rounded-xl p-4 space-y-3">
                <p className="text-xs text-gray-500">Ajoutez 1 à {MAX_PHOTOS} photos de votre article. La première ouvre la vidéo.</p>
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((p, i) => (
                    <div key={p.apercu} className="relative aspect-square">
                      <img src={p.apercu} alt="" className="w-full h-full object-cover rounded-lg" />
                      <button type="button" onClick={() => retirer(i)} aria-label="Retirer" className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 flex items-center justify-center"><X size={14} className="text-white" /></button>
                      {i > 0 && <button type="button" onClick={() => premiere(i)} className="absolute bottom-1 left-1 text-[10px] bg-black/70 text-white rounded px-1.5 py-0.5">1re</button>}
                      {i === 0 && <span className="absolute bottom-1 left-1 text-[10px] bg-[#F5720C] text-white rounded px-1.5 py-0.5">Début</span>}
                    </div>
                  ))}
                  {photos.length < MAX_PHOTOS && (
                    <label className="aspect-square border-2 border-dashed border-[#F5720C]/50 rounded-lg flex flex-col items-center justify-center gap-1 text-[#F5720C] cursor-pointer">
                      <Camera size={22} /><span className="text-[11px] font-semibold text-center leading-tight">{photos.length ? "Ajouter" : "Ajouter des photos"}</span>
                      <input type="file" accept="image/*" multiple onChange={ajouterPhotos} className="hidden" />
                    </label>
                  )}
                </div>
                {photos.length < MAX_PHOTOS && (
                  <label className="flex items-center justify-center gap-1.5 border border-gray-200 rounded-lg py-2.5 text-xs font-semibold text-[#1B1B1B] cursor-pointer">
                    <Camera size={15} className="text-[#F5720C]" /> Prendre une photo maintenant
                    <input type="file" accept="image/*" capture="environment" onChange={ajouterPhotos} className="hidden" />
                  </label>
                )}
                {erreur && <p className="text-sm text-red-500">{erreur}</p>}
                <button disabled={!photos.length} onClick={() => { setErreur(""); setEtape("texte"); }} className="w-full bg-[#F5720C] text-white font-bold rounded-lg py-3 disabled:opacity-50">Continuer</button>
              </div>
            )}

            {etape === "texte" && (
              <div className="space-y-3">
                <div className="bg-white rounded-xl p-4 space-y-3">
                  <button type="button" onClick={ecrireAvecIA} disabled={iaEnCours}
                    className="w-full flex items-center justify-center gap-2 bg-[#1B1B1B] text-white text-sm font-bold rounded-lg py-3 disabled:opacity-60">
                    <Sparkles size={16} className="text-[#F5720C]" /> {iaEnCours ? "L'IA écrit votre pub…" : "Écrire la pub avec l'IA"}
                  </button>
                  {info && <p className="text-xs text-green-700">{info}</p>}
                  <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} placeholder="Nom de l'article" className={champ} />
                  <div className="flex gap-2">
                    <input value={prix} onChange={(e) => setPrix(e.target.value.replace(/[^0-9.,]/g, ""))} inputMode="decimal" placeholder="Prix" className={`${champ} flex-1`} />
                    <select value={devise} onChange={(e) => setDevise(e.target.value)} className="border border-gray-200 rounded-lg px-3 text-sm bg-white"><option>USD</option><option>CDF</option></select>
                  </div>
                  <input value={tel} onChange={(e) => setTel(e.target.value)} placeholder="Numéro WhatsApp affiché dans la vidéo" inputMode="tel" className={champ} />
                  <input value={accroche} onChange={(e) => setAccroche(e.target.value)} maxLength={40} placeholder="Accroche d'ouverture (optionnel)" className={champ} />
                  {lignes.map((l, i) => (
                    <input key={i} value={l} onChange={(e) => setLignes((a) => a.map((x, k) => (k === i ? e.target.value : x)))} maxLength={34} placeholder={`Phrase ${i + 1} sous les photos (optionnel)`} className={champ} />
                  ))}
                </div>

                <div className="bg-white rounded-xl p-4 space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Style</p>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(STYLES).map(([id, s]) => (
                      <button key={id} type="button" onClick={() => setStyle(id)}
                        className={`rounded-lg p-2 text-[11px] font-bold border-2 ${style === id ? "border-[#F5720C]" : "border-transparent"}`}
                        style={{ background: `linear-gradient(${s.fond1}, ${s.fond2})`, color: s.texte }}>{s.nom}</button>
                    ))}
                  </div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Musique</p>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(MUSIQUES).map(([id, n]) => (
                      <button key={id} type="button" onClick={() => setMusique(id)}
                        className={`rounded-lg py-2 text-xs font-semibold border ${musique === id ? "border-[#F5720C] bg-[#FFF1E6] text-[#F5720C]" : "border-gray-200 text-[#1B1B1B]"}`}>{n}</button>
                    ))}
                  </div>
                </div>

                {erreur && <p className="text-sm text-red-500">{erreur}</p>}
                <div className="flex gap-2">
                  <button onClick={() => setEtape("photos")} className="px-4 border border-gray-300 text-[#1B1B1B] rounded-lg py-3 text-sm font-semibold bg-white">Retour</button>
                  <button onClick={creer} className="flex-1 bg-[#F5720C] text-white font-bold rounded-lg py-3">Créer ma vidéo (~{duree} s)</button>
                </div>
              </div>
            )}

            {etape === "resultat" && resultat && (
              <div className="space-y-3">
                <div className="bg-white rounded-xl p-4">
                  <video src={resultat.url} controls playsInline className="mx-auto rounded-lg bg-black" style={{ width: "min(70vw, 300px)", aspectRatio: "720 / 1280" }} />
                  <p className="text-[11px] text-gray-400 text-center mt-2">{(resultat.blob.size / 1048576).toFixed(1)} Mo · {Math.round(resultat.duree)} s</p>
                </div>
                {info && <p className="text-sm text-green-700">{info}</p>}
                {erreur && <p className="text-sm text-red-500">{erreur}</p>}
                <button onClick={publierMaliMupya} disabled={!!action} className="w-full bg-[#F5720C] text-white font-bold rounded-lg py-3 disabled:opacity-60">
                  {action === "Envoi de la vidéo…" || action === "Publication…" ? action : "Publier en Mali mupya (48 h)"}
                </button>
                <button onClick={ajouterBoutique} disabled={!!action} className="w-full flex items-center justify-center gap-2 bg-[#1B1B1B] text-white font-bold rounded-lg py-3 disabled:opacity-60">
                  <Store size={16} /> {action === "Ajout à votre boutique…" ? action : "Ajouter l'article à ma boutique"}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={partager} className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-[#1B1B1B] text-sm font-semibold rounded-lg py-3"><Share2 size={16} /> Partager</button>
                  <button onClick={telecharger} className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-[#1B1B1B] text-sm font-semibold rounded-lg py-3"><Download size={16} /> Emporter</button>
                </div>
                <button onClick={refaire} className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 py-2"><RefreshCw size={14} /> Modifier et refaire</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
