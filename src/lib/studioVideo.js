// Moteur du Studio vidéo : fabrique une vidéo publicitaire verticale (720×1280) À PARTIR DE PHOTOS,
// directement dans le téléphone (canvas + MediaRecorder). Aucune dépendance, aucun serveur.
export const LARGEUR = 720;
export const HAUTEUR = 1280;

export const STYLES = {
  orange: { nom: "Orange TonaBk", fond1: "#F5720C", fond2: "#B84E00", texte: "#FFFFFF", accent: "#1B1B1B", badge: "#FFFFFF", badgeTexte: "#F5720C" },
  noir:   { nom: "Noir élégant",  fond1: "#1A1A1A", fond2: "#000000", texte: "#FFFFFF", accent: "#F5720C", badge: "#F5720C", badgeTexte: "#FFFFFF" },
  promo:  { nom: "Promo rouge",   fond1: "#D62828", fond2: "#7A0000", texte: "#FFFFFF", accent: "#FFD60A", badge: "#FFD60A", badgeTexte: "#7A0000" },
};
export const MUSIQUES = { joyeux: "Joyeuse", doux: "Douce", aucune: "Sans musique" };

const DUREE_INTRO = 2.0, DUREE_PHOTO = 2.7, DUREE_FIN = 3.4;
export const dureeTotale = (nbPhotos) => DUREE_INTRO + nbPhotos * DUREE_PHOTO + DUREE_FIN;

export function formatVideoSupporte() {
  if (typeof MediaRecorder === "undefined") return null;
  const candidats = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2",
    "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm",
  ];
  return candidats.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) || null;
}
export const studioDisponible = () =>
  typeof document !== "undefined" && typeof HTMLCanvasElement !== "undefined" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function" && !!formatVideoSupporte();

// Charge une photo et la réduit (le dessin à 30 images/s doit rester fluide même avec une photo de 12 Mpx)
export function chargerPhoto(fichier, tailleMax = 1280) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(fichier);
    img.onload = () => {
      const r = Math.min(1, tailleMax / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * r)); c.height = Math.max(1, Math.round(img.height * r));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Photo illisible")); };
    img.src = url;
  });
}

const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function rectArrondi(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function lignesDe(ctx, texte, largeurMax) {
  const mots = String(texte || "").split(/\s+/).filter(Boolean), lignes = [];
  let l = "";
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeurMax && l) { lignes.push(l); l = m; } else l = essai;
  }
  if (l) lignes.push(l);
  return lignes;
}

function texteCentre(ctx, texte, x, y, taille, largeurMax, interligne = 1.18, maxLignes = 3) {
  ctx.font = `800 ${taille}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
  let ls = lignesDe(ctx, texte, largeurMax);
  if (ls.length > maxLignes) { ls = ls.slice(0, maxLignes); ls[maxLignes - 1] = ls[maxLignes - 1].replace(/\s*\S*$/, "…"); }
  ls.forEach((l, i) => ctx.fillText(l, x, y + i * taille * interligne));
  return ls.length * taille * interligne;
}

function dessinerPhoto(ctx, src, x, y, w, h, zoom, decalage) {
  const ratio = Math.max(w / src.width, h / src.height) * zoom;
  const dw = src.width * ratio, dh = src.height * ratio;
  ctx.drawImage(src, x + (w - dw) / 2 + decalage * (dw - w) / 2, y + (h - dh) / 2, dw, dh);
}

// Dessine l'image de la vidéo à l'instant t (secondes)
export function dessiner(ctx, t, o) {
  const { photos, style: nomStyle, boutique, nom, prix, devise, accroche, lignes, tel } = o;
  const S = STYLES[nomStyle] || STYLES.orange;
  const W = LARGEUR, H = HAUTEUR;
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";

  const f = ctx.createLinearGradient(0, 0, 0, H); f.addColorStop(0, S.fond1); f.addColorStop(1, S.fond2);
  ctx.fillStyle = f; ctx.fillRect(0, 0, W, H);

  const debutFin = DUREE_INTRO + photos.length * DUREE_PHOTO;
  const prixTxt = prix ? `${prix} ${devise || "USD"}` : "";

  // ── Introduction ──
  if (t < DUREE_INTRO) {
    const u = ease(t / 0.7);
    ctx.save(); ctx.globalAlpha = u; ctx.translate(W / 2, H / 2 - 40); ctx.scale(0.85 + 0.15 * u, 0.85 + 0.15 * u);
    rectArrondi(ctx, -170, -250, 340, 70, 35); ctx.fillStyle = S.badge; ctx.fill();
    ctx.fillStyle = S.badgeTexte; ctx.font = "800 34px system-ui, Arial, sans-serif"; ctx.fillText("NOUVEAUTÉ", 0, -202);
    ctx.fillStyle = S.texte; texteCentre(ctx, boutique || "TonaBk", 0, -80, 84, 620, 1.1, 3);
    if (accroche) { ctx.fillStyle = S.accent === "#1B1B1B" ? "#FFE9D6" : S.accent; ctx.globalAlpha = u * ease((t - 0.6) / 0.6); texteCentre(ctx, accroche, 0, 190, 44, 600, 1.2, 3); }
    ctx.restore();
    return;
  }

  // ── Fin : nom, prix, contact ──
  if (t >= debutFin) {
    const u = ease((t - debutFin) / 0.6);
    ctx.save(); ctx.globalAlpha = u; ctx.translate(0, (1 - u) * 60);
    ctx.fillStyle = S.texte; const hN = texteCentre(ctx, nom || "", W / 2, 250, 66, 620, 1.12, 3);
    if (prixTxt) {
      const y0 = 250 + hN + 40;
      rectArrondi(ctx, W / 2 - 250, y0, 500, 130, 65); ctx.fillStyle = S.badge; ctx.fill();
      ctx.fillStyle = S.badgeTexte; ctx.font = "900 72px system-ui, Arial, sans-serif"; ctx.fillText(prixTxt, W / 2, y0 + 92);
    }
    ctx.fillStyle = S.texte; ctx.font = "700 40px system-ui, Arial, sans-serif";
    ctx.fillText("Commandez dès maintenant", W / 2, 760);
    if (tel) {
      rectArrondi(ctx, 60, 810, W - 120, 110, 55); ctx.fillStyle = "#25D366"; ctx.fill();
      ctx.fillStyle = "#FFFFFF"; ctx.font = "800 44px system-ui, Arial, sans-serif";
      const lw = ctx.measureText(`WhatsApp ${tel}`).width, taille = Math.min(44, Math.floor(44 * (W - 170) / lw));
      ctx.font = `800 ${taille}px system-ui, Arial, sans-serif`; ctx.fillText(`WhatsApp ${tel}`, W / 2, 865 + taille * 0.36);
    }
    ctx.fillStyle = S.texte; ctx.font = "800 54px system-ui, Arial, sans-serif"; ctx.fillText("tonabk.com", W / 2, 1060);
    ctx.globalAlpha = u * 0.8; ctx.font = "600 30px system-ui, Arial, sans-serif"; ctx.fillText("Le grand marché du Kivu", W / 2, 1110);
    ctx.restore();
    return;
  }

  // ── Une photo ──
  const k = Math.min(photos.length - 1, Math.floor((t - DUREE_INTRO) / DUREE_PHOTO));
  const local = t - DUREE_INTRO - k * DUREE_PHOTO;
  const u = local / DUREE_PHOTO;
  const entree = ease(local / 0.45), sortie = clamp01((DUREE_PHOTO - local) / 0.3);
  const alpha = Math.min(entree, k === photos.length - 1 ? 1 : sortie);

  ctx.save(); ctx.globalAlpha = alpha;
  // fond : la photo agrandie et assombrie
  dessinerPhoto(ctx, photos[k], 0, 0, W, H, 1.6, 0);
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, W, H);
  // cadre
  const fx = 40, fy = 150, fw = W - 80, fh = 830;
  ctx.save(); rectArrondi(ctx, fx, fy, fw, fh, 36); ctx.clip();
  dessinerPhoto(ctx, photos[k], fx, fy, fw, fh, 1.0 + 0.1 * u, (k % 2 ? -1 : 1) * (u - 0.5) * 0.6);
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = S.badge; rectArrondi(ctx, fx, fy, fw, fh, 36); ctx.stroke();

  // boutique en haut
  ctx.fillStyle = S.texte; ctx.font = "800 40px system-ui, Arial, sans-serif"; ctx.fillText(boutique || "TonaBk", W / 2, 100);
  // prix
  if (prixTxt) {
    const p = ease((local - 0.4) / 0.4);
    ctx.save(); ctx.translate(W - 60 - 130, fy + fh - 10); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p); ctx.globalAlpha = alpha * p;
    rectArrondi(ctx, -150, -50, 300, 100, 50); ctx.fillStyle = S.badge; ctx.fill();
    ctx.fillStyle = S.badgeTexte; ctx.font = "900 46px system-ui, Arial, sans-serif"; ctx.fillText(prixTxt, 0, 16);
    ctx.restore();
  }
  // phrase
  const ligne = (lignes && lignes.length ? lignes[k % lignes.length] : "") || (k === 0 ? nom : "");
  if (ligne) {
    const p = ease((local - 0.25) / 0.5);
    ctx.save(); ctx.globalAlpha = alpha * p; ctx.translate(0, (1 - p) * 40);
    ctx.fillStyle = S.texte; texteCentre(ctx, ligne, W / 2, 1100, 50, 620, 1.15, 2);
    ctx.restore();
  }
  ctx.restore();
}

// ── Musique de fond générée dans le téléphone (aucun fichier audio) ──
const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
function jouerMusique(ac, sortie, type, duree) {
  const t0 = ac.currentTime + 0.05;
  const maitre = ac.createGain(); maitre.connect(sortie);
  maitre.gain.setValueAtTime(0.0001, t0); maitre.gain.linearRampToValueAtTime(0.5, t0 + 0.6);
  maitre.gain.setValueAtTime(0.5, t0 + duree - 1.4); maitre.gain.linearRampToValueAtTime(0.0001, t0 + duree - 0.05);
  const tempo = type === "doux" ? 78 : 112, temps = 60 / tempo;
  const accords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; // Do – La mineur – Fa – Sol
  const bruit = (() => { const b = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const note = (freq, debut, long, forme, vol, filtre) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = forme; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, debut); g.gain.linearRampToValueAtTime(vol, debut + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, debut + long);
    let n = o; if (filtre) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = filtre; o.connect(f); n = f; }
    n.connect(g); g.connect(maitre); o.start(debut); o.stop(debut + long + 0.05);
  };
  const mesures = Math.ceil(duree / (temps * 4));
  for (let m = 0; m < mesures; m++) {
    const accord = accords[m % 4], d = t0 + m * temps * 4;
    accord.forEach((n) => note(NOTE(n), d, temps * 4, type === "doux" ? "sine" : "triangle", type === "doux" ? 0.11 : 0.08, 1800));
    note(NOTE(accord[0] - 24), d, temps * 2, "sine", 0.22);
    for (let i = 0; i < (type === "doux" ? 8 : 16); i++) {
      const pas = type === "doux" ? temps / 2 : temps / 4;
      const n = accord[i % 3] + (i % 6 === 5 ? 12 : 12);
      note(NOTE(n + (i % 4 === 3 ? 12 : 0)), d + i * pas, pas * 1.6, type === "doux" ? "sine" : "square", type === "doux" ? 0.05 : 0.035, 2400);
    }
    if (type !== "doux") {
      for (let b = 0; b < 4; b++) {
        const kick = ac.createOscillator(), kg = ac.createGain(); const d2 = d + b * temps;
        kick.frequency.setValueAtTime(140, d2); kick.frequency.exponentialRampToValueAtTime(45, d2 + 0.12);
        kg.gain.setValueAtTime(0.4, d2); kg.gain.exponentialRampToValueAtTime(0.0001, d2 + 0.16);
        kick.connect(kg); kg.connect(maitre); kick.start(d2); kick.stop(d2 + 0.2);
        const s = ac.createBufferSource(), sg = ac.createGain(), hp = ac.createBiquadFilter(); const d3 = d2 + temps / 2;
        s.buffer = bruit; hp.type = "highpass"; hp.frequency.value = 7000; sg.gain.setValueAtTime(0.07, d3); sg.gain.exponentialRampToValueAtTime(0.0001, d3 + 0.06);
        s.connect(hp); hp.connect(sg); sg.connect(maitre); s.start(d3); s.stop(d3 + 0.1);
      }
    }
  }
}

// Fabrique la vidéo. Retourne { blob, mime, duree, miniature (JPEG) }.
//   canvas : élément <canvas> (affiché à l'écran pendant la création)
//   o      : { photos:[canvas], style, musique, boutique, nom, prix, devise, accroche, lignes, tel }
export async function creerVideo(canvas, o, onProgres = () => {}) {
  const mime = formatVideoSupporte();
  if (!mime) throw new Error("Ce navigateur ne sait pas créer de vidéo. Utilisez Chrome ou Safari à jour.");
  if (!o.photos?.length) throw new Error("Ajoutez au moins une photo");
  canvas.width = LARGEUR; canvas.height = HAUTEUR;
  const ctx = canvas.getContext("2d");
  const duree = dureeTotale(o.photos.length);
  dessiner(ctx, 0, o);

  const flux = canvas.captureStream(30);
  let ac = null;
  if (o.musique && o.musique !== "aucune") {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") await ac.resume();
      const dest = ac.createMediaStreamDestination();
      jouerMusique(ac, dest, o.musique, duree);
      dest.stream.getAudioTracks().forEach((p) => flux.addTrack(p));
    } catch { ac = null; }
  }

  const morceaux = [];
  const rec = new MediaRecorder(flux, { mimeType: mime, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 });
  rec.ondataavailable = (e) => { if (e.data && e.data.size) morceaux.push(e.data); };
  const fini = new Promise((resolve, reject) => { rec.onstop = resolve; rec.onerror = (e) => reject(e.error || new Error("Enregistrement impossible")); });
  rec.start(500);

  await new Promise((resolve) => {
    const debut = performance.now();
    const boucle = () => {
      const t = (performance.now() - debut) / 1000;
      dessiner(ctx, Math.min(t, duree - 0.001), o);
      onProgres(Math.min(1, t / duree));
      if (t >= duree) return resolve();
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  });
  await new Promise((r) => setTimeout(r, 150));
  rec.stop(); await fini;
  flux.getTracks().forEach((p) => p.stop());
  if (ac) { try { await ac.close(); } catch {} }

  const base = mime.split(";")[0];
  const blob = new Blob(morceaux, { type: base });
  if (blob.size < 2000) throw new Error("La vidéo est vide, réessayez");

  dessiner(ctx, DUREE_INTRO + 0.9, o);
  const miniature = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  return { blob, mime: base, duree, miniature };
}
