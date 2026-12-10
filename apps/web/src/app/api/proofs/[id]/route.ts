import { DomainError, getProof } from "@epicquest/core";
import { getDb } from "@/server/db";
import { getSession } from "@/server/session";

/** Serves a quest's proof photo to members of its guild who may see it. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.member || !session.guild) return new Response("Not logged in", { status: 401 });
  const { id } = await params;
  try {
    const photo = await getProof(getDb(), { member: session.member, guild: session.guild }, id);
    return new Response(new Uint8Array(photo.data), {
      headers: {
        "Content-Type": photo.mimeType,
        // Photos are private to the guild: never store them in shared caches.
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return new Response(error.message, { status: error.code === "forbidden" ? 403 : 404 });
    }
    throw error;
  }
}
