// Moteur : rendre(t) dessine l'image exacte à la seconde t. Aucune animation ne dépend de l'horloge.
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mel = (a, b, k) => a + (b - a) * k;
const E = {
  lin: (t) => t, out: (t) => 1 - (1 - t) ** 3, out5: (t) => 1 - (1 - t) ** 5, in: (t) => t ** 3,
  io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  rebond: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};
/** Avancement de 0 à 1 entre les secondes a et b. */
const P = (t, a, b, e = E.out) => e(borne((t - a) / (b - a)));
function S(el, { x = 0, y = 0, s = 1, r = 0, op, sx, sy }) {
  if (!el) return;
  el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx ?? s},${sy ?? s})`;
  if (op !== undefined) el.style.opacity = op;
}
const scenes = [], ecrans = [];
/** Une scène : `dessiner(t, s)` reçoit les secondes depuis son début. */
function scene(t0, t1, html, dessiner, { fondu = 0.35 } = {}) {
  const el = document.createElement("section");
  el.className = "scene";
  el.innerHTML = html;
  document.getElementById("film").append(el);
  scenes.push({ t0, t1, el, dessiner, fondu, q: (x) => el.querySelector(x), qa: (x) => [...el.querySelectorAll(x)] });
}
/** Un vrai écran de l'application, dans sa propre fenêtre de l × h pixels, agrandi `z` fois. */
function ecran(id, l, h, z, corps) {
  ecrans.push({ id, corps });
  return `<div class="vitre" style="width:${l * z}px;height:${h * z}px"><iframe data-ecran="${id}" width="${l}" height="${h}" style="transform:scale(${z})"></iframe></div>`;
}
const dans = (id) => document.querySelector(`[data-ecran="${id}"]`).contentDocument;

// ---------- Sous-titres ----------
let sousTitres = [];
/** À partir des mots minutés : une phrase à la fois. */
function sousTitrer(reperes, debuts) {
  for (const r of reperes) {
    if (typeof SANS_SOUS_TITRE !== "undefined" && SANS_SOUS_TITRE.includes(r.id)) continue; // déjà écrit à l'image
    const T = debuts[r.id];
    let mots = [], de = 0;
    // Une phrase trop longue pour une ligne se coupe à la virgule.
    const longue = (i) => { let n = 0; for (let j = i; j < r.mots.length; j++) { n += r.mots[j][0].length + 1; if (/[.?!]$/.test(r.mots[j][0])) break; } return n + mots.slice(0, -1).join(" ").length > 84; };
    r.mots.forEach(([m, a, b], i) => {
      if (!mots.length) de = a;
      mots.push(m);
      const suivant = r.mots[i + 1]?.[0];
      if (!(/[.?!]$/.test(m) || (/,$/.test(m) && longue(i))) || /^[?!:]/.test(suivant ?? "")) return;
      sousTitres.push({ a: T + de - 0.08, b: T + b + 0.35, meme: /Adjoua|Esaïe|Koffi|Keli|Aissatou/.test(r.voix), texte: mots.join(" ").replace(/ ([?!:])/g, "\u00a0$1").replace(/Mon Tour/g, "MonTour").replace(/A, douze/g, "A012").replace("Guichet deux", "Guichet 2").replace("guichet deux", "guichet 2").replace("C, huit", "C008").replace("Bureau deux", "Bureau 2") });
      mots = [];
    });
  }
  sousTitres.forEach((x, i) => { const s = sousTitres[i + 1]; if (s) x.b = Math.min(s.a, Math.max(x.b, s.a - x.b < 0.5 ? s.a : x.b)); });
}

async function pret() {
  await Promise.all(ecrans.map(({ id, corps }) => new Promise((ok) => {
    const f = document.querySelector(`[data-ecran="${id}"]`), d = f.contentDocument;
    d.open();
    d.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><link rel="stylesheet" href="/video/commun/app.css"><link rel="stylesheet" href="/video/commun/polices.css"></head><body>${corps}</body></html>`);
    d.close();
    const fin = () => d.fonts.load("700 20px Sansation").then(() => Promise.all([d.fonts.load("400 20px Sansation"), d.fonts.load("500 20px Kumbh"), d.fonts.ready, ...[...d.querySelectorAll("iframe")].map((x) => { const f2 = x.contentDocument.fonts; return Promise.all([f2.load("700 20px Sansation"), f2.load("400 20px Sansation"), f2.load("500 20px Kumbh"), f2.ready]); })])).then(ok);
    if (d.readyState === "complete") fin(); else f.contentWindow.addEventListener("load", fin);
  })));
  await Promise.all([document.fonts.load("700 20px Sansation"), document.fonts.load("600 20px Kumbh")]);
  await document.fonts.ready;
}
function rendre(t) {
  for (const s of scenes) {
    const vu = t >= s.t0 && t < s.t1 + 0.36; // la scène reste derrière pendant le fondu de la suivante
    s.el.style.visibility = vu ? "visible" : "hidden";
    if (!vu) continue;
    s.el.style.opacity = s.fondu ? P(t, s.t0, s.t0 + s.fondu, E.lin) : 1;
    s.dessiner(t - s.t0, s);
  }
  const st = document.getElementById("soustitre"), x = sousTitres.find((c) => t >= c.a && t < c.b);
  st.style.visibility = x ? "visible" : "hidden";
  if (x) { st.textContent = x.texte; st.className = x.meme ? "meme" : ""; }
}
