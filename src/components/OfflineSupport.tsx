"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const WORKER = "/spendwise-sw.js";
const CACHE_PREFIX = "spendwise-offline-";
function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}
const onlineSnapshot = () => navigator.onLine;
const serverSnapshot = () => true;

export default function OfflineSupport() {
  const online = useSyncExternalStore(
    subscribeOnline,
    onlineSnapshot,
    serverSnapshot,
  );
  const [status, setStatus] = useState<"preparing" | "ready" | "unavailable">(
    "preparing",
  );
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    let alive = true;
    let registration: ServiceWorkerRegistration | undefined;
    const workerUrl = new URL(WORKER, location.origin).href;
    const ownWorker = (worker: ServiceWorker | null) =>
      worker?.scriptURL === workerUrl;
    const cleanups: (() => void)[] = [];

    const prepare = async () => {
      try {
        const active = (await navigator.serviceWorker.ready).active;
        if (!active || !ownWorker(active) || !alive) return;
        const ready = await new Promise<boolean>((resolve) => {
          const channel = new MessageChannel();
          const timeout = window.setTimeout(() => {
            channel.port1.close();
            resolve(false);
          }, 15000);
          channel.port1.onmessage = (event) => {
            clearTimeout(timeout);
            channel.port1.close();
            resolve(event.data?.ready === true);
          };
          active.postMessage({ type: "PREPARE_OFFLINE" }, [channel.port2]);
        });
        if (alive) setStatus(ready ? "ready" : "unavailable");
      } catch {
        if (alive) setStatus("unavailable");
      }
    };
    const onUpdate = () => {
      const installing = registration?.installing;
      if (!installing) return;
      const changed = () => {
        if (
          alive &&
          installing.state === "installed" &&
          ownWorker(navigator.serviceWorker.controller)
        )
          setUpdateReady(true);
        if (alive && installing.state === "redundant" && !registration?.active)
          setStatus("unavailable");
      };
      installing.addEventListener("statechange", changed);
      cleanups.push(() =>
        installing.removeEventListener("statechange", changed),
      );
    };
    const init = async () => {
      try {
        if (process.env.NODE_ENV !== "production") {
          // Production caching must not intercept a development server on the same origin.
          const registrations =
            await navigator.serviceWorker.getRegistrations();
          await Promise.all(
            registrations
              .filter((item) =>
                [item.active, item.waiting, item.installing].some(ownWorker),
              )
              .map((item) => item.unregister()),
          );
          if ("caches" in window) {
            const names = await caches.keys();
            await Promise.all(
              names
                .filter((name) => name.startsWith(CACHE_PREFIX))
                .map((name) => caches.delete(name)),
            );
          }
          return;
        }
        registration = await navigator.serviceWorker.register(WORKER, {
          scope: "/",
          updateViaCache: "none",
        });
        if (!alive) return;
        setUpdateReady(Boolean(registration.waiting));
        registration.addEventListener("updatefound", onUpdate);
        cleanups.push(() =>
          registration?.removeEventListener("updatefound", onUpdate),
        );
        onUpdate();
        await prepare();
      } catch {
        if (alive) setStatus("unavailable");
      }
    };
    void init();
    const reconnect = () => {
      void prepare();
      void registration?.update().catch(() => {});
    };
    if (process.env.NODE_ENV === "production")
      window.addEventListener("online", reconnect);
    return () => {
      alive = false;
      window.removeEventListener("online", reconnect);
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  if (process.env.NODE_ENV !== "production") return null;
  const supported =
    typeof window === "undefined" ||
    ("serviceWorker" in navigator && window.isSecureContext);
  const label = !supported
    ? "Offline use is unavailable in this browser."
    : !online
      ? "Offline"
      : status === "ready"
        ? "Available offline"
        : status === "unavailable"
          ? "Offline setup unavailable. Reconnect and reload to try again."
          : "Preparing offline use...";
  return (
    <div
      className="text-xs text-gray-500 dark:text-gray-400 space-y-1"
      aria-live="polite"
      role="status"
    >
      <p>{label}</p>
      {updateReady && (
        <p>
          An update is ready. Close all Spendwise tabs and reopen to use it.
        </p>
      )}
    </div>
  );
}
