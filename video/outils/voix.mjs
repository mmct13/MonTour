// Range les voix d'ElevenLabs : node video/outils/voix.mjs v2 etat.json
// `etat.json` : la réponse de creative_get_flow_run_status, sessions demandées dans l'ordre des répliques.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [, , nom, etat] = process.argv, j = JSON.parse(readFileSync(etat, "utf8")), dir = `video/${nom}/voix`;
if (!j.all_completed || j.has_failures) throw Error("Toutes les voix ne sont pas prêtes.");
mkdirSync(dir, { recursive: true });
const reperes = await Promise.all(j.session_ids.map(async (s, k) => {
  const m = j.media.find((x) => x.url.includes(s)), id = `${nom}-${String(k + 1).padStart(2, "0")}`, r = await fetch(m.url);
  if (!r.ok) throw Error(`${id} : ${r.status}`);
  writeFileSync(`${dir}/${id}.mp3`, Buffer.from(await r.arrayBuffer()));
  return { id, voix: m.voice.name, duree: m.duration_secs, mots: m.words.filter((w) => !/[[\]]/.test(w.text)).map((w) => [w.text, w.start, w.end]) };
}));
writeFileSync(`${dir}/reperes.json`, JSON.stringify(reperes));
for (const r of reperes) console.log(r.id, r.voix.slice(0, 14), r.duree, r.mots.map((m) => `${m[0]}@${m[1]}`).join(" "));
console.log("total", reperes.reduce((a, r) => a + r.duree, 0).toFixed(1), "s, crédits", j.generations.reduce((a, g) => a + g.price.credits, 0));
