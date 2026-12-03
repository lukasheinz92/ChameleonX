// ChameleonX: translations in the browser bundles. The language comes from <html lang>,
// which the server sets per request; anything else falls back to English.

import { isLang, type MessageKey, type Params, translate } from "./messages";

const currentLang = () => {
  const lang = typeof document === "undefined" ? "" : document.documentElement.lang;
  return isLang(lang) ? lang : "en";
};

export const ct = (key: MessageKey, params?: Params) => translate(currentLang(), key, params);
