import { readdir, readFile, writeFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const target = path.join(directory, entry.name);
        return entry.isDirectory() ? files(target) : [target];
      }),
    )
  ).flat();
}

async function homepage(root) {
  try {
    return await readFile(
      path.join(root, ".next/server/app/index.html"),
      "utf8",
    );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  // Next.js 16 adapters relocate fully static pages into the route cache.
  const cacheRoot = path.join(root, ".next/server/route-cache/APP_PAGE");
  let candidates;
  try {
    candidates = (await files(cacheRoot)).filter(
      (file) =>
        path.basename(file) === "index.html" &&
        path.basename(path.dirname(file)) === "$",
    );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    candidates = [];
  }
  if (candidates.length !== 1) {
    throw new Error(
      `Offline preparation requires one prerendered homepage; found ${candidates.length} in the adapter route cache.`,
    );
  }
  return readFile(candidates[0], "utf8");
}

export async function buildOffline(root = process.cwd()) {
  const staticRoot = path.join(root, ".next/static");
  const buildId = await readFile(path.join(root, ".next/BUILD_ID"), "utf8");
  const html = await homepage(root);
  const template = await readFile(
    path.join(root, "scripts/offline-worker.js"),
    "utf8",
  );
  const assets = (await files(staticRoot))
    .filter((file) =>
      /\.(?:js|css|woff2?|ttf|png|svg|webp|avif|wasm)$/.test(file),
    )
    .map(
      (file) =>
        "/_next/static/" +
        path
          .relative(staticRoot, file)
          .split(path.sep)
          .map(encodeURIComponent)
          .join("/"),
    );
  for (const asset of ["/favicon.png", "/favicon.ico", "/logo.png"]) {
    try {
      await access(path.join(root, "public", asset.slice(1)));
      assets.push(asset);
    } catch {
      /* Optional public images. */
    }
  }
  assets.push("/spendwise-offline.html");
  assets.sort();
  const version = createHash("sha256")
    .update(buildId)
    .update(html)
    .update(JSON.stringify(assets))
    .digest("hex")
    .slice(0, 16);
  const worker = template
    .replace(
      '/* CACHE_NAME */ ""',
      JSON.stringify(`spendwise-offline-${version}`),
    )
    .replace("/* ASSETS */ []", JSON.stringify(assets));
  const shell = html.replace(
    "</head>",
    `<meta name="spendwise-offline-cache" content="spendwise-offline-${version}"></head>`,
  );
  await writeFile(path.join(root, "public/spendwise-offline.html"), shell);
  await writeFile(path.join(root, "public/spendwise-sw.js"), worker);
  // Vercel's adapter has already copied public files when next build returns.
  // Update its packaged static files too, rather than leaving stale copies.
  const packagedStatic = path.join(root, ".next/output/static");
  try {
    await access(packagedStatic);
    await writeFile(path.join(packagedStatic, "spendwise-offline.html"), shell);
    await writeFile(path.join(packagedStatic, "spendwise-sw.js"), worker);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return { version, assets };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const { assets } = await buildOffline();
  console.log(`Prepared ${assets.length} files for Spendwise offline use.`);
}
