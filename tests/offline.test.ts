import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import vm from "node:vm";
import { buildOffline } from "../scripts/build-offline.mjs";

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), "spendwise-offline-"));
  roots.push(root);
  for (const name of [
    ".next/static/chunks",
    ".next/server/app",
    "scripts",
    "public",
  ])
    await mkdir(path.join(root, name), { recursive: true });
  await writeFile(path.join(root, ".next/BUILD_ID"), "build-one");
  await writeFile(
    path.join(root, ".next/server/app/index.html"),
    "<html><head></head><body>Spendwise</body></html>",
  );
  await writeFile(path.join(root, ".next/static/chunks/app.js"), "app");
  await writeFile(
    path.join(root, ".next/static/chunks/excel.js"),
    "lazy workbook chunk",
  );
  await writeFile(
    path.join(root, ".next/static/chunks/app.js.map"),
    "source map",
  );
  await writeFile(
    path.join(root, "scripts/offline-worker.js"),
    await readFile(new URL("../scripts/offline-worker.js", import.meta.url)),
  );
  await buildOffline(root);
  return root;
}

async function worker(root: string, fail = false) {
  const listeners = new Map<string, (event: Record<string, unknown>) => void>();
  const stores = new Map<string, Map<string, Response>>();
  const source = await readFile(
    path.join(root, "public/spendwise-sw.js"),
    "utf8",
  );
  const html = await readFile(
    path.join(root, "public/spendwise-offline.html"),
    "utf8",
  );
  const storage = {
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const data = stores.get(name)!;
      return {
        match: async (url: string) => data.get(url)?.clone(),
        addAll: async (requests: { url: string }[]) => {
          if (fail) throw new Error("offline or quota");
          for (const request of requests) {
            const url = new URL(request.url).pathname;
            data.set(url, new Response(url.endsWith(".html") ? html : "asset"));
          }
        },
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };
  vm.runInNewContext(source, {
    self: {
      addEventListener: (
        name: string,
        handler: (event: Record<string, unknown>) => void,
      ) => listeners.set(name, handler),
      location: { origin: "https://spendwise.test" },
      clients: { claim: async () => {} },
    },
    caches: storage,
    URL,
    Set,
    Promise,
    Response,
    Request: class {
      url: string;
      constructor(url: string) {
        this.url = new URL(url, "https://spendwise.test").href;
      }
    },
    fetch: async () => {
      throw new Error("network unavailable");
    },
  });
  return {
    stores,
    wait: async (name: string, extra: Record<string, unknown> = {}) => {
      let waiting: Promise<unknown> | undefined;
      listeners.get(name)!({
        ...extra,
        waitUntil: (promise: Promise<unknown>) => {
          waiting = promise;
        },
      });
      await waiting;
    },
    request: (url: string, mode = "navigate", method = "GET") => {
      let response: Promise<Response> | undefined;
      listeners.get("fetch")!({
        request: { url, mode, method },
        respondWith: (promise: Promise<Response>) => {
          response = promise;
        },
      });
      return response;
    },
  };
}

describe("offline app caching", () => {
  it("prepares adapter route-cache HTML and replaces packaged stale offline files", async () => {
    const root = await fixture();
    const cache = path.join(root, ".next/server/route-cache/APP_PAGE/hash/$");
    const packaged = path.join(root, ".next/output/static");
    await mkdir(cache, { recursive: true });
    await mkdir(packaged, { recursive: true });
    await writeFile(
      path.join(cache, "index.html"),
      "<html><head></head><body>Adapter Spendwise</body></html>",
    );
    await rm(path.join(root, ".next/server/app/index.html"));
    await writeFile(path.join(packaged, "spendwise-sw.js"), "old worker");
    await writeFile(path.join(packaged, "spendwise-offline.html"), "old shell");
    const result = await buildOffline(root);
    for (const file of ["spendwise-sw.js", "spendwise-offline.html"]) {
      expect(await readFile(path.join(packaged, file), "utf8")).toBe(
        await readFile(path.join(root, "public", file), "utf8"),
      );
    }
    expect(
      await readFile(path.join(packaged, "spendwise-offline.html"), "utf8"),
    ).toContain(`spendwise-offline-${result.version}`);
  });

  it("rejects missing or ambiguous adapter homepages instead of caching another page", async () => {
    const root = await fixture();
    await rm(path.join(root, ".next/server/app/index.html"));
    await expect(buildOffline(root)).rejects.toThrow("found 0");
    for (const hash of ["one", "two"]) {
      const directory = path.join(
        root,
        ".next/server/route-cache/APP_PAGE",
        hash,
        "$",
      );
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, "index.html"), "ambiguous homepage");
    }
    await expect(buildOffline(root)).rejects.toThrow("found 2");
  });

  it("includes lazy chunks but excludes source maps, and produces a versioned matching shell", async () => {
    const root = await fixture();
    const result = await buildOffline(root);
    expect(result.assets).toContain("/_next/static/chunks/excel.js");
    expect(result.assets.some((asset: string) => asset.endsWith(".map"))).toBe(
      false,
    );
    expect(
      await readFile(path.join(root, "public/spendwise-offline.html"), "utf8"),
    ).toContain(`spendwise-offline-${result.version}`);
    await writeFile(path.join(root, ".next/BUILD_ID"), "build-two");
    expect((await buildOffline(root)).version).not.toBe(result.version);
  });

  it("serves a complete app and lazy workbook chunk without a network", async () => {
    const root = await fixture();
    const app = await worker(root);
    await app.wait("install");
    expect(
      await (await app.request("https://spendwise.test/"))!.text(),
    ).toContain("Spendwise");
    expect(
      await (await app.request(
        "https://spendwise.test/_next/static/chunks/excel.js",
        "cors",
      ))!.text(),
    ).toBe("asset");
  });

  it("does not answer RSC, POST, other routes or external requests with the app HTML", async () => {
    const app = await worker(await fixture());
    await app.wait("install");
    expect(
      app.request("https://spendwise.test/?_rsc=test", "cors"),
    ).toBeUndefined();
    expect(
      app.request("https://spendwise.test/", "navigate", "POST"),
    ).toBeUndefined();
    expect(app.request("https://spendwise.test/unknown")).toBeUndefined();
    expect(app.request("https://other.test/")).toBeUndefined();
  });

  it("rejects a failed install rather than claiming incomplete offline support", async () => {
    const app = await worker(await fixture(), true);
    await expect(app.wait("install")).rejects.toThrow("offline or quota");
    expect(app.stores.size).toBe(0);
  });

  it("keeps old caches during install and removes only Spendwise caches during activation", async () => {
    const app = await worker(await fixture());
    app.stores.set("spendwise-offline-old", new Map());
    app.stores.set("unrelated-cache", new Map());
    await app.wait("install");
    expect(app.stores.has("spendwise-offline-old")).toBe(true);
    await app.wait("activate");
    expect(app.stores.has("spendwise-offline-old")).toBe(false);
    expect(app.stores.has("unrelated-cache")).toBe(true);
  });

  it("rebuilds an evicted cache before reporting readiness", async () => {
    const app = await worker(await fixture());
    await app.wait("install");
    app.stores.clear();
    let reply: unknown;
    await app.wait("message", {
      data: { type: "PREPARE_OFFLINE" },
      ports: [
        {
          postMessage: (value: unknown) => {
            reply = value;
          },
        },
      ],
    });
    expect(reply).toEqual({ ready: true });
    expect(
      await (await app.request("https://spendwise.test/"))!.text(),
    ).toContain("Spendwise");
  });
});
