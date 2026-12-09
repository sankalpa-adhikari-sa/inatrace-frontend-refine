/**
 * The video id of a YouTube link (watch, youtu.be, embed, shorts and live links, with or without the scheme),
 * or undefined when the link isn't a single video (a channel, a playlist, a search).
 */
export function youtubeVideoId(link?: string): string | undefined {
  if (!link) return undefined;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`);
  } catch {
    return undefined;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const valid = (id?: string | null) => (id && /^[\w-]{11}$/.test(id) ? id : undefined);
  if (host === "youtu.be") return valid(url.pathname.split("/")[1]);
  if (host !== "youtube.com" && host !== "youtube-nocookie.com") return undefined;
  if (url.pathname === "/watch") return valid(url.searchParams.get("v"));
  const [, kind, id] = url.pathname.split("/");
  return ["embed", "shorts", "live", "v"].includes(kind) ? valid(id) : undefined;
}

/** Player URL that sets no YouTube cookies until the video is played. */
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
