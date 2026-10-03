import "server-only";
import sharp from "sharp";
import { createFile, type Movie } from "mp4box";
import { AppError } from "./http";

export function inspectImage(bytes: Buffer, vertical: boolean) {
  if (!bytes.length || bytes.length > 10 * 1024 * 1024)
    throw new AppError(422, "Images must be under 10 MB.");
  return sharp(bytes, { limitInputPixels: 16_777_216 })
    .metadata()
    .then((data) => {
      const types: Record<string, string> = {
        jpeg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
      };
      if (
        !data.width ||
        !data.height ||
        !data.format ||
        !types[data.format] ||
        (data.pages ?? 1) > 1
      )
        throw new AppError(422, "Use a static JPEG, PNG or WebP image.");
      if (Math.min(data.width, data.height) < 256 || Math.max(data.width, data.height) > 4096)
        throw new AppError(422, "Use an image between 256 and 4096 pixels per side.");
      if (vertical && Math.abs(data.width / data.height - 9 / 16) > 0.01)
        throw new AppError(422, "The start frame must use a vertical 9:16 composition.");
      if (data.orientation && data.orientation !== 1)
        throw new AppError(422, "Export the image with its orientation applied before uploading.");
      return { width: data.width, height: data.height, content_type: types[data.format] };
    });
}

export function allowedMediaUrl(value: string) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !(
      url.hostname === "fal.media" ||
      url.hostname.endsWith(".fal.media") ||
      (url.hostname === "storage.googleapis.com" && url.pathname.startsWith("/falserverless/"))
    )
  )
    throw new AppError(
      502,
      "The provider returned an unsupported media host. The generation will not be repeated.",
    );
  return url.href;
}
export async function downloadVideo(
  value: string,
  transport: typeof fetch = fetch,
): Promise<Buffer> {
  let url = allowedMediaUrl(value);
  const signal = AbortSignal.timeout(25_000);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const response = await transport(url, { redirect: "manual", signal });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      url = allowedMediaUrl(new URL(response.headers.get("location") ?? "", url).href);
      continue;
    }
    const limit = 50 * 1024 * 1024;
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit)
      throw new AppError(502, "The video could not be downloaded within the file limit.");
    const reader = response.body.getReader();
    const parts: Uint8Array[] = [];
    let length = 0;
    try {
      for (;;) {
        const { value: part, done } = await reader.read();
        if (done) break;
        length += part.length;
        if (length > limit) throw new AppError(502, "The video exceeds 50 MB.");
        parts.push(part);
      }
    } finally {
      await reader.cancel();
    }
    return Buffer.concat(parts);
  }
  throw new AppError(502, "The video redirect limit was exceeded.");
}
export function inspectVideo(bytes: Buffer, expectedSeconds: number) {
  if (bytes.length < 12 || bytes.toString("ascii", 4, 8) !== "ftyp")
    throw new AppError(502, "The provider output is not an MP4 file.");
  const file = createFile();
  let movie: Movie | undefined;
  file.onReady = (info) => {
    movie = info;
  };
  file.onError = () => {
    throw new AppError(502, "The MP4 could not be read.");
  };
  const buffer = Object.assign(Uint8Array.from(bytes).buffer, { fileStart: 0 });
  file.appendBuffer(buffer);
  file.flush();
  const track = (movie as Movie | undefined)?.videoTracks[0];
  if (!track?.video) throw new AppError(502, "No playable video track was found.");
  const duration = track.duration / track.timescale;
  if (
    !Number.isFinite(duration) ||
    duration <= 0 ||
    track.video.width <= 0 ||
    track.video.height <= 0 ||
    !track.codec.startsWith("avc") ||
    Math.abs(duration - expectedSeconds) > 0.6 ||
    Math.abs(track.video.width / track.video.height - 9 / 16) > 0.01
  )
    throw new AppError(
      502,
      "The clip does not match the requested duration, vertical ratio or playback format.",
    );
  const samples = file.getTrackSamplesInfo(track.id);
  if (
    !samples.length ||
    samples.some(
      (sample) =>
        sample.size <= 0 || sample.offset < 0 || sample.offset + sample.size > bytes.length,
    )
  )
    throw new AppError(
      502,
      "The MP4 is incomplete. Recovery can be retried without a new generation.",
    );
  return { width: track.video.width, height: track.video.height, duration_seconds: duration };
}
