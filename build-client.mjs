// Builds the standalone client into public/ (Render serves it as-is).
//
//   bun install        (once: react, react-query, tailwind, bun-plugin-tailwind)
//   bun build-client.mjs
//
// The UI source in client/src is the same app as the Muse version, with
// the Muse SDK shimmed locally (client/src/api.ts maps every action onto
// server.mjs routes; sdk-shim.tsx / fields.ts replace the SDK helpers).
// Output: public/assets/index.js + index.css + hashed media assets, and
// public/index.html with a content-hash cache-bust query so phones never
// keep a stale bundle after a redeploy. public/sw.js (Web Push service
// worker), public/manifest.webmanifest and public/icons/ are committed
// as-is and untouched by this build.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import tailwind from "bun-plugin-tailwind";

const result = await Bun.build({
  entrypoints: ["client/src/main.tsx"],
  outdir: "public/assets",
  target: "browser",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  // Imported media is referenced from the page at "/" as ./assets/<file>.
  publicPath: "./assets/",
  naming: {
    entry: "index.[ext]",
    asset: "[name]-[hash].[ext]",
    chunk: "[name]-[hash].[ext]",
  },
  plugins: [tailwind],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

const built = new Set(result.outputs.map((o) => basename(o.path)));
for (const required of ["index.js", "index.css"]) {
  if (!built.has(required)) {
    console.error(`build did not produce public/assets/${required}`);
    process.exit(1);
  }
}

/* Prune stale assets from earlier builds so public/ stays exactly the
   current bundle (no orphaned voice clips / photos). */
mkdirSync("public/assets", { recursive: true });
for (const file of readdirSync("public/assets")) {
  if (!built.has(file)) rmSync(join("public/assets", file));
}

const bust = createHash("sha256")
  .update(readFileSync("public/assets/index.js"))
  .update(readFileSync("public/assets/index.css"))
  .digest("hex")
  .slice(0, 12);

writeFileSync("public/index.html", `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#0e9f4e" />
    <meta name="description" content="Moka Bistro — اطلب من ترابيزتك بالـ QR وادفع عند الكاشير" />
    <link rel="icon" type="image/png" href="/icons/icon-192.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Moka Bistro" />
    <title>Moka Bistro · موكا بيسترو — اطلب من ترابيزتك</title>
    <link rel="stylesheet" href="./assets/index.css?v=${bust}" />
    <script src="./assets/index.js?v=${bust}" type="module"></script>
  </head>
  <body>
    <div data-moka-root data-generated-space-root=""></div>
  </body>
</html>
`);

console.log(`built ${built.size} files into public/assets (cache-bust v=${bust})`);
for (const file of [...built].sort()) console.log(`  public/assets/${file}`);
