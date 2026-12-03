import { version } from "../../package.json";
import { assetUrl } from "../helpers/assetUrl";
import { type Lang, translate } from "../i18n/messages";

export const BaseHtml = ({
  children,
  title = "ConvertX",
  webroot = "",
  lang = "en",
}: {
  children: JSX.Element;
  title?: string;
  webroot?: string;
  lang?: Lang;
}) => (
  <html lang={lang}>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="webroot" content={webroot} />
      <meta name="theme-color" content="#18181b" />
      <title safe>{title}</title>
      <link rel="stylesheet" href={assetUrl(webroot, "generated.css")} />
      <link rel="icon" type="image/svg+xml" href={`${webroot}/favicon.svg`} />
      <link rel="apple-touch-icon" sizes="180x180" href={`${webroot}/apple-touch-icon.png`} />
      <link rel="icon" type="image/png" sizes="32x32" href={`${webroot}/favicon-32x32.png`} />
      <link rel="icon" type="image/png" sizes="16x16" href={`${webroot}/favicon-16x16.png`} />
      <link rel="manifest" href={`${webroot}/site.webmanifest`} />
    </head>
    <body
      class="
        relative flex min-h-screen w-full flex-col bg-neutral-900 font-sans text-neutral-200
        antialiased
      "
    >
      <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div class="absolute -top-40 -left-32 size-128 rounded-full bg-accent-500/15 blur-3xl" />
        <div class="absolute -top-24 -right-40 size-112 rounded-full bg-accent-alt/15 blur-3xl" />
      </div>
      {children}
      <footer class="w-full">
        <div
          class="
            flex flex-wrap items-center justify-center gap-x-2 p-6 text-center text-sm
            text-neutral-500
          "
        >
          <a
            href="https://github.com/lukasheinz92/ChameleonX"
            class="
              font-medium text-neutral-400
              hover:text-accent-500
            "
          >
            ChameleonX
          </a>
          <span aria-hidden="true">·</span>
          <span safe>{translate(lang, "footer.basedOn")}</span>
          <a
            href="https://github.com/C4illin/ConvertX"
            class="
              text-neutral-400
              hover:text-accent-500
            "
          >
            ConvertX
          </a>
          <span safe>v{version || ""}</span>
        </div>
      </footer>
    </body>
  </html>
);
