// Dans le conteneur montour-video : node son.mjs v1 -> /sortie/son.wav (voix, petits sons, musique de balafon jouée ici, sans droits d'auteur).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const nom = process.argv[2], src = readFileSync(`/projet/video/${nom}/scenes.js`, "utf8");
const DEBUTS = Function(`return ${/const DEBUTS = (\{.*?\});/s.exec(src)[1]}`)(), DUREE = Number(/const DUREE = ([\d.]+)/.exec(src)[1]);
const reglages = existsSync(`/projet/video/${nom}/sons.json`) ? JSON.parse(readFileSync(`/projet/video/${nom}/sons.json`, "utf8")) : {};
const F = 48000, N = Math.ceil(DUREE * F);

/** Une lame de balafon : bois sec, un peu de bourdonnement de calebasse. */
function frapper(buf, t, freq, force, tenue = 0.42) {
  const de = Math.round(t * F), n = Math.round(tenue * 4 * F);
  for (let i = 0; i < n && de + i < buf.length; i++) {
    if (de + i < 0) continue;
    const x = i / F, w = 2 * Math.PI * freq * x, attaque = Math.min(1, x / 0.003);
    buf[de + i] += force * attaque * (Math.sin(w) * Math.exp(-x / (tenue * 0.55)) + 0.28 * Math.sin(3.93 * w) * Math.exp(-x / 0.07) + 0.1 * Math.sin(9.2 * w) * Math.exp(-x / 0.025) + 0.05 * Math.sin(2.01 * w) * Math.exp(-x / 0.2));
  }
}
function wav(chemin, buf) {
  const o = Buffer.alloc(44 + buf.length * 2);
  o.write("RIFF", 0); o.writeUInt32LE(36 + buf.length * 2, 4); o.write("WAVEfmt ", 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22);
  o.writeUInt32LE(F, 24); o.writeUInt32LE(F * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write("data", 36); o.writeUInt32LE(buf.length * 2, 40);
  buf.forEach((x, i) => o.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 2));
  writeFileSync(chemin, o);
}
const note = (d) => 261.63 * 2 ** ([0, 2, 4, 7, 9][((d % 5) + 5) % 5] / 12 + Math.floor(d / 5));

const musique = new Float32Array(N), croche = 60 / 104 / 2, depart = reglages.musique ?? 0;
const PHRASES = [[0, null, 2, 3, null, 2, 4, null], [3, null, 2, 0, null, 1, 2, null], [0, null, 2, 3, null, 5, 4, null], [3, 2, null, 1, 0, null, null, null]], BASSE = [-5, -2, -6, -5];
for (let k = 0; depart + k * croche < DUREE - 1; k++) {
  const t = depart + k * croche, mesure = Math.floor(k / 8), pas = k % 8, d = PHRASES[mesure % 4][pas];
  if (d !== null) frapper(musique, t, note(d), pas ? 0.2 : 0.26);
  if (mesure >= 4 && d !== null && pas % 2 === 0) frapper(musique, t + 0.004, note(d + 2), 0.09);
  if (pas === 0 || pas === 3 || pas === 6) frapper(musique, t, note(BASSE[mesure % 4]), pas ? 0.16 : 0.24, 0.6);
}
wav("/sortie/musique.wav", musique);
const cloche = new Float32Array(F * 2); frapper(cloche, 0, 880, 0.3, 0.5); frapper(cloche, 0.13, 1318.500, 0.3, 0.6); wav("/sortie/cloche.wav", cloche);
const touche = new Float32Array(F / 2); frapper(touche, 0, 620, 0.25, 0.06); wav("/sortie/touche.wav", touche);

const entrees = [], filtres = [], voix = [], effets = [];
const poser = (f, t, vol, liste) => { const i = entrees.length / 2; entrees.push("-i", f); filtres.push(`[${i}:a]aresample=${F},aformat=channel_layouts=mono,volume=${vol},adelay=${Math.round(t * 1000)}[e${i}]`); liste.push(`[e${i}]`); };
for (const [id, t] of Object.entries(DEBUTS)) poser(`/projet/video/${nom}/voix/${id}.mp3`, t, 1, voix);
const SONS = { appel: "/projet/public/call.mp3", cloche: "/sortie/cloche.wav", touche: "/sortie/touche.wav" };
for (const [quoi, t, vol = 1] of reglages.effets ?? []) poser(SONS[quoi], t, vol, effets);
const m = entrees.length / 2; entrees.push("-i", "/sortie/musique.wav");
filtres.push(`${voix.join("")}amix=inputs=${voix.length}:normalize=0,apad=whole_dur=${DUREE},loudnorm=I=-16:TP=-2:LRA=11,aresample=${F},asplit[v1][v2]`);
filtres.push(`${effets.join("")}amix=inputs=${effets.length}:normalize=0,apad=whole_dur=${DUREE}[f]`);
filtres.push(`[${m}:a]volume=${reglages.volumeMusique ?? 0.5},afade=t=in:d=2,afade=t=out:st=${DUREE - 3}:d=2.5[mu]`, `[mu][v2]sidechaincompress=threshold=0.03:ratio=3:attack=80:release=500[mb]`);
filtres.push(`[v1][f][mb]amix=inputs=3:normalize=0,alimiter=limit=0.89:level=0,aformat=channel_layouts=stereo[s]`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entrees, "-filter_complex", filtres.join(";"), "-map", "[s]", "-t", String(DUREE), "/sortie/son.wav"], { stdio: "inherit" });
const niveau = (f, a = 0, d = DUREE) => /mean_volume: (.*)/.exec(execFileSync("sh", ["-c", `ffmpeg -hide_banner -ss ${a} -t ${d} -i ${f} -af volumedetect -f null - 2>&1`]).toString())[1];
console.log("moyenne", niveau("/sortie/son.wav"), "| pendant la voix (12,5-19)", niveau("/sortie/son.wav", 12.5, 6.5), "| musique seule (76-78,5)", niveau("/sortie/son.wav", Math.min(76, DUREE - 5), 2.5));
