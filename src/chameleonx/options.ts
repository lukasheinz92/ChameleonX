// ChameleonX: optional conversion settings (bitrate, resolution, quality, ...).
//
// The browser sends them as JSON in the hidden "options" form field. Only values from the
// allow-lists below are accepted, so nothing user-controlled reaches a command line as text.

export const AUDIO_BITRATES = [64, 96, 128, 160, 192, 256, 320] as const;
export const AUDIO_SAMPLE_RATES = [22050, 44100, 48000] as const;
export const AUDIO_CHANNELS = [1, 2] as const;
export const VIDEO_HEIGHTS = [2160, 1440, 1080, 720, 480, 360] as const;
export const VIDEO_QUALITIES = ["high", "medium", "low"] as const;
export const IMAGE_QUALITIES = [100, 95, 90, 85, 80, 75, 70, 60, 50] as const;
export const IMAGE_MAX_SIZES = [4096, 3840, 2560, 1920, 1280, 1024, 800, 512, 256] as const;

export type ConversionOptions = {
  audioBitrate?: (typeof AUDIO_BITRATES)[number];
  audioSampleRate?: (typeof AUDIO_SAMPLE_RATES)[number];
  audioChannels?: (typeof AUDIO_CHANNELS)[number];
  videoHeight?: (typeof VIDEO_HEIGHTS)[number];
  videoQuality?: (typeof VIDEO_QUALITIES)[number];
  imageQuality?: (typeof IMAGE_QUALITIES)[number];
  imageMaxSize?: (typeof IMAGE_MAX_SIZES)[number];
};

/** Lossy audio formats: only these get a bitrate. */
export const LOSSY_AUDIO = new Set([
  "mp3",
  "aac",
  "m4a",
  "m4b",
  "m4r",
  "ogg",
  "oga",
  "opus",
  "wma",
  "ac3",
  "eac3",
  "mp2",
  "amr",
  "spx",
]);
/** Formats where image quality (compression) applies. */
export const LOSSY_IMAGE = new Set(["jpg", "jpeg", "webp", "avif", "heic", "heif", "jxl", "jp2"]);
/** Video targets whose default encoder understands -crf. */
export const CRF_VIDEO = new Set([
  "mp4",
  "m4v",
  "mkv",
  "mov",
  "webm",
  "h264.mp4",
  "h264.mkv",
  "h265.mp4",
  "h265.mkv",
  "av1.mp4",
  "av1.mkv",
]);
const CRF = { high: 18, medium: 23, low: 28 } as const;

const pick = <T>(allowed: readonly T[], value: unknown): T | undefined =>
  allowed.find((candidate) => String(candidate) === String(value));

/** Parses the JSON from the form; anything unknown or out of range is dropped. */
export function parseOptions(json: string | undefined | null): ConversionOptions {
  if (!json) return {};
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return {};
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const candidates = {
    audioBitrate: pick(AUDIO_BITRATES, r.audioBitrate),
    audioSampleRate: pick(AUDIO_SAMPLE_RATES, r.audioSampleRate),
    audioChannels: pick(AUDIO_CHANNELS, r.audioChannels),
    videoHeight: pick(VIDEO_HEIGHTS, r.videoHeight),
    videoQuality: pick(VIDEO_QUALITIES, r.videoQuality),
    imageQuality: pick(IMAGE_QUALITIES, r.imageQuality),
    imageMaxSize: pick(IMAGE_MAX_SIZES, r.imageMaxSize),
  };
  const options: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(candidates)) {
    if (value !== undefined) options[key] = value;
  }
  return options as ConversionOptions;
}

const asOptions = (options: unknown): ConversionOptions =>
  options && typeof options === "object" ? (options as ConversionOptions) : {};

/**
 * Settings some ffmpeg output formats require; they win over the user's parameters (found by
 * converting a stereo 44.1 kHz file to every format on pi-hub, 2026-12-03).
 */
export const FFMPEG_REQUIRED: Record<string, string[]> = {
  rso: ["-ac", "1"], // "RSO only supports mono"
  tun: ["-ar", "22050"], // "Sample rate must be 22050 for TUN files"
  gsm: ["-ac", "1", "-ar", "8000"], // GSM 06.10: 8 kHz mono
  rco: ["-ac", "1", "-ar", "8000", "-b:a", "6300"], // G.723.1: 8 kHz mono, 6.3 kbit/s
  dts: ["-strict", "experimental"], // the DTS (dca) encoder is experimental
  mlp: ["-strict", "experimental"],
  thd: ["-strict", "experimental"],
  // H.261 / H.263 only take standard picture sizes: CIF (352x288); 3GP's default audio (AMR) has
  // no encoder, AAC does
  h261: ["-vf", "scale=352:288"],
  h263: ["-vf", "scale=352:288"],
  "3gp": ["-vf", "scale=352:288", "-c:a", "aac"],
  "3g2": ["-vf", "scale=352:288", "-c:a", "aac"],
  // DV25 PAL: 720x576, 25 fps, 4:2:0, 48 kHz audio
  dv: ["-vf", "scale=720:576,fps=25", "-pix_fmt", "yuv420p", "-ar", "48000"],
  // DNxHR needs a profile (standard quality, 4:2:2); any resolution
  dnxhr: ["-profile:v", "dnxhr_sq", "-pix_fmt", "yuv422p"],
};

/** Extra ffmpeg output arguments for the chosen settings. */
export function ffmpegOptionArgs(options: unknown, convertTo: string): string[] {
  const o = asOptions(options);
  // the 3CX telephony preset fixes rate, channels and codec
  if (convertTo === "3cx.wav") return [];
  const args: string[] = [];
  if (o.audioBitrate && (LOSSY_AUDIO.has(convertTo) || CRF_VIDEO.has(convertTo))) {
    args.push("-b:a", `${o.audioBitrate}k`);
  }
  if (o.audioSampleRate) args.push("-ar", String(o.audioSampleRate));
  if (o.audioChannels) args.push("-ac", String(o.audioChannels));
  if (o.videoHeight) {
    // never upscale; -2 keeps the width even, as most encoders require
    args.push("-vf", `scale=-2:'min(${o.videoHeight},ih)'`);
  }
  if (o.videoQuality && CRF_VIDEO.has(convertTo)) {
    args.push("-crf", String(CRF[o.videoQuality]));
    // VP9/AV1 only use -crf as a constant-quality target with -b:v 0
    if (convertTo === "webm" || convertTo.startsWith("av1.")) args.push("-b:v", "0");
  }
  const required = FFMPEG_REQUIRED[convertTo];
  if (!required) return args;
  // drop the user's value for any flag the format fixes
  const fixed = new Set(required.filter((arg) => arg.startsWith("-")));
  const kept = args.filter((arg, i) => !fixed.has(arg) && !fixed.has(args[i - 1] ?? ""));
  return [...kept, ...required];
}

/** Extra ImageMagick / GraphicsMagick output arguments. */
export function magickOptionArgs(options: unknown, convertTo: string): string[] {
  const o = asOptions(options);
  const args: string[] = [];
  if (o.imageMaxSize) args.push("-resize", `${o.imageMaxSize}x${o.imageMaxSize}>`);
  if (o.imageQuality && LOSSY_IMAGE.has(convertTo)) args.push("-quality", String(o.imageQuality));
  return args;
}

/**
 * Vips command line. Quality goes into the output name ("out.jpg[Q=80]"); a size limit switches
 * from `vips copy` to `vips thumbnail`, which only ever shrinks.
 */
export function vipsArgs(
  action: string,
  filePath: string,
  targetPath: string,
  convertTo: string,
  options: unknown,
): string[] {
  const o = asOptions(options);
  const target =
    o.imageQuality && LOSSY_IMAGE.has(convertTo)
      ? `${targetPath}[Q=${o.imageQuality}]`
      : targetPath;
  if (o.imageMaxSize) {
    const size = String(o.imageMaxSize);
    return ["thumbnail", filePath, target, size, "--height", size, "--size", "down"];
  }
  return [action, filePath, target];
}
