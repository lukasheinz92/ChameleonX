// ChameleonX: UI translations (Czech + English US). Used on the server (pages) and in the
// client bundles (public/*.ts), so keep this file free of server-only imports.

export const LANGS = ["cs", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** BCP 47 locale used for dates and numbers per UI language. */
export const LOCALES: Record<Lang, string> = { cs: "cs-CZ", en: "en-US" };

/** Short label shown in the language switch. */
export const LANG_LABELS: Record<Lang, string> = { cs: "CZ", en: "EN" };

export const isLang = (value: unknown): value is Lang =>
  typeof value === "string" && (LANGS as readonly string[]).includes(value);

const en = {
  // navigation
  "nav.convert": "Convert",
  "nav.history": "History",
  "nav.converters": "Tools",
  "nav.account": "Account",
  "nav.logout": "Logout",
  "nav.login": "Login",
  "nav.register": "Register",
  "nav.language": "Language",
  "nav.menu": "Menu",

  // footer
  "footer.basedOn": "Based on",

  // page titles
  "title.convert": "Convert",
  "title.login": "Login",
  "title.register": "Register",
  "title.setup": "Setup",
  "title.account": "Account",
  "title.result": "Result",
  "title.history": "History",
  "title.converters": "Tools",

  // convert page
  "convert.title": "Convert",
  "convert.subtitle":
    "Drop your files, pick a target format and download the result. More than a thousand formats, all on your own server.",
  "convert.step.files": "Files",
  "convert.step.files.hint": "Add one or more files of the same type.",
  "convert.drop.choose": "Choose files",
  "convert.drop.or": "or drag them here",
  "convert.step.format": "Output format",
  "convert.step.format.hint":
    "Choose the output format. The best tool is preselected, you can change it.",
  "convert.search": "Search for conversions",
  "convert.convertTo": "Convert to",
  "convert.button": "Convert",
  "convert.uploading": "Uploading...",
  "convert.remove": "Remove",
  "convert.using": "using",

  // results page
  "results.title": "Results",
  "results.delete": "Delete",
  "results.tar": "Download .tar",
  "results.all": "Download all",
  "results.col.file": "Converted file",
  "results.col.status": "Status",
  "results.col.actions": "Actions",
  "results.unavailable": "Unavailable",
  "results.preview": "Preview",
  "results.download": "Download",
  "results.progress": "{done} of {total} files converted",
  "results.empty": "Waiting for the first file…",

  // file / job statuses
  "status.Done": "Done",
  "status.completed": "Completed",
  "status.pending": "Pending",
  "status.not started": "Not started",
  "status.Failed, check logs": "Failed, check logs",
  "error.show": "Show the reason",
  "error.hint.noEncoder": "This tool can read this format but cannot write it. Choose another format or tool.",
  "error.hint.badInput": "The input file looks damaged or is not what its extension says.",
  "status.File type not supported": "File type not supported",

  // history page
  "history.title": "History",
  "history.subtitle": "Your recent conversions.",
  "history.deleteSelected": "Delete selected",
  "history.selectAll": "Select all",
  "history.expand": "Expand details",
  "history.col.time": "Time",
  "history.col.files": "Files",
  "history.col.done": "Done",
  "history.col.status": "Status",
  "history.col.actions": "Actions",
  "history.details": "Detailed file information",
  "history.view": "View results",
  "history.delete": "Delete job",
  "history.empty": "No conversions yet.",
  "history.start": "Convert a file",
  "history.confirmDelete":
    "Are you sure you want to delete {count} job(s)? This action cannot be undone.",
  "history.deleted": "Successfully deleted {deleted} job(s).",
  "history.deletePartlyFailed": "Failed to delete {failed} job(s).",
  "history.deleteFailed": "Failed to delete jobs. Please try again.",
  "history.deleteError": "An error occurred while deleting jobs. Please try again.",

  // converters page
  "converters.title": "Tools",
  "converters.subtitle": "{count} tools are installed. Click a row to see its formats.",
  "converters.col.converter": "Tool",
  "converters.col.from": "From",
  "converters.col.to": "To",
  "converters.count": "Count: {count}",

  // auth pages
  "auth.email": "Email",
  "auth.password": "Password",
  "login.title": "Welcome back",
  "login.subtitle": "Sign in to continue converting.",
  "login.submit": "Login",
  "register.title": "Create an account",
  "register.subtitle": "Register to start converting files.",
  "register.submit": "Register",
  "setup.welcome": "Welcome to {brand}!",
  "setup.subtitle": "This is the first start. Create the first account to get going.",
  "setup.create": "Create your account",
  "setup.submit": "Create account",
  "setup.issues": "Report any issues on",
  "account.title": "Account",
  "account.subtitle": "Change your email or password.",
  "account.newPassword": "Password (leave blank for unchanged)",
  "account.currentPassword": "Current Password",
  "account.submit": "Update",

  // errors
  "error.invalidCredentials": "Invalid credentials.",
  "error.emailInUse": "Email already in use.",

  // format categories and the target picker
  "category.image": "Images",
  "category.vector": "Vector graphics",
  "category.print": "PDF & print",
  "category.document": "Documents",
  "category.spreadsheet": "Spreadsheets",
  "category.presentation": "Presentations",
  "category.ebook": "E-books",
  "category.audio": "Audio",
  "category.video": "Video",
  "category.subtitle": "Subtitles",
  "category.data": "Data",
  "category.model": "3D models",
  "category.email": "E-mail",
  "category.contacts": "Contacts",
  "picker.uploadFirst": "Add a file first",
  "picker.none": "No conversions for this file type",
  "picker.recommended": "recommended",
  "picker.format": "Format",
  "picker.tool": "Tool",
  "picker.chooseFormat": "Choose a format…",
  "picker.moreGroup": "{category}: more formats",
  "picker.more": "More formats ({count})",
  "picker.filter": "Filter formats…",
  "picker.noMatch": "No format matches",

  // conversion settings
  "options.title": "Output parameters",
  "options.hint": "Optional. “Automatic” keeps the tool’s defaults.",
  "options.auto": "Automatic",
  "options.audioBitrate": "Audio bitrate",
  "options.sampleRate": "Sample rate",
  "options.channels": "Channels",
  "options.mono": "Mono",
  "options.stereo": "Stereo",
  "options.videoHeight": "Max. resolution",
  "options.videoQuality": "Video quality",
  "options.quality.high": "High (larger file)",
  "options.quality.medium": "Medium",
  "options.quality.low": "Low (smaller file)",
  "options.imageQuality": "Image quality",
  "options.imageMaxSize": "Max. size (longer side)",
} as const;

export type MessageKey = keyof typeof en;

const cs: Record<MessageKey, string> = {
  "nav.convert": "Převést",
  "nav.history": "Historie",
  "nav.converters": "Nástroje",
  "nav.account": "Účet",
  "nav.logout": "Odhlásit",
  "nav.login": "Přihlásit",
  "nav.register": "Registrace",
  "nav.language": "Jazyk",
  "nav.menu": "Nabídka",

  "footer.basedOn": "Postaveno na",

  "title.convert": "Převést",
  "title.login": "Přihlášení",
  "title.register": "Registrace",
  "title.setup": "Nastavení",
  "title.account": "Účet",
  "title.result": "Výsledek",
  "title.history": "Historie",
  "title.converters": "Nástroje",

  "convert.title": "Převést",
  "convert.subtitle":
    "Přetáhněte soubory, vyberte cílový formát a stáhněte výsledek. Přes tisíc formátů, vše na vlastním serveru.",
  "convert.step.files": "Soubory",
  "convert.step.files.hint": "Přidejte jeden nebo více souborů stejného typu.",
  "convert.drop.choose": "Vyberte soubory",
  "convert.drop.or": "nebo je sem přetáhněte",
  "convert.step.format": "Výstupní formát",
  "convert.step.format.hint":
    "Vyberte výstupní formát. Nejvhodnější nástroj je předvybraný, můžete ho změnit.",
  "convert.search": "Hledat převody",
  "convert.convertTo": "Převést na",
  "convert.button": "Převést",
  "convert.uploading": "Nahrávání…",
  "convert.remove": "Odebrat",
  "convert.using": "pomocí",

  "results.title": "Výsledky",
  "results.delete": "Smazat",
  "results.tar": "Stáhnout .tar",
  "results.all": "Stáhnout vše",
  "results.col.file": "Převedený soubor",
  "results.col.status": "Stav",
  "results.col.actions": "Akce",
  "results.unavailable": "Nedostupné",
  "results.preview": "Náhled",
  "results.download": "Stáhnout",
  "results.progress": "Převedeno {done} z {total} souborů",
  "results.empty": "Čekám na první soubor…",

  "status.Done": "Hotovo",
  "status.completed": "Dokončeno",
  "status.pending": "Probíhá",
  "status.not started": "Nezahájeno",
  "status.Failed, check logs": "Selhalo",
  "error.show": "Zobrazit důvod",
  "error.hint.noEncoder": "Tento nástroj umí formát číst, ale ne do něj zapisovat. Zvolte jiný formát nebo nástroj.",
  "error.hint.badInput": "Vstupní soubor je zřejmě poškozený nebo neodpovídá své příponě.",
  "status.File type not supported": "Nepodporovaný typ souboru",

  "history.title": "Historie",
  "history.subtitle": "Vaše nedávné převody.",
  "history.deleteSelected": "Smazat vybrané",
  "history.selectAll": "Vybrat vše",
  "history.expand": "Zobrazit podrobnosti",
  "history.col.time": "Čas",
  "history.col.files": "Soubory",
  "history.col.done": "Hotovo",
  "history.col.status": "Stav",
  "history.col.actions": "Akce",
  "history.details": "Podrobnosti o souborech",
  "history.view": "Zobrazit výsledky",
  "history.delete": "Smazat úlohu",
  "history.empty": "Zatím žádné převody.",
  "history.start": "Převést soubor",
  "history.confirmDelete": "Opravdu chcete smazat úlohy ({count})? Tuto akci nelze vrátit.",
  "history.deleted": "Smazané úlohy: {deleted}.",
  "history.deletePartlyFailed": "Nepodařilo se smazat úlohy: {failed}.",
  "history.deleteFailed": "Úlohy se nepodařilo smazat. Zkuste to prosím znovu.",
  "history.deleteError": "Při mazání úloh došlo k chybě. Zkuste to prosím znovu.",

  "converters.title": "Nástroje",
  "converters.subtitle": "Nainstalované nástroje: {count}. Kliknutím na řádek zobrazíte formáty.",
  "converters.col.converter": "Nástroj",
  "converters.col.from": "Z formátů",
  "converters.col.to": "Do formátů",
  "converters.count": "Počet: {count}",

  "auth.email": "E-mail",
  "auth.password": "Heslo",
  "login.title": "Vítejte zpět",
  "login.subtitle": "Pro pokračování se přihlaste.",
  "login.submit": "Přihlásit se",
  "register.title": "Vytvořit účet",
  "register.subtitle": "Zaregistrujte se a začněte převádět soubory.",
  "register.submit": "Zaregistrovat se",
  "setup.welcome": "Vítejte v {brand}!",
  "setup.subtitle": "Toto je první spuštění. Pro začátek vytvořte první účet.",
  "setup.create": "Vytvořte si účet",
  "setup.submit": "Vytvořit účet",
  "setup.issues": "Chyby hlaste na",
  "account.title": "Účet",
  "account.subtitle": "Změňte svůj e-mail nebo heslo.",
  "account.newPassword": "Heslo (nechte prázdné, pokud ho nechcete měnit)",
  "account.currentPassword": "Současné heslo",
  "account.submit": "Uložit",

  "error.invalidCredentials": "Neplatné přihlašovací údaje.",
  "error.emailInUse": "Tento e-mail se už používá.",

  "category.image": "Obrázky",
  "category.vector": "Vektorová grafika",
  "category.print": "PDF a tisk",
  "category.document": "Dokumenty",
  "category.spreadsheet": "Tabulky",
  "category.presentation": "Prezentace",
  "category.ebook": "E-knihy",
  "category.audio": "Zvuk",
  "category.video": "Video",
  "category.subtitle": "Titulky",
  "category.data": "Data",
  "category.model": "3D modely",
  "category.email": "E-mail",
  "category.contacts": "Kontakty",
  "picker.uploadFirst": "Nejdřív přidejte soubor",
  "picker.none": "Pro tento typ souboru nejsou převody",
  "picker.recommended": "doporučeno",
  "picker.format": "Formát",
  "picker.tool": "Nástroj",
  "picker.chooseFormat": "Vyberte formát…",
  "picker.moreGroup": "{category}: další formáty",
  "picker.more": "Další formáty ({count})",
  "picker.filter": "Hledat formát…",
  "picker.noMatch": "Žádný formát neodpovídá",

  "options.title": "Parametry výstupu",
  "options.hint": "Volitelné. „Automaticky“ ponechá výchozí hodnoty nástroje.",
  "options.auto": "Automaticky",
  "options.audioBitrate": "Datový tok zvuku",
  "options.sampleRate": "Vzorkovací frekvence",
  "options.channels": "Kanály",
  "options.mono": "Mono",
  "options.stereo": "Stereo",
  "options.videoHeight": "Max. rozlišení",
  "options.videoQuality": "Kvalita videa",
  "options.quality.high": "Vysoká (větší soubor)",
  "options.quality.medium": "Střední",
  "options.quality.low": "Nízká (menší soubor)",
  "options.imageQuality": "Kvalita obrázku",
  "options.imageMaxSize": "Max. velikost (delší strana)",
};

export const messages: Record<Lang, Record<MessageKey, string>> = { en, cs };

export type Params = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: Params) => string;

export function translate(lang: Lang, key: MessageKey, params?: Params): string {
  const text = messages[lang]?.[key] ?? en[key] ?? key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export const translator =
  (lang: Lang): Translate =>
  (key, params) =>
    translate(lang, key, params);

/** Translates a file/job status from the database; unknown statuses are shown as they are. */
export function translateStatus(lang: Lang, status: string): string {
  const key = `status.${status}`;
  return key in en ? translate(lang, key as MessageKey) : status;
}

/** Visual tone of a status, used for badge colours. */
export function statusTone(status: string): "success" | "pending" | "error" | "neutral" {
  if (status === "Done" || status === "completed") return "success";
  if (status === "pending" || status === "not started") return "pending";
  if (status === "Failed, check logs" || status === "File type not supported") return "error";
  return "neutral";
}
