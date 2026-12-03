<img src="chameleon.png" alt="" width="96" align="right" />

# ChameleonX

**A self-hosted file converter with a Czech / English interface**, built on
[ConvertX](https://github.com/C4illin/ConvertX) by C4illin. It converts between more than a thousand
formats (documents, images, video, audio, e-books, 3D, data files, ...), and the files never leave your server.

ChameleonX is a fork that follows upstream closely. Converters, formats and fixes come from ConvertX
and arrive here automatically. ChameleonX adds its own interface on top.

> Upstream's original documentation is kept in [`README.md`](../README.md) in the repo root. It
> describes all converters and every environment variable, and all of it applies here too.

## What's different from ConvertX

| | ConvertX | ChameleonX |
|---|---|---|
| Interface language | English | **Czech and English (US)**, switchable in the header (CZ / EN) |
| Design | Simple dark/light theme | New look with the chameleon logo and its pink-purple and blue colours: cards, step-by-step convert page, status badges, mobile-friendly navigation |
| Tools page | "Converters", not linked in the menu | "Tools" in the menu, one collapsible card per tool with its formats |
| History | Shown by default | Off on the pi-hub setup (`HIDE_HISTORY=true`); when on: date and time in the chosen language, translated status badges, empty state |
| Results page | Download all, download .tar, delete | Download all and delete (the .tar button is hidden) |
| Accounts | Login required by default | No login on the pi-hub setup (`ALLOW_UNAUTHENTICATED=true` in the compose file) |
| Target formats | Search popup with every format of every converter | **Format dropdown with compatible formats only** (an image is never offered as audio): format buttons in rows, grouped by kind, popular formats first, the rest folded under "More formats", with a filter box |
| Converter | Picked by the user per format | **Tool dropdown with the recommended tool preselected**; other tools that can do the format are one click away |
| Output parameters | None | **Step 3 after picking a format: audio bitrate, sample rate, channels; video resolution and quality; image quality and max. size** |
| Docker image | Full build of all converters | Small app layer on top of upstream's runtime image (`Dockerfile.chameleonx`), which makes rebuilds fast, also on a Raspberry Pi |

### Language selection

The UI language is chosen in this order:

1. **CZ / EN switch** in the header: the choice is stored in a cookie for a year.
2. `UI_LANGUAGE` environment variable (`cs` or `en`): the server's default.
3. The browser's `Accept-Language` (Czech and Slovak get Czech).
4. English.

Dates on the history page follow the UI language (`cs-CZ` / `en-US`) unless `LANGUAGE` is set explicitly.
All texts live in [`src/i18n/messages.ts`](../src/i18n/messages.ts). A test checks that both languages
have the same keys.

### Output format and tool

After a file is added, the **Format** dropdown lists only the formats that make sense for it,
grouped by kind: images → images, vector graphics, PDF; audio → audio; video → video and audio
(extract the sound); documents → documents, PDF, e-books; and so on. Animated GIF/WebP can also
become video. The rules are in [`src/chameleonx/formats.ts`](../src/chameleonx/formats.ts).

The **Tool** dropdown then lists every converter that can produce the format. The recommended one
is preselected and marked; you can switch to another. Recommendations:

| Conversion | Converter |
|---|---|
| Audio, video, subtitles | ffmpeg |
| Raster images (png, jpg, webp, avif, tiff, …) | vips, then ImageMagick |
| HEIC / AVIF input | vips, then libheif |
| JPEG XL | libjxl |
| Raster → SVG | vtracer, then potrace |
| SVG / vector input | Inkscape, then resvg |
| PDF → images / vector / PS | ImageMagick / Inkscape / pdftops |
| PDF → Markdown, text | MarkItDown |
| Office documents, spreadsheets, presentations | LibreOffice |
| Markup (Markdown, HTML, LaTeX, …) | Pandoc |
| E-books | Calibre |
| JSON, YAML, TOML, CSV, XML | dasel |
| 3D models | Assimp |

Anything else falls back to upstream's converter order.

### Output parameters

After picking a format, step 3 "Output parameters" shows the parameters that apply to it.
"Automatic" leaves the tool's defaults:

| Target | Settings |
|---|---|
| Lossy audio (mp3, aac, m4a, ogg, opus, …) | bitrate 64–320 kbps, sample rate, mono/stereo |
| Lossless audio (flac, wav, …) | sample rate, mono/stereo |
| Video (mp4, mkv, mov, webm) | max. resolution (never upscales), quality (CRF 18 / 23 / 28), audio bitrate |
| Lossy images (jpg, webp, avif, heic, jxl) | quality, max. size of the longer side (never upscales) |
| Other images (png, tiff, …) | max. size |

Values are checked against fixed lists on the server
([`src/chameleonx/options.ts`](../src/chameleonx/options.ts)), so nothing typed by a user reaches a
command line. Audio/video parameters are applied by ffmpeg, image parameters by vips, ImageMagick
and GraphicsMagick; with another tool selected the step is hidden.

## Staying in sync with upstream

A workflow, [`sync-upstream.yml`](workflows/sync-upstream.yml), runs every day at 03:17 UTC (and on demand
from the *Actions* tab). It merges `C4illin/ConvertX` `main` into this fork's `main` through GitHub's
*merge-upstream* API.

- The secret `SYNC_TOKEN` must exist: a fine-grained token for this repository only, with
  *Contents* and *Workflows* set to read & write. GitHub's built-in token isn't allowed to update files
  in `.github/workflows`, and upstream changes those often.
- Upstream's own workflows (Docker publishing, lint, tests, ...) are disabled in this fork. The sync job
  switches off any new ones that upstream adds.
- If upstream changes the same lines as ChameleonX, the run fails and GitHub sends an email. Then
  merge by hand:

  ```bash
  git fetch upstream
  git merge upstream/main   # resolve conflicts, run `bun test`
  git push
  ```

To keep conflicts rare, the ChameleonX changes sit mostly in their own files (`src/i18n/`,
`src/components/`, `chameleonx.compose.yaml`, `Dockerfile.chameleonx`, this README). Upstream files
are only changed where their text or markup had to change.

## Deployment

```bash
git clone https://github.com/lukasheinz92/ChameleonX.git chameleonx
cd chameleonx
docker compose up -d --build     # .env selects chameleonx.compose.yaml
```

[`chameleonx.compose.yaml`](../chameleonx.compose.yaml) is the setup running on a home server
(pi-hub). Adjust the volume path, network and environment for your machine:

- data in `/mnt/dietpi_userdata/appdata/chameleonx/data`
- no published ports: the container joins the `nginx-proxy-manager_default` network and is served
  through a reverse proxy at `http://chameleonx:3000`
- secrets such as `JWT_SECRET` go in `/mnt/dietpi_userdata/appdata/chameleonx/chameleonx.env`, which
  is optional (without it every restart logs everybody out)
- `ALLOW_UNAUTHENTICATED=true`: no login needed (upstream's variable, upstream default `false`)
- `HIDE_HISTORY=true`: no History page (upstream's variable, upstream default `false`, so history is shown)
- `--build` also pulls the newest `ghcr.io/c4illin/convertx:main` runtime image, so the converters
  update together with the app

> [!WARNING]
> With `ALLOW_UNAUTHENTICATED=true` (set in `chameleonx.compose.yaml`) anyone who can open the
> site can convert files on your server. On a public address, restrict access in the reverse proxy
> (an access list for your LAN or basic auth), or set it to `false`. With accounts on, the first
> visitor of a fresh install creates the admin account, and further registration is off
> (`ACCOUNT_REGISTRATION=false`).

All of upstream's environment variables work unchanged (see the root [`README.md`](../README.md)). ChameleonX adds:

| Name | Default | Description |
|---|---|---|
| `UI_LANGUAGE` | *(browser language)* | Default UI language, `cs` or `en`. The CZ/EN switch overrides it per browser. |

## Development

```bash
bun install
bun run dev        # http://localhost:3000 (set HTTP_ALLOWED=true for plain http)
bun test           # unit + page tests
bun run lint
```

- Text in the interface: add the key to **both** `en` and `cs` in `src/i18n/messages.ts`. On the
  server, call `translator(lang)` (pages get `lang` from the `i18n` plugin in `src/i18n/server.ts`). In
  browser scripts, call `ct(key)` from `src/i18n/client.ts`.
- Theme colours are in `src/theme/theme.css`, and shared styles (`article`, `btn-*`, `input`, `badge`,
  `data-table`, ...) in `src/main.css`.

## License

[AGPL-3.0](../LICENSE), like ConvertX. The footer of every page links to this repository, where the
source of the running version is available.
