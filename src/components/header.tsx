import { type Lang, LANG_LABELS, LANGS, type MessageKey, translate } from "../i18n/messages";
import { Logo } from "./logo";

type NavKey = "convert" | "history" | "converters" | "account";

const icons: Record<NavKey | "logout" | "login" | "register", string> = {
  convert: "M16.5 12 21 7.5m0 0L16.5 3M21 7.5H7.5m0 13.5L3 16.5m0 0L7.5 12M3 16.5h13.5",
  history: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  converters:
    "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
  account:
    "M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  logout:
    "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9",
  login:
    "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75",
  register:
    "M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z",
};

const NavIcon = ({ path }: { path: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    stroke-width="1.7"
    stroke="currentColor"
    class="size-5 shrink-0"
    aria-hidden="true"
  >
    <path stroke-linecap="round" stroke-linejoin="round" d={path} />
  </svg>
);

const NavLink = ({
  href,
  icon,
  label,
  active = false,
}: {
  href: string;
  icon: string;
  label: string;
  active?: boolean;
}) => (
  <li>
    <a
      href={href}
      title={label}
      aria-current={active ? "page" : undefined}
      class={`
        flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors
        ${
          active
            ? "bg-accent-500/15 text-accent-600"
            : `
              text-neutral-400
              hover:bg-neutral-800 hover:text-neutral-100
            `
        }
      `}
    >
      <NavIcon path={icon} />
      <span class="max-md:sr-only" safe>
        {label}
      </span>
    </a>
  </li>
);

export const LanguageSwitch = ({ lang, webroot }: { lang: Lang; webroot: string }) => (
  <div
    role="group"
    aria-label={translate(lang, "nav.language")}
    class="flex rounded-lg border border-neutral-700 bg-neutral-900/60 p-0.5 text-xs font-semibold"
  >
    {LANGS.map((code) => (
      <a
        href={`${webroot}/lang/${code}`}
        hreflang={code}
        lang={code}
        aria-current={code === lang ? "true" : undefined}
        class={`
          rounded-md px-2 py-1 transition-colors
          ${
            code === lang
              ? "bg-linear-to-r from-accent-500 to-accent-alt text-contrast"
              : `
                text-neutral-400
                hover:text-neutral-100
              `
          }
        `}
      >
        {LANG_LABELS[code]}
      </a>
    ))}
  </div>
);

export const Header = ({
  loggedIn,
  accountRegistration,
  allowUnauthenticated,
  hideHistory,
  webroot = "",
  branding = "ConvertX",
  lang = "en",
  active,
}: {
  loggedIn?: boolean;
  accountRegistration?: boolean;
  allowUnauthenticated?: boolean;
  hideHistory?: boolean;
  webroot?: string;
  branding?: string;
  lang?: Lang;
  active?: NavKey;
}) => {
  const t = (key: MessageKey) => translate(lang, key);

  const links: JSX.Element[] = [];
  if (loggedIn) {
    links.push(
      <NavLink
        href={`${webroot}/`}
        icon={icons.convert}
        label={t("nav.convert")}
        active={active === "convert"}
      />,
    );
    if (!hideHistory) {
      links.push(
        <NavLink
          href={`${webroot}/history`}
          icon={icons.history}
          label={t("nav.history")}
          active={active === "history"}
        />,
      );
    }
    links.push(
      <NavLink
        href={`${webroot}/converters`}
        icon={icons.converters}
        label={t("nav.converters")}
        active={active === "converters"}
      />,
    );
    if (!allowUnauthenticated) {
      links.push(
        <NavLink
          href={`${webroot}/account`}
          icon={icons.account}
          label={t("nav.account")}
          active={active === "account"}
        />,
        <NavLink href={`${webroot}/logoff`} icon={icons.logout} label={t("nav.logout")} />,
      );
    }
  } else {
    links.push(<NavLink href={`${webroot}/login`} icon={icons.login} label={t("nav.login")} />);
    if (accountRegistration) {
      links.push(
        <NavLink href={`${webroot}/register`} icon={icons.register} label={t("nav.register")} />,
      );
    }
  }

  return (
    <header
      class="
        sticky top-0 z-20 w-full px-3 pt-3
        sm:px-4 sm:pt-4
      "
    >
      <nav
        class="
          mx-auto flex max-w-5xl items-center justify-between gap-2 rounded-2xl border
          border-neutral-700/70 bg-neutral-950/75 px-3 py-2 shadow-sm backdrop-blur-md
        "
      >
        <a href={`${webroot}/`} class="flex min-w-0 items-center gap-2.5">
          <Logo class="size-8 shrink-0" />
          <strong
            class="
              truncate text-lg font-bold tracking-tight text-neutral-100
              max-sm:hidden
            "
            safe
          >
            {branding.length < 26 ? branding : branding.slice(0, 26)}
          </strong>
        </a>
        <div
          class="
            flex items-center gap-1
            sm:gap-2
          "
        >
          <ul
            class="
              flex items-center gap-0.5
              sm:gap-1
            "
          >
            {links}
          </ul>
          <LanguageSwitch lang={lang} webroot={webroot} />
        </div>
      </nav>
    </header>
  );
};
