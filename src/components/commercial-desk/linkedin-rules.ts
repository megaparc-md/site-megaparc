/**
 * COMMERCIAL DESK — LinkedIn: what the server accepts for a post (server/assistant/src/visits/linkedin.ts — fieldsOf · liPublish · siteImage;
 * server/assistant/src/linkedin-api.ts — COMMENTARY_MAX · createPost). The editor offers no more than this and the preview shows exactly what
 * the post will carry. The server stays the judge (it refuses anything else); change these only together with it.
 */

/** the post's text — LinkedIn's limit (COMMENTARY_MAX); longer → 400 text_too_long */
export const LI_TEXT_MAX = 3000;

/** images of one post, in this order: one → a single-image post, two to nine → LinkedIn's multi-image post; none → the link card */
export const LI_MEDIA_MAX = 9;

/** a site file the server keeps in `media` (MEDIA_SRC); anything else → 400 media */
export const LI_MEDIA_SRC = /^\/(?:assets|brand)\/[A-Za-z0-9/_.-]{1,180}\.(jpe?g|png|webp|mp4)$/i;

/** the largest image the direct publication uploads (siteImage); larger → 409 image_size */
export const LI_IMAGE_BYTES_MAX = 8 * 1024 * 1024;

export const liIsVideo = (src: string) => /\.mp4$/i.test(src);

/** a video stands alone — one video and no image; otherwise the server refuses the post (400 media_mix) */
export const liMediaMixOk = (srcs: readonly string[]) => {
  const videos = srcs.filter(liIsVideo).length;
  return videos === 0 || (videos === 1 && srcs.length === 1);
};

/**
 * whether the direct publication can send this post's media: images served as JPEG or PNG only (else 409 image_format — a .webp is kept
 * but cannot go directly); a video post is published by hand only (409 video_manual)
 */
export const liDirectMediaOk = (srcs: readonly string[]) => srcs.every((src) => /\.(jpe?g|png)$/i.test(src));
