import { describe, expect, it } from "vitest";
import { youtubeVideoId } from "./youtube";

describe("youtubeVideoId", () => {
  it.each([
    ["https://www.youtube.com/watch?v=abcdefghijk", "abcdefghijk"],
    ["youtube.com/watch?v=abcdefghijk&t=30s", "abcdefghijk"],
    ["https://m.youtube.com/watch?v=abcdefghijk", "abcdefghijk"],
    ["https://youtu.be/abcdefghijk?si=x", "abcdefghijk"],
    ["https://www.youtube.com/embed/abcdefghijk", "abcdefghijk"],
    ["https://www.youtube.com/shorts/abc-defg_ij", "abc-defg_ij"],
    ["https://www.youtube-nocookie.com/embed/abcdefghijk", "abcdefghijk"],
  ])("finds the video in %s", (link, id) => {
    expect(youtubeVideoId(link)).toBe(id);
  });

  it.each([
    undefined,
    "",
    "https://www.youtube.com/results?search_query=coffee",
    "https://www.youtube.com/@channel",
    "https://www.youtube.com/watch?v=short",
    "https://vimeo.com/12345678",
    "not a link at all",
  ])("is undefined for %s", (link) => {
    expect(youtubeVideoId(link)).toBeUndefined();
  });
});
