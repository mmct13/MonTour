export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { demarrer } = await import("./lib/demarrage.ts");
  await demarrer();
}
