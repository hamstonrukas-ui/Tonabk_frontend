import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, ShoppingBag, BadgeCheck, ChevronLeft, ChevronRight, Store, Flame, Loader2, Menu, Truck, Sparkles, Briefcase, Play, Share2, Copy, Check, Info, Package, Download, X } from "lucide-react";
import { useCachedData } from "../lib/useCachedData";
import { supabase } from "../lib/supabaseClient";
import { API_URL } from "../lib/api";
import Footer from "../components/Footer";
import VueTikTok from "../components/VueTikTok";
import GuideBienvenue from "../components/GuideBienvenue";
import { guideVu, marquerGuideVu } from "../lib/guide";
import { obtenirMarque, changerDeVille } from "../lib/marque";
import { demarrerAudioSolde } from "../lib/audioSolde";
import { lireVues, ilYa } from "../lib/nouveautes";
import { lireVues as lireVuesKisa, ilYa as ilYaKisa } from "../lib/kisakoshi";

const fmt = (n, devise = "USD") => n.toLocaleString("fr-FR") + " " + devise;
const PRODUITS_PAR_PAGE = 30;

function Carre({ icone, nom, actif, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1 p-1 text-center shadow-sm ${
        actif ? "bg-[#F5720C] text-white" : "bg-white text-[#1B1B1B]"
      }`}
    >
      <span className="text-2xl">{icone || "🛍️"}</span>
      <span className="text-[10px] font-bold leading-tight">{nom}</span>
    </button>
  );
}

// Une ligne du menu plein écran
function LigneMenu({ to, onClick, icone, titre, sous, badge }) {
  const contenu = (
    <>
      <span className="w-9 h-9 rounded-lg bg-[#FFF1E5] flex items-center justify-center flex-shrink-0">{icone}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[13px] font-bold text-[#1B1B1B] leading-tight">{titre}</span>
        {sous && <span className="block text-[11px] text-gray-500 leading-tight mt-0.5">{sous}</span>}
      </span>
      {badge ? <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{badge}</span> : <ChevronRight size={16} className="text-gray-400 flex-shrink-0" />}
    </>
  );
  const classe = "w-full flex items-center gap-3 px-3.5 py-3 border-b border-gray-100 last:border-b-0";
  return to ? <Link to={to} onClick={onClick} className={classe}>{contenu}</Link> : <button onClick={onClick} className={classe}>{contenu}</button>;
}

const COULEURS_AVATAR = ["#2F6F8F", "#8F3F7A", "#4A7C59", "#B8651B", "#3F4F9F", "#9F3F3F"];
const couleurAvatar = (nom = "") => COULEURS_AVATAR[[...nom].reduce((a, c) => a + c.charCodeAt(0), 0) % COULEURS_AVATAR.length];

function CarteSection({ titre, children }) {
  return (
    <div className="px-3 pt-4">
      <p className="text-[10.5px] font-extrabold tracking-wider text-gray-500 mb-1.5 px-1">{titre}</p>
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">{children}</div>
    </div>
  );
}

function RondStory({ to, onClick, actif, image, nom, legende, legendeOrange }) {
  return (
    <Link to={to} onClick={onClick} className="flex-shrink-0 w-[64px] text-center">
      <div className={`rounded-full p-[2.5px] mx-auto w-[58px] h-[58px] ${actif ? "bg-[#F5720C]" : "bg-gray-300"}`}>
        <div className="rounded-full bg-white p-[2px] w-full h-full">
          {image ? (
            <img src={image} alt="" loading="lazy" className="w-full h-full rounded-full object-cover" />
          ) : (
            <div className="w-full h-full rounded-full text-white text-sm font-extrabold flex items-center justify-center" style={{ background: couleurAvatar(nom || "T") }}>
              {(nom || "T").slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
      </div>
      <p className="text-[10px] font-semibold text-[#1B1B1B] truncate mt-1">{nom}</p>
      <p className={`text-[9px] truncate ${legendeOrange ? "font-extrabold text-[#F5720C]" : "text-gray-400"}`}>{legende}</p>
    </Link>
  );
}

export default function Accueil() {
  const marque = obtenirMarque();
  // La navigation est dans l'adresse (?cat=...&sc=...&t=...) : le bouton « retour » du téléphone fonctionne
  const [params, setParams] = useSearchParams();
  const categorieId = params.get("cat"); // null = tous les articles
  const scParam = params.get("sc"); // null | identifiant d'une sous-catégorie (Femme...)
  const tParam = params.get("t"); // null | identifiant d'un type (Robes...) = page à part
  const cleVue = [categorieId, scParam, tParam].join("|");
  const [etatPage, setEtatPage] = useState({ cle: cleVue, page: 1 });
  const page = etatPage.cle === cleVue ? etatPage.page : 1; // retour à la page 1 à chaque changement de vue
  const setPage = (p) => setEtatPage({ cle: cleVue, page: p });
  const [maBoutique, setMaBoutique] = useState(null);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [tiktokOuvert, setTiktokOuvert] = useState(false);
  const [lienCopie, setLienCopie] = useState(false);
  const [guideOuvert, setGuideOuvert] = useState(false);
  // Première visite : le guide s'ouvre tout seul (une seule fois)
  useEffect(() => {
    if (guideVu()) return;
    const t = setTimeout(() => setGuideOuvert(true), 900);
    return () => clearTimeout(t);
  }, []);
  const fermerGuide = () => { marquerGuideVu(); setGuideOuvert(false); };
  // Pastille orange sur le menu quand il y a des nouveautés (statuts de 48 h) pas encore vues
  const { data: nouveautes } = useCachedData("nouveautes", `${API_URL}/api/nouveautes`);
  const nouveautesNonVues = (() => {
    const vues = lireVues();
    return (nouveautes || []).some((n) => !vues.has(n.id) && new Date(n.expire_le).getTime() > Date.now());
  })();

  // Rangée « Mali mupya » : un rond par boutique (anneau orange = pas encore vu)
  const groupesMali = useMemo(() => {
    const vues = lireVues();
    const maintenant = Date.now();
    const m = new Map();
    for (const n of nouveautes || []) {
      if (new Date(n.expire_le).getTime() <= maintenant) continue;
      const cle = n.boutique_id || "tonabk";
      if (!m.has(cle)) m.set(cle, { cle, nom: n.auteur_nom || "TonaBk", logo_url: n.logo_url, items: [] });
      m.get(cle).items.push(n);
    }
    const liste = [...m.values()];
    for (const g of liste) {
      g.items.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      g.derniere = g.items[g.items.length - 1];
      g.nonVue = g.items.some((x) => !vues.has(x.id));
    }
    return liste.sort(
      (a, b) => (a.cle === "tonabk" ? -1 : 0) - (b.cle === "tonabk" ? -1 : 0) ||
        Number(b.nonVue) - Number(a.nonVue) ||
        new Date(b.derniere.created_at) - new Date(a.derniere.created_at)
    );
  }, [nouveautes]);

  // Onglets de la rangée en ronds : Mali mupya | Soldes | Kisakoshi
  const [ongletMali, setOngletMali] = useState("mali");
  const { data: soldesData } = useCachedData("soldes", `${API_URL}/api/soldes`);
  const { data: kisaData } = useCachedData("kisakoshi", `${API_URL}/api/kisakoshi`);
  const { data: stylesCats } = useCachedData("styles-categories", `${API_URL}/api/styles/categories`);
  const soldesActifs = useMemo(
    () => (soldesData || []).filter((s) => new Date(s.expire_le).getTime() > Date.now()),
    [soldesData]
  );
  const groupesKisa = useMemo(() => {
    const vues = lireVuesKisa();
    const maintenant = Date.now();
    const m = new Map();
    for (const n of kisaData || []) {
      if (new Date(n.expire_le).getTime() <= maintenant) continue;
      const cle = n.groupe || n.boutique_id; // valises TonaBk : un rond par genre
      if (!m.has(cle)) m.set(cle, { cle, nom: n.auteur_nom || "Boutique", logo_url: n.logo_url, items: [] });
      m.get(cle).items.push(n);
    }
    const liste = [...m.values()];
    for (const g of liste) {
      g.items.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      g.derniere = g.items[g.items.length - 1];
      g.nonVue = g.items.some((x) => !vues.has(x.id));
    }
    return liste.sort((a, b) => Number(b.nonVue) - Number(a.nonVue) || new Date(b.derniere.created_at) - new Date(a.derniere.created_at));
  }, [kisaData]);

  const dejaInstalle = typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

  useEffect(() => {
    async function verifierMaBoutique() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const res = await fetch(`${API_URL}/api/boutiques/mine`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) {
        const mesBoutiques = await res.json();
        setMaBoutique(mesBoutiques[0] || null);
      }
    }
    verifierMaBoutique();
  }, []);

  const { data: categoriesData } = useCachedData("categories", `${API_URL}/api/categories`);
  const categories = categoriesData || [];
  const { data: sousCatData, loading: sousCatEnChargement, erreur: sousCatErreur } = useCachedData(
    categorieId ? `sous_categories_${categorieId}` : null,
    categorieId ? `${API_URL}/api/sous-categories?categorie_id=${encodeURIComponent(categorieId)}` : null
  );
  const sousCatChargee = !categorieId || (sousCatData != null && !sousCatEnChargement) || !!sousCatErreur;
  const sousCategories = (Array.isArray(sousCatData) ? sousCatData : []).filter(
    (s) => String(s.categorie_id) === String(categorieId)
  );
  const racines = sousCategories.filter((s) => !s.parent_id);
  const aSousCategories = racines.length > 0;
  const racineChoisie = scParam ? racines.find((s) => s.id === scParam) || null : null;
  const types = racineChoisie ? sousCategories.filter((s) => s.parent_id === racineChoisie.id) : [];
  const typeChoisi = racineChoisie && tParam ? types.find((s) => s.id === tParam) || null : null;
  const nomCategorie = categories.find((c) => String(c.id) === categorieId)?.nom || "";

  // Page à part = un type précis (Robes...). Aux autres niveaux, les carrés sont en haut
  // et le « Tous » (tous les articles du niveau) s'affiche en bas.
  const dedans = !!typeChoisi;
  const idFiltre = typeChoisi?.id || racineChoisie?.id || null;
  const afficherProduits = !categorieId || sousCatChargee;
  const refResultats = useRef(null);

  const { data: reponseProduits, loading: produitsEnChargement } = useCachedData(
    afficherProduits
      ? `produits_accueil_page_${page}_${marque.ville}_${categorieId || "tous"}_${idFiltre || "tout"}`
      : null,
    afficherProduits
      ? `${API_URL}/api/produits/accueil?page=${page}&limit=${PRODUITS_PAR_PAGE}&ville=${marque.ville}${
          categorieId ? `&categorie_id=${encodeURIComponent(categorieId)}` : ""
        }${idFiltre ? `&sous_categorie_id=${encodeURIComponent(idFiltre)}` : ""}`
      : null,
    {},
    [page, categorieId, idFiltre, afficherProduits]
  );
  const { data: boutiques } = useCachedData(`boutiques_accueil_${marque.ville}`, `${API_URL}/api/boutiques?ville=${marque.ville}`);

  // Pendant un changement de vue/page sans cache, on n'affiche pas les anciens articles
  const enAttente = afficherProduits && (produitsEnChargement || !reponseProduits);
  const produits = afficherProduits && !produitsEnChargement ? reponseProduits?.data || [] : [];
  const totalPages = reponseProduits?.totalPages || 1;

  // Même requête que la grille, pour la vue TikTok (qui charge les pages suivantes à mesure qu'on défile)
  const chargerPageTiktok = async (p) => {
    const r = await fetch(
      `${API_URL}/api/produits/accueil?page=${p}&limit=${PRODUITS_PAR_PAGE}&ville=${marque.ville}${
        categorieId ? `&categorie_id=${encodeURIComponent(categorieId)}` : ""
      }${idFiltre ? `&sous_categorie_id=${encodeURIComponent(idFiltre)}` : ""}`
    );
    if (!r.ok) throw new Error("chargement");
    return r.json();
  };

  // Lien direct vers le rayon affiché (ex. « Chemises ») : à envoyer à un client sur WhatsApp
  const nomRayon = typeChoisi?.nom || racineChoisie?.nom || "";
  const lienRayon = idFiltre ? `${API_URL}/partage/type/${idFiltre}` : null;
  const partagerRayon = () => {
    const texte = `Voici nos ${nomRayon.toLowerCase()} sur ${marque.nom} :\n${lienRayon}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, "_blank");
  };
  const copierRayon = async () => {
    try {
      await navigator.clipboard.writeText(lienRayon);
      setLienCopie(true);
      setTimeout(() => setLienCopie(false), 2000);
    } catch {
      window.prompt("Copiez ce lien :", lienRayon);
    }
  };

  const titreDedans = typeChoisi?.nom || "";
  const sousTitreDedans = typeChoisi ? `${nomCategorie} › ${racineChoisie.nom}` : "";

  // Chaque clic ajoute une entrée à l'historique : le bouton retour du téléphone revient d'un cran
  const aller = (cat, sc = null, t = null) => {
    const p = new URLSearchParams();
    if (cat) p.set("cat", cat);
    if (sc) p.set("sc", sc);
    if (t) p.set("t", t);
    setParams(p);
    window.scrollTo({ top: 0 });
  };
  const retourDedans = () => aller(categorieId, scParam);
  const retourCarres = () => aller(categorieId);

  const classeChip = (actif) =>
    `flex-shrink-0 whitespace-nowrap text-xs font-bold px-3.5 py-1.5 rounded-full transition-colors ${
      actif ? "bg-[#F5720C] text-white" : "bg-white text-[#1B1B1B] border border-gray-200"
    }`;

  const allerPage = (p) => {
    if (p < 1 || p > totalPages) return;
    setPage(p);
    if (dedans || !refResultats.current) window.scrollTo({ top: 0, behavior: "smooth" });
    else refResultats.current.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const numerosPages = () => {
    const debut = Math.max(1, page - 2);
    const fin = Math.min(totalPages, debut + 4);
    const nums = [];
    for (let i = Math.max(1, fin - 4); i <= fin; i++) nums.push(i);
    return nums;
  };

  return (
    <div className="min-h-screen bg-[#F3F3F3] pb-4">
      {dedans && (
        <div className="sticky top-0 z-30 bg-[#F3F3F3] px-3 lg:px-8 pt-3 pb-2 flex items-center gap-3">
          <button
            onClick={retourDedans}
            aria-label="Retour"
            className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center flex-shrink-0"
          >
            <ChevronLeft size={20} className="text-[#1B1B1B]" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#1B1B1B] truncate">{titreDedans}</p>
            <p className="text-[11px] text-gray-500 truncate">{sousTitreDedans}</p>
          </div>
        </div>
      )}

      {!dedans && (
        <>
      {/* En-tête réduit : logo, menu et recherche seulement */}
      <div className="bg-gradient-to-b from-[#F5720C] to-[#C9560A] px-4 lg:px-8 pt-3 pb-3.5">
        <div className="flex items-center justify-between gap-3 mb-2.5 max-w-3xl mx-auto lg:mx-0">
          <div className="min-w-0">
            <span className="text-xl font-extrabold text-white">
              {marque.prefixe}<span className="bg-white text-[#1B1B1B] px-1 rounded">{marque.suffixe}</span>
            </span>
            <p className="text-[13px] font-medium text-white/85 leading-tight mt-0.5">Grand marché du Kivu</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
          {!dejaInstalle && (
            <button
              onClick={() => window.dispatchEvent(new Event("tonabk:installer"))}
              aria-label="Installer l'application"
              className="w-11 h-11 rounded-full bg-[#1B1B1B] shadow-lg flex items-center justify-center"
            >
              <Download size={19} className="text-white" />
            </button>
          )}
          <button
            onClick={() => setMenuOuvert(true)}
            aria-label="Menu"
            className="relative w-11 h-11 rounded-full bg-white/25 flex items-center justify-center flex-shrink-0"
          >
            <Menu size={24} className="text-white" />
            {nouveautesNonVues && <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-red-500 border-2 border-[#F5720C]" />}
          </button>
          </div>
        </div>
        <Link to="/boutique/recherche" className="max-w-3xl bg-white rounded-lg flex items-center gap-2 px-3 py-2.5 text-xs text-gray-400">
          <Search size={15} /> Chaussures, smartphone, riz...
        </Link>
      </div>

      {/* Rangée en ronds avec onglets : Mali mupya | Soldes | Kisakoshi | Styles */}
      <div className="pt-3">
        <div className="px-3 lg:px-8 mb-1.5">
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button onClick={() => setOngletMali("mali")} className={classeChip(ongletMali === "mali")}>Mali mupya</button>
            <button onClick={() => setOngletMali("soldes")} className={classeChip(ongletMali === "soldes")}>Soldes</button>
            <button onClick={() => setOngletMali("kisakoshi")} className={classeChip(ongletMali === "kisakoshi")}>Kisakoshi</button>
            <button onClick={() => setOngletMali("styles")} className={classeChip(ongletMali === "styles")}>Styles</button>
          </div>
        </div>

        <div className="flex justify-end px-3 lg:px-8 mb-1">
          <Link
            to={ongletMali === "mali" ? "/nouveautes" : ongletMali === "soldes" ? "/soldes" : ongletMali === "styles" ? "/styles" : "/kisakoshi"}
            onClick={() => { if (ongletMali === "soldes") demarrerAudioSolde(); }}
            className="text-[11px] font-bold text-[#F5720C]"
          >
            Voir tout
          </Link>
        </div>
        <div className="flex gap-3 px-3 lg:px-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-h-[96px]">
          {ongletMali === "mali" && groupesMali.slice(0, 15).map((g) => (
            <RondStory key={g.cle} to={`/nouveautes?b=${encodeURIComponent(g.cle)}`} actif={g.nonVue} image={g.logo_url} nom={g.nom} legende={g.nonVue ? ilYa(g.derniere.created_at) : "vu"} />
          ))}

          {ongletMali === "soldes" && soldesActifs.slice(0, 20).map((s) => {
            const pct = s.prix_normal > 0 ? Math.round(100 - (s.prix_solde / s.prix_normal) * 100) : 0;
            return (
              <RondStory
                key={s.id}
                to={`/soldes/${s.id}`}
                onClick={() => demarrerAudioSolde()}
                actif
                image={s.photo_url || s.photos?.[0]}
                nom={s.titre}
                legende={pct > 0 ? `-${pct}%` : "Solde"}
                legendeOrange
              />
            );
          })}

          {ongletMali === "kisakoshi" && groupesKisa.slice(0, 15).map((g) => (
            <RondStory key={g.cle} to={`/kisakoshi?b=${encodeURIComponent(g.cle)}`} actif={g.nonVue} image={g.derniere.photos?.[0] || g.logo_url} nom={g.nom} legende={g.nonVue ? ilYaKisa(g.derniere.created_at) : "vu"} />
          ))}

          {ongletMali === "styles" && (Array.isArray(stylesCats) ? stylesCats : []).map((c) => (
            <Link key={c.id} to={`/styles/c/${c.slug}`} className="flex-shrink-0 w-[64px] text-center">
              <div className="rounded-full p-[2.5px] mx-auto w-[58px] h-[58px] bg-gradient-to-br from-[#F5720C] to-[#E0457B]">
                <div className="rounded-full bg-white p-[2px] w-full h-full">
                  {c.photo ? <img src={c.photo} alt="" loading="lazy" className="w-full h-full rounded-full object-cover" /> : <div className="w-full h-full rounded-full bg-orange-50 flex items-center justify-center text-2xl">{c.emoji}</div>}
                </div>
              </div>
              <p className="text-[10px] font-semibold text-[#1B1B1B] truncate mt-1">{c.nom}</p>
              <p className="text-[9px] font-bold text-[#F5720C]">{c.nb ? `${c.nb} style${c.nb > 1 ? "s" : ""}` : "Nouveau"}</p>
            </Link>
          ))}

          {((ongletMali === "mali" && groupesMali.length === 0) ||
            (ongletMali === "soldes" && soldesActifs.length === 0) ||
            (ongletMali === "kisakoshi" && groupesKisa.length === 0) ||
            (ongletMali === "styles" && !(stylesCats || []).length)) && (
            <p className="text-xs text-gray-400 py-6">Rien pour l'instant, revenez bientôt 👀</p>
          )}
        </div>
      </div>

      {/* Ligne de catégories : "Tous les articles" puis les catégories, à faire défiler vers la droite */}
      <div className="flex items-center gap-2 px-3 lg:px-8 pt-4 pb-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          onClick={() => setTiktokOuvert(true)}
          disabled={produits.length === 0}
          className="flex-shrink-0 whitespace-nowrap text-xs font-bold px-3.5 py-1.5 rounded-full bg-[#1B1B1B] text-white flex items-center gap-1.5 disabled:opacity-40"
        >
          <Play size={11} className="text-[#F5720C]" fill="#F5720C" /> TikTok
        </button>
        <button onClick={() => aller(null)} className={classeChip(categorieId === null)}>
          Tous les articles
        </button>
        {categories.map((c) => (
          <button key={c.id} onClick={() => aller(String(c.id))} className={classeChip(categorieId === String(c.id))}>
            {c.nom}
          </button>
        ))}
      </div>
      {categorieId && !sousCatChargee && (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <Loader2 size={28} className="animate-spin text-[#F5720C] mb-2" />
          <p className="text-xs">Chargement...</p>
        </div>
      )}

      {categorieId && sousCatChargee && aSousCategories && (
        <div className="px-3 lg:px-8 pb-2">
          {racineChoisie && (
            <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 mb-2">
              <button onClick={retourCarres} className="text-[#F5720C] flex items-center gap-0.5">
                <ChevronLeft size={12} /> {nomCategorie}
              </button>
              <span>›</span>
              <span className="text-[#1B1B1B]">{racineChoisie.nom}</span>
            </div>
          )}
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {(racineChoisie ? types : racines).map((s) => (
              <Carre
                key={s.id}
                icone={s.icone}
                nom={s.nom}
                onClick={() => (racineChoisie ? aller(categorieId, racineChoisie.id, s.id) : aller(categorieId, s.id))}
              />
            ))}
            <Carre
              icone="🛍️"
              nom="Tous"
              actif
              onClick={() => refResultats.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            />
          </div>
        </div>
      )}
        </>
      )}

      <div ref={refResultats} className="scroll-mt-3" />

      {afficherProduits && enAttente && produits.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <Loader2 size={28} className="animate-spin text-[#F5720C] mb-2" />
          <p className="text-xs">Chargement des articles...</p>
        </div>
      )}

      {afficherProduits && !enAttente && produits.length === 0 && (
        <p className="text-center text-xs text-gray-400 py-10 px-6">
          Aucun article ici pour le moment.
        </p>
      )}

      {produits.length > 0 && (dedans || lienRayon) && (
        <div className="px-3 lg:px-8 pb-2.5 flex flex-wrap gap-2">
          {dedans && (
            <button
              onClick={() => setTiktokOuvert(true)}
              className="flex items-center justify-center gap-1.5 bg-[#1B1B1B] text-white text-xs font-extrabold rounded-xl px-4 py-2.5"
            >
              <Play size={13} className="text-[#F5720C]" fill="#F5720C" /> TikTok
            </button>
          )}
          {lienRayon && (
            <>
              <button
                onClick={partagerRayon}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-[#25D366] text-white text-xs font-extrabold rounded-xl px-4 py-2.5"
              >
                <Share2 size={14} /> Partager « {nomRayon} »
              </button>
              <button
                onClick={copierRayon}
                className="flex items-center justify-center gap-1.5 bg-white border border-gray-200 text-[#1B1B1B] text-xs font-bold rounded-xl px-3 py-2.5"
              >
                {lienCopie ? <Check size={14} className="text-green-600" /> : <Copy size={14} />} {lienCopie ? "Copié" : "Copier le lien"}
              </button>
            </>
          )}
        </div>
      )}

      {tiktokOuvert && (
        <VueTikTok
          produits={produits}
          pageSuivante={page + 1}
          totalPages={totalPages}
          chargerPage={chargerPageTiktok}
          onFermer={() => setTiktokOuvert(false)}
        />
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 px-3 lg:px-8">
        {produits.map((p) => (
          <Link
            key={p.id}
            to={`/boutique/produit/${p.id}`}
            state={{ depuisAccueil: true }}
            className="bg-white rounded-xl overflow-hidden shadow-sm relative"
          >
            {p.sponsorise && (
              <span className="absolute top-1.5 left-1.5 z-10 bg-[#F5720C] text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                Sponsorisé
              </span>
            )}
            <div className="bg-[#F6F6F6] h-24 lg:h-36 flex items-center justify-center text-3xl">
              {p.photo_url ? <img src={p.photo_thumb_url || p.photo_url} className="w-full h-full object-cover" /> : "📦"}
            </div>
            <div className="px-2.5 pt-2 pb-2.5">
              <p className="text-[12px] text-gray-800 font-medium leading-snug" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.nom}</p>
              <p className="text-sm font-extrabold mt-0.5">{fmt(p.prix_gros || p.prix, p.devise)}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <p className="text-[9.5px] text-gray-400 truncate">{p.boutiques?.nom}</p>
                {p.boutiques?.certifiee && <BadgeCheck size={10} className="text-[#F5720C]" />}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {afficherProduits && totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 px-3 pt-4">
          <button
            onClick={() => allerPage(page - 1)}
            disabled={page === 1}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center disabled:opacity-30"
          >
            <ChevronLeft size={16} className="text-[#1B1B1B]" />
          </button>

          {numerosPages()[0] > 1 && <span className="text-xs text-gray-400 px-1">...</span>}

          {numerosPages().map((n) => (
            <button
              key={n}
              onClick={() => allerPage(n)}
              className={`w-8 h-8 rounded-full text-xs font-semibold ${
                n === page ? "bg-[#F5720C] text-white" : "bg-white text-[#1B1B1B]"
              }`}
            >
              {n}
            </button>
          ))}

          {numerosPages()[numerosPages().length - 1] < totalPages && (
            <span className="text-xs text-gray-400 px-1">...</span>
          )}

          <button
            onClick={() => allerPage(page + 1)}
            disabled={page === totalPages}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center disabled:opacity-30"
          >
            <ChevronRight size={16} className="text-[#1B1B1B]" />
          </button>
        </div>
      )}

      {!dedans && (
        <>
      <div className="flex justify-between items-baseline px-3 lg:px-8 pt-4 pb-2">
        <h2 className="text-sm font-extrabold text-[#1B1B1B]">Boutiques populaires</h2>
        <Link to="/boutique/populaires" className="text-[10px] font-bold text-[#F5720C] flex items-center gap-0.5">
          Voir tout <ChevronRight size={12} />
        </Link>
      </div>
      <div className="flex gap-2.5 px-3 lg:px-8 overflow-x-auto">
        {(boutiques || []).slice(0, 10).map((b) => (
          <Link key={b.id} to={`/boutique/${b.id}`} className="flex-shrink-0 w-24 bg-white rounded-xl p-2.5 text-center shadow-sm">
            {b.logo_url ? (
              <img src={b.logo_url} alt={b.nom} className="w-11 h-11 rounded-full object-cover mx-auto mb-1.5" />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#F5720C] text-white font-bold flex items-center justify-center mx-auto mb-1.5">
                {b.nom.slice(0, 2).toUpperCase()}
              </div>
            )}
            <p className="text-[10.5px] font-bold">{b.nom}</p>
            {b.certifiee && (
              <div className="flex items-center justify-center gap-0.5 mt-0.5">
                <BadgeCheck size={9} className="text-[#F5720C]" />
                <span className="text-[7px] font-semibold text-[#F5720C]">Certifiée</span>
              </div>
            )}
            <p className="text-[8.5px] text-gray-400">{b.categories?.nom}{b.ville ? ` · ${b.ville}` : ""}</p>
          </Link>
        ))}
      </div>

      <div className="mx-3 lg:mx-8 mt-4 border-[1.5px] border-dashed border-[#F5720C] rounded-xl p-3.5 flex items-center gap-2.5 bg-[#FFF8F2] max-w-3xl">
        <div className="flex-1">
          <p className="text-xs font-extrabold text-[#1B1B1B]">Vendez sur {marque.nom}</p>
          <p className="text-[10px] text-gray-400">Créez votre boutique gratuitement</p>
        </div>
        <Link to="/boutique/creer" className="bg-[#F5720C] text-white text-xs font-semibold px-3 py-2 rounded-lg">
          Créer
        </Link>
      </div>

      <a
        href={`https://wa.me/243855841999?text=${encodeURIComponent(`Bonjour, je voulais me renseigner sur comment obtenir les produits se trouvant sur ${marque.nom}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mx-3 lg:mx-8 mt-4 border border-gray-200 rounded-xl p-3.5 flex items-center gap-3 bg-white max-w-3xl"
      >
        <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center flex-shrink-0">
          <svg viewBox="0 0 24 24" fill="white" width={20} height={20}>
            <path d="M17.47 14.38c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01s-.52.07-.8.37c-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
            <path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.93-1.47A10 10 0 1 0 12 2zm0 18.2a8.18 8.18 0 0 1-4.17-1.14l-.3-.18-3.1.92.93-3-.2-.31A8.2 8.2 0 1 1 12 20.2z" />
          </svg>
        </div>
        <div>
          <p className="text-xs font-extrabold text-[#1B1B1B]">
            Pour plus d'informations sur les produits, contactez-nous sur WhatsApp
          </p>
          <p className="text-[10px] text-gray-400">Réponse rapide garantie</p>
        </div>
      </a>

        </>
      )}

      {menuOuvert && (
        <div className="fixed inset-0 z-[70] bg-[#F3F3F3] overflow-y-auto">
          <div className="bg-gradient-to-b from-[#F5720C] to-[#C9560A] px-4 pt-4 pb-4 flex items-center justify-between sticky top-0 z-10">
            <div>
              <p className="text-lg font-extrabold text-white leading-tight">Menu</p>
              <p className="text-[12px] text-white/85">Grand marché du Kivu</p>
            </div>
            <button onClick={() => setMenuOuvert(false)} aria-label="Fermer" className="w-10 h-10 rounded-full bg-white/25 flex items-center justify-center">
              <X size={20} className="text-white" />
            </button>
          </div>
          <div className="max-w-xl mx-auto pb-24">
            <CarteSection titre="EXPLORER">
              <LigneMenu to="/nouveautes" onClick={() => setMenuOuvert(false)} icone={<Sparkles size={17} className="text-[#F5720C]" />} titre="Mali mupya" sous="Les nouveautés publiées par les boutiques" badge={nouveautesNonVues ? "Nouveau" : null} />
              <LigneMenu to="/boutique/populaires" onClick={() => setMenuOuvert(false)} icone={<Store size={17} className="text-[#F5720C]" />} titre="Boutiques" sous="Parcourir par catégorie" />
              <LigneMenu to="/kisakoshi" onClick={() => setMenuOuvert(false)} icone={<Briefcase size={17} className="text-[#F5720C]" />} titre="Kisakoshi" />
            </CarteSection>
            <CarteSection titre="MES ACTIVITÉS">
              {maBoutique && (
                <LigneMenu to="/boutique/gerer" onClick={() => setMenuOuvert(false)} icone={<Store size={17} className="text-[#F5720C]" />} titre="Entrer dans ma boutique" sous="Gérer mes articles" />
              )}
              <LigneMenu to="/mes-commandes" onClick={() => setMenuOuvert(false)} icone={<Truck size={17} className="text-[#F5720C]" />} titre="Commandes" sous="Suivre mes commandes" />
              <LigneMenu to="/requete" onClick={() => setMenuOuvert(false)} icone={<Search size={17} className="text-[#F5720C]" />} titre="Requête" sous="Publier ou suivre une demande" />
              <LigneMenu to="/expeditions" onClick={() => setMenuOuvert(false)} icone={<Package size={17} className="text-[#F5720C]" />} titre="Expédition de colis" sous="Envoyer un colis" />
            </CarteSection>
            <CarteSection titre="APPLICATION">
              {!dejaInstalle && (
                <LigneMenu onClick={() => { setMenuOuvert(false); window.dispatchEvent(new Event("tonabk:installer")); }} icone={<Download size={17} className="text-[#F5720C]" />} titre="Installer l'application" />
              )}
              <LigneMenu onClick={() => { setMenuOuvert(false); changerDeVille(marque.autreVilleCle); }} icone={<ChevronRight size={17} className="text-[#F5720C]" />} titre={`Passer vers ${marque.autreMarque}`} />
              <LigneMenu onClick={() => { setMenuOuvert(false); setGuideOuvert(true); }} icone={<Info size={17} className="text-[#F5720C]" />} titre="Aide : comment ça marche ?" />
            </CarteSection>
          </div>
        </div>
      )}

      {guideOuvert && <GuideBienvenue onFermer={fermerGuide} />}

      <Footer />
    </div>
  );
  }
    
