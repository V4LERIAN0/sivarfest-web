// Existing SivarFest marks and accounts are shared where the sponsor also supports Liftmas.
// The trimmed versions remove transparent margins from the existing marks.
// The other five marks come from the organizers' Liftmas partner artwork.
export const sponsors: { name: string; image: string; instagram: string | null; dark?: boolean }[] = [
  { name: "Cascada", image: "cascada.png", instagram: "lacascada_sv" },
  { name: "PRO", image: "pro-trim.webp", instagram: "productos_prosnacks" },
  { name: "El Granjero", image: "el-granjero.webp", dark: true, instagram: "huevoselgranjero" },
  { name: "Nutri Center", image: "nutricenter-trim.webp", instagram: "tunutricenter" },
  { name: "TOSH", image: "tosh.webp", dark: true, instagram: "toshbienestar" },
  { name: "Go Green", image: "go-green.webp", dark: true, instagram: "gogreensv" },
  { name: "Vive+ Fresh", image: "viva.png", dark: true, instagram: "vivefreshsv" },
  { name: "Crêpe Lovers", image: "crepe-lovers.webp", dark: true, instagram: "crepelovers" },
  { name: "Taquería Los Sánchez", image: "sanchez-trim.webp", instagram: "taquerialossanchez" },
  { name: "RUCO Coffee Spot", image: "ruco.webp", dark: true, instagram: "ruco_coffee" },
];
