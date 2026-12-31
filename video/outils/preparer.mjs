// Prépare ce que les vidéos partagent : la feuille de style de l'application et les QR codes.
// Usage, depuis la racine du projet : node video/outils/preparer.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import tailwind from "@tailwindcss/postcss";
import QRCode from "qrcode";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as fa from "react-icons/fa6";
import * as lu from "react-icons/lu";
const require = createRequire(createRequire(import.meta.url).resolve("@tailwindcss/postcss"));
const postcss = require("postcss");

const de = resolve("src/app/globals.css");
const css = readFileSync(de, "utf8").replace('@source not "../../archive";', '@source not "../../archive";\n@source "../../video/commun";');
const r = await postcss([tailwind()]).process(css, { from: de });
writeFileSync("video/commun/app.css", r.css);

const svg = (t) => QRCode.toString(t, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
const ic = Object.fromEntries(Object.entries({ canne: fa.FaPersonCane, enceinte: fa.FaPersonPregnant, fauteuil: fa.FaWheelchair, horloge: lu.LuClock, papiers: lu.LuFileText, cloche: lu.LuBellRing, cadenas: lu.LuLock, sansnom: lu.LuUserX, sanstel: lu.LuPhoneOff, accueil: lu.LuConciergeBell, caisse: lu.LuBanknote, docteur: lu.LuStethoscope, coche: lu.LuCheck, tampon: lu.LuStamp, calendrier: lu.LuCalendarDays, crayon: lu.LuPencilLine, photo: lu.LuCamera, tasse: lu.LuCoffee, fleche: lu.LuArrowRight, muet: lu.LuVolumeX, content: lu.LuSmile, triste: lu.LuFrown, bebe: lu.LuBaby, tableur: lu.LuTable, groupe: lu.LuUsers, dossier: lu.LuFolderLock, telephone: lu.LuPhone })
  .map(([k, I]) => [k, renderToStaticMarkup(createElement(I, { size: "100%" }))]));
const qr = { site: await svg("https://montour-ci.onrender.com") };
writeFileSync("video/commun/qr.js", `// Produit par outils/preparer.mjs\nconst QR = ${JSON.stringify(qr)};\nconst IC = ${JSON.stringify(ic)};\n`);
console.log("app.css", r.css.length, "octets");
