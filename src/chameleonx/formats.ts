// ChameleonX: what a format *is* (image, audio, ...), which conversions make sense, and which
// converter to use when the user should not have to choose one.
//
// Upstream lists every target of every converter that can read the input, e.g. ffmpeg offers
// mp3 for a png. Here every format gets a category, and only targets in a compatible category
// are offered (images -> images/vector/PDF, audio -> audio, video -> video/audio/frames, ...).

import { properties as ffmpegProperties } from "../converters/ffmpeg";
import { normalizeFiletype } from "../helpers/normalizeFiletype";

export const CATEGORIES = [
  "image",
  "vector",
  "print",
  "document",
  "spreadsheet",
  "presentation",
  "ebook",
  "audio",
  "video",
  "subtitle",
  "data",
  "model",
  "email",
  "contacts",
] as const;
export type Category = (typeof CATEGORIES)[number];

const list = (formats: string) => formats.trim().split(/\s+/);

/** Hand-picked categories; they win over everything derived from the converters. */
const EXPLICIT: Record<Category, string[]> = {
  image: list(`
    png jpg jpeg jpe pjpeg jfif webp avif heic heif heics heifs hif gif apng bmp bmp2 bmp3 tif tiff
    ptif bigtiff tiff64 ico cur icns jxl jp2 j2k jpx jpm jpc jpt j2c qoi tga ppm pgm pbm pnm pam pcx
    psd psb xcf dds exr hdr dng cr2 cr3 crw nef nrw arw sr2 srf orf rw2 raf srw pef dcr kdc mrw erf
    3fr iiq mef mos rwl x3f raw dcraw farbfeld jng mng miff wbmp xbm xpm sgi ras sun fits fts ora
    pict pct wpg png8 png24 png32 png48 png64 png00 gif87 vips nii nii.gz hdr.gz img img.gz jbig jbg
  `),
  vector: list(
    `svg svgz eps epsi epsf eps2 eps3 ept ept2 ept3 ai emf wmf cdr dxf fxg hpgl odg fig xfig sif msvg rsvg mvg`,
  ),
  print: list(`pdf pdfa epdf ps ps2 ps3 postscript xps oxps djvu djv dvi xdv pcl`),
  document: list(`
    doc docx docm dot dotx dotm odt ott fodt rtf txt text md markdown gfm commonmark commonmark_x
    markdown_mmd markdown_phpextra markdown_strict html htm xhtml shtml html4 html5 chunkedhtml tex
    latex context rst org asciidoc asciidoc_legacy asciidoctor textile mediawiki dokuwiki jira twiki
    tikiwiki vimwiki zimwiki xwiki creole muse haddock man ms texinfo docbook docbook4 docbook5 jats
    jats_archiving jats_articleauthoring jats_publishing tei icml opml ipynb typst djot markua wpd
    wps wri abw zabw lwp hwp sxw sdw pages cwk 602 plain bibtex biblatex csljson endnotexml ris
    revealjs beamer slidy slideous dzslides s5 opendocument t2t xml_jats ansi
  `),
  spreadsheet: list(`xls xlsx xlsm xlt xltx xltm ods ots fods csv tsv dif slk numbers`),
  presentation: list(`ppt pptx pps ppsx pot potx odp otp key`),
  ebook: list(`
    epub epub2 epub3 kepub.epub mobi azw azw3 azw4 fb2 lit lrf pdb pml rb snb tcr oeb txtz htmlz cbz
    cbr cb7 cbt cba chm
  `),
  audio: list(`
    mp3 aac m4a m4b m4r flac wav w64 aif aiff aifc ogg oga opus spx wma wv ape tta tak alac ac3 eac3
    dts amr awb au snd caf mp2 mpa mp1 mpc ra voc gsm mid midi mod s3m xm it 3cx.wav dsf mka
  `),
  video: list(`
    mp4 m4v mkv mk3d webm avi mov qt wmv asf flv f4v mpg mpeg m1v m2v ts mts m2ts m2t vob ogv 3gp 3g2
    mxf rm rmvb dv nut y4m ivf hevc h264 h265 h266 264 265 266 av1 av1.mkv av1.mp4 h264.mkv
    h264.mp4 h265.mkv h265.mp4 h266.mkv swf
  `),
  subtitle: list(
    `srt ass ssa vtt webvtt sub sbv ttml dfxp lrc smi sami mpl2 microdvd scc jacosub vplayer realtext pjs`,
  ),
  data: list(`json yaml yml toml xml geojson hjson`),
  model: list(`
    obj fbx gltf glb gltf2 glb2 stl stlb ply plyb dae collada 3ds blend x3d x3db 3mf usd usda usdc
    usdz ifc ifczip step stp off lwo lws lxo ms3d md2 md3 md5mesh ac ac3d b3d bvh cob q3o q3s irr
    irrmesh ogex assbin assjson assxml pbrt
  `),
  email: list(`eml msg mbox`),
  contacts: list(`vcf`),
};

/**
 * Formats that are not files people want: ffmpeg devices, protocols and muxer variants, raw
 * pixel/sample layouts. They are never offered as targets.
 */
const JUNK = new Set(
  list(`
    null rtp rtsp http https ftp hls dash image2 image2pipe lavfi concat ffmetadata ffmeta md5 crc
    tee kmsgrab x11grab video4linux2 alsa pulse sndio oss fbdev jack openal iec61883 sdp spdif mpjpeg
    ism isma mpd m3u8 chk data file clipboard screenshot info label caption pattern plasma xc gradient
    radial fractal histogram identity thumbnail preview tile stegano matte mask hald inline mono
    rawvideo bayer bayera rgb rgba rgbo bgr bgra bgro cmyk cmyka gray graya yuv yuv10 uyvy ycbcr
    ycbcra pal s8 u8 s16le s16be s24le s24be s32le s32be u16le u16be u24le u24be u32le u32be f32le
    f32be f64le f64be alaw mulaw sw ub uw ul al wn sb pdfpage strimg
  `),
);

/** Spellings of the same format: in the simple picker only the first one of each group is shown. */
const ALIASES: string[][] = [
  ["jpg", "jpeg", "jpe", "pjpeg", "jfif"],
  ["tiff", "tif"],
  ["html", "htm", "shtml", "html5", "html4"],
  ["md", "markdown"],
  ["yaml", "yml"],
  ["mpg", "mpeg"],
  ["png", "png32", "png24", "png8", "png48", "png64", "png00"],
  ["bmp", "bmp3", "bmp2"],
  ["eps", "epsf", "eps2", "eps3", "ept", "ept2", "ept3", "epsi"],
  ["ps", "postscript", "ps2", "ps3"],
  ["gif", "gif87"],
  ["epub", "epub3", "epub2"],
  ["vtt", "webvtt"],
  ["txt", "text", "plain"],
  ["djvu", "djv"],
  ["midi", "mid"],
];
const aliasOf = new Map<string, string>();
for (const [main, ...others] of ALIASES) for (const other of others) aliasOf.set(other, main!);

/** One name per format: "jpeg", "jpg" and "JPG" are all "jpg". */
const canonical = (format: string) => {
  const normalized = normalizeFiletype(format);
  return aliasOf.get(normalized) ?? normalized;
};

/** Shown first in each category, in this order; everything else follows alphabetically. */
const POPULAR = list(`
  png jpg webp avif heic gif tiff bmp ico jxl svg eps pdf docx odt rtf txt md html tex xlsx ods
  csv pptx odp epub mobi azw3 mp3 flac wav m4a aac ogg opus mp4 mkv webm mov avi srt vtt ass json
  yaml toml xml obj glb gltf stl fbx eml vcf
`);
const popularRank = new Map(POPULAR.map((format, index) => [format, index]));

/** Which target categories make sense for an input category. */
const COMPATIBLE: Record<Category, Category[]> = {
  image: ["image", "vector", "print"],
  vector: ["vector", "image", "print"],
  print: ["print", "image", "vector", "document"],
  document: ["document", "print", "ebook"],
  spreadsheet: ["spreadsheet", "print", "data"],
  presentation: ["presentation", "print", "image"],
  ebook: ["ebook", "document", "print"],
  audio: ["audio"],
  // frames/subtitles out of a video need extra choices (which frame, which track): not offered
  video: ["video", "audio"],
  subtitle: ["subtitle"],
  data: ["data", "spreadsheet"],
  model: ["model"],
  email: ["email", "document"],
  contacts: ["spreadsheet", "contacts"],
};

/** Animated images may also become videos (gif -> mp4). */
const ANIMATED_IMAGES = new Set(["gif", "apng", "webp"]);

// --- categories derived from the converters, for the hundreds of formats not listed above --
const derived = new Map<string, Category>();
const derive = (formats: readonly string[] | undefined, category: Category) => {
  for (const format of formats ?? []) if (!derived.has(format)) derived.set(format, category);
};
{
  const ff = ffmpegProperties as unknown as {
    from: Record<string, string[]>;
    to: Record<string, string[]>;
  };
  const audioIn = new Set(ff.from.audio);
  const videoIn = new Set(ff.from.video);
  derive(ff.from.subtitles, "subtitle");
  derive(ff.to.subtitles, "subtitle");
  derive(
    [...audioIn].filter((f) => !videoIn.has(f)),
    "audio",
  );
  derive([...videoIn], "video");
  derive(ff.from.images, "image");
  derive(ff.to.images, "image");
}

/** Category by converter: used for formats that neither list above nor ffmpeg knows. */
const CONVERTER_CATEGORY: Record<string, Category> = {
  assimp: "model",
  calibre: "ebook",
  dasel: "data",
  libreoffice: "document",
  pandoc: "document",
  xelatex: "document",
  markitDown: "document",
  msgconvert: "email",
  vcf: "contacts",
  djvu: "print",
  pdftops: "print",
  inkscape: "vector",
  dvisvgm: "vector",
  imagemagick: "image",
  graphicsmagick: "image",
  vips: "image",
  libheif: "image",
  libjxl: "image",
  resvg: "image",
  potrace: "image",
  vtracer: "image",
  ffmpeg: "video",
};

export function categoryOf(format: string, converter?: string): Category | undefined {
  const f = format.toLowerCase();
  for (const category of CATEGORIES) if (EXPLICIT[category].includes(f)) return category;
  return derived.get(f) ?? (converter ? CONVERTER_CATEGORY[converter] : undefined);
}

export function isCompatible(from: string, to: string, converter?: string): boolean {
  if (JUNK.has(to)) return false;
  const fromCategory = categoryOf(from);
  // unknown inputs keep upstream's behaviour: offer everything the converters can do
  if (!fromCategory) return true;
  const toCategory = categoryOf(to, converter);
  if (!toCategory) return false;
  if (fromCategory === "image" && toCategory === "video") return ANIMATED_IMAGES.has(from);
  return COMPATIBLE[fromCategory].includes(toCategory);
}

const byPopularity = (a: string, b: string) => {
  const ra = popularRank.get(a) ?? Number.MAX_SAFE_INTEGER;
  const rb = popularRank.get(b) ?? Number.MAX_SAFE_INTEGER;
  return ra - rb || a.localeCompare(b);
};

export const isPopular = (format: string) => popularRank.has(format);

// --- choosing a converter --------------------------------------------------------------------
const RASTER_TO_VECTOR = ["vtracer", "potrace", "inkscape", "imagemagick"];
const RASTER = ["vips", "imagemagick", "graphicsmagick", "libheif", "libjxl", "ffmpeg", "inkscape"];
const VECTOR_IN = ["inkscape", "resvg", "imagemagick", "vips", "graphicsmagick"];
const OFFICE = ["libreoffice", "pandoc", "calibre", "markitDown"];
const MARKUP = ["pandoc", "libreoffice", "calibre", "xelatex", "markitDown"];

/**
 * Recommended converter for one conversion. Rules, in order:
 *
 * - Audio/video/subtitles: ffmpeg
 * - JPEG XL in or out: libjxl (reference encoder); HEIC/HEIF in: vips, then libheif
 * - Raster -> SVG: vtracer (colour tracing), then potrace (black & white)
 * - Vector in (svg, eps, emf, ...): Inkscape, then resvg
 * - Raster images: vips (fast, low memory), then ImageMagick
 * - PDF in: images via ImageMagick (300 dpi), text via markitdown, PostScript via pdftops, office
 *   formats via LibreOffice
 * - Office documents: LibreOffice; markup (md, html, tex, ...): pandoc; e-books: calibre
 * - Otherwise: upstream's converter order
 */
export function recommendedConverter(from: string, to: string, candidates: string[]): string {
  const fromCategory = categoryOf(from);
  const toCategory = categoryOf(to);
  const first = (order: string[]) => order.find((name) => candidates.includes(name));

  const pick = (() => {
    if (fromCategory === "audio" || fromCategory === "video" || toCategory === "audio")
      return first(["ffmpeg"]);
    if (toCategory === "video" || toCategory === "subtitle") return first(["ffmpeg"]);
    if (from === "jxl" || to === "jxl") return first(["libjxl", "vips", "imagemagick"]);
    if (["heic", "heif", "heics", "heifs", "hif", "avif"].includes(from))
      return first(["vips", "libheif", "imagemagick"]);
    if (fromCategory === "image" && toCategory === "vector") return first(RASTER_TO_VECTOR);
    if (fromCategory === "vector") return first(VECTOR_IN);
    if (fromCategory === "image" && toCategory === "print")
      return first(["imagemagick", "graphicsmagick", "vips"]);
    if (fromCategory === "image") return first(RASTER);
    if (fromCategory === "print") {
      if (toCategory === "image") return first(["imagemagick", "vips", "graphicsmagick"]);
      if (toCategory === "vector") return first(["inkscape", "dvisvgm", "imagemagick"]);
      if (to === "ps" || to === "eps") return first(["pdftops", "inkscape"]);
      if (["md", "txt"].includes(to)) return first(["markitDown", "pandoc", "calibre"]);
      return first(["libreoffice", "calibre", "pandoc", "markitDown"]);
    }
    if (fromCategory === "ebook") return first(["calibre", "pandoc", "libreoffice"]);
    if (fromCategory === "spreadsheet" || fromCategory === "presentation")
      return first(["libreoffice", "dasel", "markitDown", "pandoc"]);
    if (fromCategory === "document") {
      const office = ["doc", "docx", "docm", "odt", "ott", "rtf", "wpd", "wps", "pages"];
      return first(office.includes(from) ? OFFICE : MARKUP);
    }
    if (fromCategory === "data") return first(["dasel"]);
    if (fromCategory === "model") return first(["assimp"]);
    return undefined;
  })();

  return pick ?? candidates[0]!;
}

/**
 * Targets a converter lists but cannot produce with the tools in the image. Found by converting a
 * real file to every target on pi-hub (2026-12-03); formats that only need fixed settings are made
 * to work in FFMPEG_REQUIRED (src/chameleonx/options.ts) instead.
 */
const CANNOT_WRITE: Record<string, Set<string>> = {
  ffmpeg: new Set([
    // no encoder for the format's codec in Debian's ffmpeg ("Encoder not found")
    "oma", // ATRAC3
    "ac4",
    "amr", // AMR-NB (libopencore-amrnb not built in)
    "bit", // G.729
    "cvg", // PSX ADPCM
    "lbc", // iLBC
    // the muxer rejects the audio ffmpeg picks for it ("Invalid argument")
    "drc",
    "mmf",
    // video without an encoder: VVC/H.266, AVS 1-3, CAVS, EVC, VC-1
    "266",
    "vvc",
    "h266.mkv",
    "avs",
    "avs2",
    "avs3",
    "cavs",
    "evc",
    "vc1",
    "rcv",
    // video formats that need special input (fixed sizes, rates, an audio track, ...) that
    // ordinary videos don't have
    "302",
    "amv",
    "dnxhd",
    "flm",
    "gxf",
    "psp",
    "tco",
  ]),
};

// --- picker data -----------------------------------------------------------------------------
/** A target format; `converter` is the recommended one, `converters` all that can do it. */
export type SimpleTarget = {
  target: string;
  converter: string;
  converters: string[];
  popular: boolean;
};

/**
 * Targets for the simple picker: compatible formats only, each once (aliases folded), grouped by
 * category, popular formats first, with the recommended converter.
 */
export function simpleTargets(
  from: string,
  targetsByConverter: Record<string, string[]>,
): [Category, SimpleTarget[]][] {
  const candidates = new Map<string, string[]>();
  const self = canonical(from);
  for (const [converter, targets] of Object.entries(targetsByConverter)) {
    for (const target of targets) {
      if (canonical(target) === self || !isCompatible(from, target, converter)) continue;
      if (CANNOT_WRITE[converter]?.has(target)) continue;
      const converters = candidates.get(target) ?? [];
      converters.push(converter);
      candidates.set(target, converters);
    }
  }

  const groups = new Map<Category, SimpleTarget[]>();
  for (const [target, converters] of candidates) {
    const main = aliasOf.get(target);
    if (main && candidates.has(main)) continue;
    const category = categoryOf(target, converters[0]);
    if (!category) continue;
    const entries = groups.get(category) ?? [];
    const recommended = recommendedConverter(from, target, converters);
    entries.push({
      target,
      converter: recommended,
      converters: [recommended, ...converters.filter((c) => c !== recommended)],
      popular: isPopular(target),
    });
    groups.set(category, entries);
  }

  const fromCategory = categoryOf(from);
  const order: Category[] = fromCategory
    ? [...COMPATIBLE[fromCategory], ...CATEGORIES]
    : [...CATEGORIES];
  return [...new Set(order)]
    .filter((category) => groups.has(category))
    .map((category) => [
      category,
      groups.get(category)!.sort((a, b) => byPopularity(a.target, b.target)),
    ]);
}
