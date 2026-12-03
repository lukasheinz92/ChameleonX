import Elysia from "elysia";

import { BaseHtml } from "../components/base";
import { Header } from "../components/header";
import { getAllInputs, getAllTargets } from "../converters/main";
import { ALLOW_UNAUTHENTICATED, BRANDING, HIDE_HISTORY, WEBROOT } from "../helpers/env";
import { translator } from "../i18n/messages";
import { i18n } from "../i18n/server";
import { userService } from "./user";

const FormatList = ({ formats }: { formats: string[] }) => (
  <ul class="flex flex-wrap gap-1">
    {formats.map((format) => (
      <li
        class="rounded-md border border-neutral-700 bg-neutral-900 px-1.5 py-0.5 font-mono text-xs"
        safe
      >
        {format}
      </li>
    ))}
  </ul>
);

export const listConverters = new Elysia()
  .use(userService)
  .use(i18n)
  .get(
    "/converters",
    async ({ lang }) => {
      const tx = translator(lang);
      const converters = Object.entries(getAllTargets());
      return (
        <BaseHtml webroot={WEBROOT} lang={lang} title={`${BRANDING} | ${tx("title.converters")}`}>
          <>
            <Header
              webroot={WEBROOT}
              allowUnauthenticated={ALLOW_UNAUTHENTICATED}
              hideHistory={HIDE_HISTORY}
              branding={BRANDING}
              lang={lang}
              active="converters"
              loggedIn
            />
            <main
              class={`
                w-full flex-1 px-3 pt-6
                sm:px-4 sm:pt-10
              `}
            >
              <article class="article">
                <div class="mb-5">
                  <h1 class="text-2xl font-bold tracking-tight text-neutral-100" safe>
                    {tx("converters.title")}
                  </h1>
                  <p class="text-sm text-neutral-500" safe>
                    {tx("converters.subtitle", { count: converters.length })}
                  </p>
                </div>
                <div class="flex flex-col gap-2">
                  {converters.map(([converter, targets]) => {
                    const inputs = getAllInputs(converter);
                    return (
                      <details
                        class="
                          group rounded-xl border border-neutral-700/70 bg-neutral-900/40
                          open:bg-neutral-900/70
                        "
                      >
                        <summary
                          class="
                            flex cursor-pointer list-none items-center justify-between gap-4 px-4
                            py-3
                            [&::-webkit-details-marker]:hidden
                          "
                        >
                          <span class="font-semibold text-neutral-100" safe>
                            {converter}
                          </span>
                          <span class="flex items-center gap-2 text-xs text-neutral-500">
                            <span class="badge bg-neutral-700/60 text-neutral-300">
                              {inputs.length} → {targets.length}
                            </span>
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke-width="2"
                              stroke="currentColor"
                              class="
                                size-4 transition-transform
                                group-open:rotate-180
                              "
                              aria-hidden="true"
                            >
                              <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                d="m19.5 8.25-7.5 7.5-7.5-7.5"
                              />
                            </svg>
                          </span>
                        </summary>
                        <div
                          class="
                            grid gap-4 border-t border-neutral-700/70 p-4
                            sm:grid-cols-2
                          "
                        >
                          <section>
                            <h2
                              class="
                                mb-2 text-xs font-semibold tracking-wide text-neutral-500 uppercase
                              "
                            >
                              <span safe>{tx("converters.col.from")}</span> ·{" "}
                              <span safe>{tx("converters.count", { count: inputs.length })}</span>
                            </h2>
                            <FormatList formats={inputs} />
                          </section>
                          <section>
                            <h2
                              class="
                                mb-2 text-xs font-semibold tracking-wide text-neutral-500 uppercase
                              "
                            >
                              <span safe>{tx("converters.col.to")}</span> ·{" "}
                              <span safe>{tx("converters.count", { count: targets.length })}</span>
                            </h2>
                            <FormatList formats={targets} />
                          </section>
                        </div>
                      </details>
                    );
                  })}
                </div>
              </article>
            </main>
          </>
        </BaseHtml>
      );
    },
    {
      auth: true,
    },
  );
