/* eslint-disable @typescript-eslint/no-require-imports -- lancé tel quel dans le conteneur */
// Dans le conteneur montour-video, projet monté sur /projet :
//   node rendre.cjs v1 images 3,12.5,40        une planche d'images fixes
//   node rendre.cjs v1 film [morceaux] [2,3]   toutes les images, sans le son (ou seulement ces morceaux, en gardant les autres)
const { createServer } = require("node:http"), { createReadStream, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } = require("node:fs"), { spawn, execFileSync } = require("node:child_process");
const puppeteer = require("puppeteer-core");
const [, , nom, quoi, arg, seulement] = process.argv, IPS = 30, SORTIE = "/sortie";
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css", woff2: "font/woff2", png: "image/png", json: "application/json" };
const serveur = createServer((q, r) => { const f = "/projet" + decodeURIComponent(q.url.split("?")[0]); if (f.includes("..") || !existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] ?? "application/octet-stream" }); createReadStream(f).pipe(r); });
/** La première image d'une page peut partir avant ses polices : on la dessine une fois à blanc. */
const chauffer = async (p, t) => { await p.evaluate((x) => rendre(x), t); await p.screenshot({ type: "jpeg" }); await new Promise((ok) => setTimeout(ok, 400)); };
async function page() {
  const nav = await puppeteer.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage", "--force-color-profile=srgb"], protocolTimeout: 600000 });
  const p = await nav.newPage();
  p.on("pageerror", (e) => { console.error("ERREUR PAGE", e.message); process.exitCode = 1; });
  p.on("console", (m) => m.type() === "error" && console.error("CONSOLE", m.text()));
  await p.setViewport({ width: 1920, height: 1080 });
  await p.goto(`http://localhost:8123/video/${nom}/film.html`);
  const reperes = JSON.parse(readFileSync(`/projet/video/${nom}/voix/reperes.json`, "utf8"));
  await p.evaluate(async (r) => { sousTitrer(r, DEBUTS); await pret(); }, reperes);
  return { nav, p };
}
serveur.listen(8123, async () => {
  if (quoi === "images") {
    const { nav, p } = await page(), temps = arg.split(",").map(Number);
    rmSync(`${SORTIE}/images`, { recursive: true, force: true }); mkdirSync(`${SORTIE}/images`, { recursive: true });
    await chauffer(p, temps[0]);
    for (const [i, t] of temps.entries()) { await p.evaluate((x) => rendre(x), t); await p.screenshot({ path: `${SORTIE}/images/${String(i).padStart(2, "0")}.png` }); }
    await nav.close();
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${SORTIE}/images/%02d.png`, "-vf", `scale=960:-1,tile=2x${Math.ceil(temps.length / 2)}:padding=8`, "-frames:v", "1", `${SORTIE}/planche.png`]);
  } else {
    const n = Number(arg ?? 6), sonde = await page(), total = Math.round((await sonde.p.evaluate(() => DUREE)) * IPS); await sonde.nav.close();
    const t0 = Date.now();
    await Promise.all(Array.from({ length: n }, async (_, k) => {
      if (seulement && !seulement.split(",").includes(String(k))) return;
      const { nav, p } = await page(), a = Math.round((k * total) / n), b = Math.round(((k + 1) * total) / n);
      const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(IPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-color_range", "tv", "-vf", "scale=out_range=tv", `${SORTIE}/m${k}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
      const fini = new Promise((ok, ko) => ff.on("close", (c) => (c ? ko(Error("ffmpeg " + c)) : ok())));
      await chauffer(p, a / IPS);
      for (let i = a; i < b; i++) { await p.evaluate((x) => rendre(x), i / IPS); const im = await p.screenshot({ type: "jpeg", quality: 95 }); if (!ff.stdin.write(im)) await new Promise((ok) => ff.stdin.once("drain", ok)); }
      ff.stdin.end(); await fini; await nav.close(); console.log("morceau", k, "fini", Math.round((Date.now() - t0) / 1000) + " s");
    }));
    writeFileSync(`${SORTIE}/liste.txt`, Array.from({ length: n }, (_, k) => `file '${SORTIE}/m${k}.mp4'`).join("\n"));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${SORTIE}/liste.txt`, "-c", "copy", `${SORTIE}/image.mp4`]);
    console.log("image.mp4", total, "images");
  }
  serveur.close(); process.exit();
});
