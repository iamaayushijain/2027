"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/* Pictures stay on the person's device. They're saved in the browser's own storage (IndexedDB)
   and never uploaded; the database only keeps a reference such as "device/<uuid>.jpg", so the
   vision board and answers know which picture goes where.

   That means: zero storage and bandwidth on our side, and photos never leave the phone. The
   trade-off: a picture added on one device shows as "on another device" elsewhere, and
   clearing the browser's data removes it.

   Pictures uploaded before this change live in the private Supabase bucket under
   "<user id>/…" (see migration 0005); they're still shown through short-lived signed URLs. */

export const PICTURE_BUCKET = "pictures";
const DEVICE_PREFIX = "device/";
const MAX_SIDE = 1600;
const URL_TTL_SECONDS = 60 * 60;
const DB_NAME = "2027-pictures";
const STORE = "pictures";

export const isDevicePicture = (path: string) => path.startsWith(DEVICE_PREFIX);

/* ── IndexedDB, kept tiny on purpose ─────────────────────────────────────── */

interface StoredPicture {
  path: string;
  userId: string;
  blob: Blob;
  createdAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("This browser can't store pictures."));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const store = req.result.createObjectStore(STORE, { keyPath: "path" });
        store.createIndex("userId", "userId");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Couldn't open picture storage."));
    });
    dbPromise.catch(() => (dbPromise = null));
  }
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error ?? req.error);
        tx.onabort = () => reject(tx.error ?? new Error("Picture storage was interrupted."));
      })
  );
}

/* ── Saving and removing ──────────────────────────────────────────────────── */

/** Shrink a photo to at most 1600px on its longest side, as JPEG, so it stays light. */
export async function compressImage(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

/** Save a picture on this device and return the reference to store in the database. */
export async function savePicture(file: File): Promise<string> {
  const {
    data: { user },
  } = await createClient().auth.getUser();
  if (!user) throw new Error("You are signed out. Please sign in again.");
  const blob = await compressImage(file);
  const type = blob.type || "image/jpeg";
  if (!EXT[type]) throw new Error("Please choose a JPEG, PNG, WebP or GIF picture.");
  const path = `${DEVICE_PREFIX}${crypto.randomUUID()}.${EXT[type]}`;
  // Ask the browser not to clear our storage when space runs low (Chrome, Firefox, Edge).
  navigator.storage?.persist?.().catch(() => {});
  try {
    await run("readwrite", (s) => s.put({ path, userId: user.id, blob, createdAt: Date.now() } satisfies StoredPicture));
  } catch (e) {
    if ((e as Error)?.name === "QuotaExceededError") throw new Error("This device is out of space for pictures. Free some space and try again.");
    throw e instanceof Error ? e : new Error("Couldn't save the picture on this device.");
  }
  return path;
}

/** Delete pictures; failures are ignored because a leftover file is harmless. */
export async function removePictures(paths: string[]) {
  const device = paths.filter(isDevicePicture);
  const cloud = paths.filter((p) => !isDevicePicture(p));
  for (const p of device) {
    urlCache.delete(p);
    await run("readwrite", (s) => s.delete(p)).catch(() => {});
  }
  if (cloud.length) await createClient().storage.from(PICTURE_BUCKET).remove(cloud).catch(() => {});
}

/** Delete every picture of this user: on this device, and any uploaded before pictures went device-only. */
export async function removeAllMyPictures(userId: string) {
  const keys = await run("readonly", (s) => s.index("userId").getAllKeys(userId)).catch(() => [] as IDBValidKey[]);
  for (const k of keys) await run("readwrite", (s) => s.delete(k)).catch(() => {});

  const storage = createClient().storage.from(PICTURE_BUCKET);
  for (const folder of ["goals", "board", "dreams"]) {
    for (;;) {
      const { data } = await storage.list(`${userId}/${folder}`, { limit: 1000 });
      const paths = (data ?? []).map((f: { name: string }) => `${userId}/${folder}/${f.name}`);
      if (!paths.length) break;
      const { error } = await storage.remove(paths);
      if (error) break;
    }
  }
}

/* ── Showing ──────────────────────────────────────────────────────────────── */

// Device pictures become blob: URLs for the page's lifetime; cloud ones get signed URLs.
const urlCache = new Map<string, { url: string; expires: number }>();
const NEVER = Number.MAX_SAFE_INTEGER;

export interface PictureUrls {
  /** path → a URL to show (or draw) the picture. */
  urls: Record<string, string>;
  /** Device pictures that aren't on this device (added elsewhere, or browser data cleared). */
  missing: Set<string>;
}

/** Turn picture references into URLs. Used by the hook below and by the PDF download. */
export async function resolvePictureUrls(paths: string[]): Promise<PictureUrls> {
  const list = Array.from(new Set(paths.filter(Boolean)));
  const now = Date.now();
  const missing = new Set<string>();

  const device = list.filter((p) => isDevicePicture(p) && !urlCache.has(p));
  for (const p of device) {
    const rec = await run<StoredPicture | undefined>("readonly", (s) => s.get(p)).catch(() => undefined);
    if (rec?.blob) urlCache.set(p, { url: URL.createObjectURL(rec.blob), expires: NEVER });
    else missing.add(p);
  }

  const cloud = list.filter((p) => !isDevicePicture(p) && (urlCache.get(p)?.expires ?? 0) < now + 60_000);
  if (cloud.length) {
    const { data } = await createClient().storage.from(PICTURE_BUCKET).createSignedUrls(cloud, URL_TTL_SECONDS);
    for (const d of (data ?? []) as { path: string | null; signedUrl: string }[]) {
      if (d.path && d.signedUrl) urlCache.set(d.path, { url: d.signedUrl, expires: now + URL_TTL_SECONDS * 1000 });
    }
  }

  const urls: Record<string, string> = {};
  for (const p of list) {
    const hit = urlCache.get(p);
    if (hit) urls[p] = hit.url;
  }
  return { urls, missing };
}

/** URLs for pictures on screen, plus which ones live on another device. */
export function usePictureUrls(paths: (string | null | undefined)[]): PictureUrls & { loading: boolean } {
  const key = Array.from(new Set(paths.filter((p): p is string => !!p)))
    .sort()
    .join("|");
  const [state, setState] = useState<PictureUrls & { loading: boolean }>({ urls: {}, missing: new Set(), loading: true });

  useEffect(() => {
    let alive = true;
    resolvePictureUrls(key ? key.split("|") : [])
      .then((r) => alive && setState({ ...r, loading: false }))
      .catch(() => alive && setState((s) => ({ ...s, loading: false })));
    return () => {
      alive = false;
    };
  }, [key]);

  return state;
}
