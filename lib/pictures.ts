"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Private bucket; every file lives under "<user id>/…" (see migration 0005). */
export const PICTURE_BUCKET = "pictures";
const MAX_SIDE = 1600;
const URL_TTL_SECONDS = 60 * 60;

/** Shrink a photo to at most 1600px on its longest side, as JPEG, so uploads stay small. */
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

/** Upload a picture into the signed-in user's folder and return its storage path. */
export async function uploadPicture(file: File, folder: "goals" | "board" | "dreams"): Promise<string> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You are signed out. Please sign in again.");
  const blob = await compressImage(file);
  const type = blob.type || "image/jpeg";
  if (!EXT[type]) throw new Error("Please choose a JPEG, PNG, WebP or GIF picture.");
  const path = `${user.id}/${folder}/${crypto.randomUUID()}.${EXT[type]}`;
  const { error } = await supabase.storage.from(PICTURE_BUCKET).upload(path, blob, { contentType: type, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

/** Delete pictures; failures are ignored because a leftover file is harmless. */
export async function removePictures(paths: string[]) {
  if (!paths.length) return;
  await createClient().storage.from(PICTURE_BUCKET).remove(paths).catch(() => {});
}

const cache = new Map<string, { url: string; expires: number }>();

/** Temporary viewing links for private pictures, cached for the page's lifetime. */
export function useSignedUrls(paths: (string | null | undefined)[]): Record<string, string> {
  const key = Array.from(new Set(paths.filter((p): p is string => !!p)))
    .sort()
    .join("|");
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const list = key ? key.split("|") : [];
    const fresh = () => {
      const out: Record<string, string> = {};
      for (const p of list) {
        const hit = cache.get(p);
        if (hit) out[p] = hit.url;
      }
      setUrls(out);
    };
    const now = Date.now();
    const missing = list.filter((p) => (cache.get(p)?.expires ?? 0) < now + 60_000);
    if (!missing.length) {
      fresh();
      return;
    }
    let alive = true;
    createClient()
      .storage.from(PICTURE_BUCKET)
      .createSignedUrls(missing, URL_TTL_SECONDS)
      .then(({ data }: { data: { path: string | null; signedUrl: string }[] | null }) => {
        for (const d of data ?? []) {
          if (d.path && d.signedUrl) cache.set(d.path, { url: d.signedUrl, expires: now + URL_TTL_SECONDS * 1000 });
        }
        if (alive) fresh();
      });
    return () => {
      alive = false;
    };
  }, [key]);

  return urls;
}

/** Delete every picture in the signed-in user's folders (used when deleting the account). */
export async function removeAllMyPictures(userId: string) {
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
