const COULEURS = ["#F5720C", "#E0457B", "#7B61FF", "#1E88E5", "#00A68C", "#C9560A"];
export default function AvatarMembre({ profil, taille = 36 }) {
  const nom = profil?.pseudo || "?";
  if (profil?.officiel) {
    return (
      <div style={{ width: taille, height: taille, fontSize: taille * 0.36 }} className="rounded-full bg-[#F5720C] text-white font-extrabold flex items-center justify-center flex-shrink-0">Tb</div>
    );
  }
  const couleur = COULEURS[[...nom].reduce((a, c) => a + c.charCodeAt(0), 0) % COULEURS.length];
  return profil?.avatar_url ? (
    <img src={profil.avatar_url} alt="" loading="lazy" style={{ width: taille, height: taille }} className="rounded-full object-cover flex-shrink-0" />
  ) : (
    <div style={{ width: taille, height: taille, background: couleur, fontSize: taille * 0.4 }} className="rounded-full text-white font-extrabold flex items-center justify-center flex-shrink-0">
      {nom.slice(0, 2).toUpperCase()}
    </div>
  );
}
