import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { findWorkspaceRoot } from "@epicquest/db";
import { decodeRecipe, recipeLayers } from "@epicquest/shared";

const ART = resolve(/*turbopackIgnore: true*/ findWorkspaceRoot(), "art/avatar/little");

/** Crops of the 1024 px frame: the whole bust, or the head for round icons. */
const CROPS = {
  bust: { left: 112, top: 0, width: 800, height: 768 },
  head: { left: 192, top: 60, width: 640, height: 640 },
} as const;

const files = new Map<string, Promise<Buffer>>();
function art(path: string): Promise<Buffer> {
  let f = files.get(path);
  if (!f) {
    f = readFile(resolve(/*turbopackIgnore: true*/ ART, path));
    files.set(path, f);
  }
  return f;
}

/** One layer, with its mask erased from it (hair under a hat, scalp above the hair). */
async function layer(src: string, erase?: string): Promise<Buffer> {
  if (!erase) return art(src);
  return sharp(await art(src))
    .composite([{ input: await art(erase), blend: "dest-out" }])
    .png()
    .toBuffer();
}

/**
 * A hero avatar as one image. The recipe is the whole URL, so responses never
 * change and can be cached forever. Avatars hold no personal data.
 */
export async function GET(request: Request, { params }: { params: Promise<{ recipe: string }> }) {
  const { recipe } = await params;
  const r = decodeRecipe(decodeURIComponent(recipe).replace(/\.webp$/, ""));
  if (!r) return new Response("Unknown avatar", { status: 404 });
  const url = new URL(request.url);
  const size = Math.min(512, Math.max(48, Number(url.searchParams.get("s")) || 256));
  const crop = url.searchParams.get("c") === "head" ? CROPS.head : CROPS.bust;

  const layers = await Promise.all(recipeLayers(r).map((l) => layer(l.src, l.erase)));
  const full = await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers.map((input) => ({ input })))
    .png()
    .toBuffer();
  const height = Math.round((size * crop.height) / crop.width);
  const out = await sharp(full).extract(crop).resize(size, height).webp({ quality: 88 }).toBuffer();
  return new Response(new Uint8Array(out), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
