// ChameleonX: per-request UI language.
//
// Order: `lang` cookie (set by the CZ/EN switch) > UI_LANGUAGE env > browser Accept-Language > en.
// Every page that renders text does `.use(i18n)` and gets `lang` + `t` in its handler context.

import { Elysia, t as schema } from "elysia";

import { WEBROOT } from "../helpers/env";
import { isLang, type Lang, translator } from "./messages";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

const envLanguage = (): Lang | undefined => {
  const value = process.env.UI_LANGUAGE?.toLowerCase().slice(0, 2);
  return isLang(value) ? value : undefined;
};

/** Picks the first supported language from an Accept-Language header ("cs-CZ,cs;q=0.9,en;q=0.8"). */
export function fromAcceptLanguage(header: string | null | undefined): Lang | undefined {
  if (!header) return undefined;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag = "", ...rest] = part.trim().split(";");
      const q = rest.find((p) => p.trim().startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.slice(0, 2);
    // Slovak readers get Czech rather than English.
    if (base === "sk") return "cs";
    if (isLang(base)) return base;
  }
  return undefined;
}

export function resolveLang(cookieValue: unknown, acceptLanguage?: string | null): Lang {
  if (isLang(cookieValue)) return cookieValue;
  return envLanguage() ?? fromAcceptLanguage(acceptLanguage) ?? "en";
}

/** Same-origin path to return to after switching language; never an external URL. */
export function backPath(referer: string | null | undefined, host: string | null | undefined) {
  const home = `${WEBROOT}/`;
  if (!referer) return home;
  try {
    const url = new URL(referer);
    if (host && url.host !== host) return home;
    if (!url.pathname.startsWith(WEBROOT || "/")) return home;
    if (url.pathname.startsWith(`${WEBROOT}/lang/`)) return home;
    return `${url.pathname}${url.search}`;
  } catch {
    return home;
  }
}

export const i18n = new Elysia({ name: "chameleonx/i18n" })
  .derive({ as: "global" }, ({ cookie, request }) => {
    const lang = resolveLang(cookie.lang?.value, request.headers.get("accept-language"));
    return { lang, t: translator(lang) };
  })
  .get(
    "/lang/:code",
    ({ params: { code }, cookie: { lang }, request, redirect }) => {
      if (isLang(code) && lang) {
        lang.set({
          value: code,
          path: `${WEBROOT}/`,
          maxAge: ONE_YEAR_SECONDS,
          sameSite: "lax",
          httpOnly: true,
        });
      }
      return redirect(backPath(request.headers.get("referer"), request.headers.get("host")), 302);
    },
    { params: schema.Object({ code: schema.String() }) },
  );
