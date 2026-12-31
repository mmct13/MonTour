// Mouvements, doigt qui touche, ouverture et fermeture communes à la série.
const marche = (t, a, b) => { const k = t > a && t < b ? 1 : 0; return { y: -Math.abs(Math.sin(t * 8)) * 9 * k, r: Math.sin(t * 8) * 1.6 * k }; };
/** Fait bouger la bouche pendant les mots. */
function parler(s, t, a, b) {
  const ouverte = t > a && t < b && Math.sin(t * 21) + Math.sin(t * 13.7) > -0.2;
  s.qa(".meme-parle .parle").forEach((x) => x.setAttribute("fill", ouverte ? "#3a1712" : "none"));
  s.qa(".meme-parle .bouche").forEach((x) => x.setAttribute("stroke", ouverte ? "none" : "#3a1712"));
}
const doigt = (id) => `<svg class="abs ${id}" width="90" height="90" viewBox="0 0 90 90"><circle class="onde" cx="45" cy="45" r="30" fill="none" stroke="#ff8a1f" stroke-width="7"/><circle cx="45" cy="45" r="17" fill="#ff8a1f" stroke="#fff" stroke-width="5"/></svg>`;
/** Un doigt qui touche en x, y à la seconde t0. */
function toucher(s, id, t, t0, x, y) {
  const el = s.q("." + id), k = P(t, t0 - 0.45, t0 - 0.05, E.io), o = P(t, t0, t0 + 0.45);
  S(el, { x: x - 45 + (1 - k) * 90, y: y - 45 + (1 - k) * 110, s: t > t0 - 0.05 && t < t0 + 0.1 ? 0.86 : 1, op: t < t0 - 0.45 || t > t0 + 0.5 ? 0 : Math.min(k * 2, 1 - P(t, t0 + 0.3, t0 + 0.5)) });
  el.querySelector(".onde").setAttribute("r", 17 + o * 26);
  el.querySelector(".onde").setAttribute("opacity", t > t0 ? 1 - o : 0);
}
/** Le centre d'un élément d'un écran de l'application, dans l'image du film. `fx` : 0 à gauche, 1 à droite. */
function centre(id, sel, fx = 0.5) {
  const f = document.querySelector(`[data-ecran="${id}"]`), c = f.getBoundingClientRect(), z = c.width / f.width, r = f.contentDocument.querySelector(sel).getBoundingClientRect();
  return [c.left + (r.left + r.width * fx) * z, c.top + (r.top + r.height / 2) * z];
}
/** Un téléphone qui contient plusieurs pages ; `montrer` choisit laquelle. */
const telephone = (pages, style, plus = "", z = 1.1) => `<div class="telephone" style="${style}"><div style="position:relative;width:${400 * z}px;height:${784 * z}px;border-radius:45px;overflow:hidden">${pages.map(([id, corps]) => `<div class="page abs" data-page="${id}" style="left:0;top:0">${ecran(id, 400, 784, z, corps)}</div>`).join("")}
  <div class="abs barre" style="left:0;right:0;top:0;height:46px;padding:14px 28px 0;z-index:4;background:#00664a;display:flex;justify-content:space-between;color:#fff;font-size:20px;font-weight:700"><span class="heureTel"></span><svg width="52" height="20" viewBox="0 0 52 20"><path d="M0 18V12h4v6zM6 18V8h4v10zM12 18V4h4v14z" fill="#fff"/><rect x="24" y="4" width="24" height="13" rx="3" fill="none" stroke="#fff" stroke-width="2"/><path d="M27 7h15v7H27zM49 8h2v5h-2z" fill="#fff"/></svg></div>${plus}</div></div>`;
const avisTel = (titre, texte, cl = "avis") => `<div class="abs ${cl}" style="left:12px;right:12px;top:52px;padding:18px 20px;border-radius:24px;background:#fff;box-shadow:0 14px 34px rgb(0 0 0 / .32);display:flex;gap:16px;align-items:center;z-index:3"><img src="/public/icone-192.png" width="60" height="60" style="border-radius:14px"><div style="line-height:1.25"><div style="font-size:18px;color:#4b5b54">MonTour</div><div style="font-size:23px;font-weight:750">${titre}</div><div style="font-size:19px">${texte}</div></div></div>`;
/** `suite` : [[page, seconde où elle arrive], …]. La nouvelle page glisse depuis la droite. */
function montrer(s, t, suite) {
  s.qa(".page").forEach((e) => {
    const i = suite.findIndex(([p]) => p === e.dataset.page), l = e.offsetWidth;
    if (i < 0) { e.style.visibility = "hidden"; return; }
    const de = suite[i][1], a = suite[i + 1]?.[1] ?? Infinity;
    e.style.visibility = t >= de && t < a + 0.35 ? "visible" : "hidden";
    e.style.zIndex = i;
    S(e, { x: i ? (1 - P(t, de, de + 0.35)) * l : 0 });
  });
}
const defiler = (id, y) => document.querySelector(`[data-ecran="${id}"]`).contentWindow.scrollTo(0, y);

function ouverture(t1, titre) {
  scene(0, t1, `<div class="plein" style="background:#00664a"></div>
    <div class="abs m" style="left:0;top:270px;width:1920px;display:flex;justify-content:center;align-items:center;gap:26px;color:#fff"><div style="width:128px">${logo(true, "")}</div><div class="titre" style="font-size:108px">MonTour</div></div>
    <div class="abs pagne b" style="left:0;top:478px;width:1920px;height:66px"></div>
    <div class="abs titre n" style="left:160px;top:610px;width:1600px;text-align:center;color:#fff;font-size:92px;text-wrap:balance">${titre}</div>`, (t, s) => {
    S(s.q(".m"), { y: (1 - P(t, 0.05, 0.6)) * 40, op: P(t, 0.05, 0.5) });
    s.q(".b").style.clipPath = `inset(0 ${(1 - P(t, 0.3, 1.2, E.io)) * 100}% 0 0)`;
    S(s.q(".n"), { y: (1 - P(t, 0.6, 1.2)) * 50, op: P(t, 0.6, 1.1) });
  }, { fondu: 0 });
}
function fermeture(t0, t1) {
  scene(t0, t1, `<div class="plein" style="background:#00664a"></div><div class="abs pagne" style="left:0;top:0;width:1920px;height:66px"></div><div class="abs pagne" style="left:0;top:1014px;width:1920px;height:66px"></div>
    <div class="abs g" style="left:170px;top:0;width:1000px;height:1080px;display:flex;flex-direction:column;justify-content:center;color:#fff">
      <div style="display:flex;align-items:center;gap:28px"><div style="width:140px">${logo(true, "")}</div><div class="titre" style="font-size:130px">MonTour</div></div>
      <div class="titre" style="font-size:52px;margin-top:40px">montour-ci.onrender.com</div><div style="font-size:42px;font-weight:700;margin-top:34px">+225 07 88 20 78 18</div><div style="font-size:32px;margin-top:2px">Téléphone et WhatsApp</div></div>
    <div class="abs c" style="left:1230px;top:270px;width:520px;border-radius:30px;background:#fff;padding:50px;line-height:0">${QR.site}</div><div class="plein noir" style="background:#0f211a"></div>`, (t, s) => {
    S(s.q(".g"), { y: (1 - P(t, 0.1, 0.8, E.out5)) * 50, op: P(t, 0.1, 0.6) }); S(s.q(".c"), { y: (1 - P(t, 0.3, 1, E.out5)) * 80, op: P(t, 0.3, 0.8) });
    s.q(".noir").style.opacity = P(t, t1 - t0 - 0.5, t1 - t0 - 0.05, E.lin);
  });
}
/** Un anneau orange posé par-dessus un élément d'un écran, pour le montrer sans toucher à l'écran lui-même. */
const anneau = (id) => `<div class="abs ${id}" style="left:0;top:0;border:9px solid #ff8a1f;border-radius:22px;opacity:0"></div>`;
function entourer(s, cl, t, a, b, id, sel) {
  const e = s.q("." + cl);
  if (t < a || t > b) { e.style.opacity = 0; return; }
  const f = document.querySelector(`[data-ecran="${id}"]`), c = f.getBoundingClientRect(), z = c.width / f.width, r = f.contentDocument.querySelector(sel).getBoundingClientRect(), m = 14 + 4 * Math.sin((t - a) * 6);
  Object.assign(e.style, { left: `${c.left + r.left * z - m}px`, top: `${c.top + r.top * z - m}px`, width: `${r.width * z + 2 * m}px`, height: `${r.height * z + 2 * m}px`, opacity: Math.min(P(t, a, a + 0.2, E.lin), 1 - P(t, b - 0.2, b, E.lin)) });
}
/** Une grande image à côté du téléphone, pour ceux qui ne lisent pas. */
const carton = (cl, ic, texte, haut = 330, taille = 150) => `<div class="abs carton ${cl}" style="left:940px;top:${haut}px;width:340px;padding:30px 20px 26px;border-radius:26px;background:#fff;text-align:center;box-shadow:0 18px 0 -8px rgb(15 33 26 / .18)"><div style="width:${taille}px;height:${taille}px;margin:0 auto;color:#00664a;line-height:0">${IC[ic]}</div><div class="titre" style="font-size:38px;margin-top:16px">${texte}</div></div>`;
const cartonPetit = (cl, ic, texte, haut) => `<div class="abs carton ${cl}" style="left:930px;top:${haut}px;width:350px;padding:20px 24px;border-radius:24px;background:#fff;display:flex;align-items:center;gap:22px;box-shadow:0 16px 0 -8px rgb(15 33 26 / .18)"><div style="width:112px;height:112px;flex:none;color:#00664a;line-height:0">${IC[ic]}</div><div class="titre" style="font-size:33px">${texte}</div></div>`;
/** Un carton qui apparaît à la seconde a et part à la seconde b. */
function paraitre(s, cl, t, a, b) { const e = s.q("." + cl); S(e, { s: 0.7 + 0.3 * P(t, a, a + 0.4, E.rebond), op: Math.min(P(t, a, a + 0.2, E.lin), 1 - P(t, b - 0.2, b, E.lin)) }); }
/** Une horloge ronde. `regler` la met à l'heure, en minutes depuis minuit ; `arc` colorie les minutes passées depuis l'heure pile. */
const horloge = (cl, style) => `<div class="abs ${cl}" style="${style}"><svg viewBox="0 0 200 200" overflow="visible"><circle cx="100" cy="100" r="96" fill="#fff" stroke="#0f211a" stroke-width="8"/><circle class="secteur" cx="100" cy="100" r="40" fill="none" stroke="#ff8a1f" stroke-width="80" pathLength="60" stroke-dasharray="0 60" transform="rotate(-90 100 100)"/>${Array.from({ length: 12 }, (_, i) => `<path d="M100 14v${i % 3 ? 9 : 17}" stroke="#0f211a" stroke-width="${i % 3 ? 4 : 7}" transform="rotate(${i * 30} 100 100)"/>`).join("")}<path class="h" d="M100 100V54" stroke="#0f211a" stroke-width="11" stroke-linecap="round"/><path class="m" d="M100 100V28" stroke="#00664a" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="100" r="8" fill="#0f211a"/></svg></div>`;
function regler(s, cl, minutes, arc = 0) {
  const e = s.q("." + cl);
  e.querySelector(".h").setAttribute("transform", `rotate(${minutes / 2} 100 100)`); e.querySelector(".m").setAttribute("transform", `rotate(${minutes * 6} 100 100)`);
  e.querySelector(".secteur").setAttribute("stroke-dasharray", `${arc} 60`);
}
