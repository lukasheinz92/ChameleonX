import { randomInt } from "node:crypto";

import { JWTPayloadSpec } from "@elysiajs/jwt";
import { Elysia, t } from "elysia";

import { converterChoice } from "../chameleonx/settings";
import { BaseHtml } from "../components/base";
import { ConversionOptionsPanel } from "../components/conversionOptions";
import { Header } from "../components/header";
import { EmptyTargetPicker, TargetPicker } from "../components/targetPicker";
import { getAllTargets } from "../converters/main";
import db from "../db/db";
import { User } from "../db/types";
import {
  ACCOUNT_REGISTRATION,
  ALLOW_UNAUTHENTICATED,
  BRANDING,
  HIDE_HISTORY,
  HTTP_ALLOWED,
  UNAUTHENTICATED_USER_SHARING,
  WEBROOT,
} from "../helpers/env";
import { translator } from "../i18n/messages";
import { i18n } from "../i18n/server";
import { FIRST_RUN, userService } from "./user";

export const root = new Elysia()
  .use(userService)
  .use(i18n)
  .get(
    "/",
    async ({ jwt, redirect, lang, cookie: { auth, jobId } }) => {
      if (!ALLOW_UNAUTHENTICATED) {
        if (FIRST_RUN) {
          return redirect(`${WEBROOT}/setup`, 302);
        }

        if (!auth?.value) {
          return redirect(`${WEBROOT}/login`, 302);
        }
      }

      // validate jwt
      let user: ({ id: string } & JWTPayloadSpec) | false = false;
      if (ALLOW_UNAUTHENTICATED) {
        // Check if the current cookie is already a valid session
        if (auth?.value) {
          try {
            const verifiedUser = await jwt.verify(auth.value);
            if (verifiedUser && verifiedUser.id) {
              const numericId = Number.parseInt(verifiedUser.id);
              // IDs below the anonymous range (excluding shared 0) are registered users
              const isRegistered = numericId > 0 && numericId < 2 ** 24;
              if (
                !isRegistered ||
                db.query("SELECT * FROM users WHERE id = ?").as(User).get(verifiedUser.id)
              ) {
                user = verifiedUser;
              }
            }
          } catch {
            // Invalid cookie, fall through to anonymous creation
          }
        }

        // If no valid session found, create an anonymous user
        if (!user) {
          const newUserId = String(
            UNAUTHENTICATED_USER_SHARING
              ? 0
              : randomInt(2 ** 24, Math.min(2 ** 48 + 2 ** 24 - 1, Number.MAX_SAFE_INTEGER)),
          );
          const accessToken = await jwt.sign({
            id: newUserId,
          });

          user = { id: newUserId };

          // Use existing cookie if it exists, otherwise set a new one
          if (auth) {
            auth.set({
              value: accessToken,
              httpOnly: true,
              secure: !HTTP_ALLOWED,
              maxAge: 24 * 60 * 60,
              sameSite: "strict",
            });
          } else {
            return {
              message: "No auth cookie, perhaps your browser is blocking cookies.",
            };
          }
        }
      } else if (auth?.value) {
        user = await jwt.verify(auth.value);

        if (
          user !== false &&
          user.id &&
          (Number.parseInt(user.id) < 2 ** 24 || !ALLOW_UNAUTHENTICATED)
        ) {
          // Make sure user exists in db
          const existingUser = db.query("SELECT * FROM users WHERE id = ?").as(User).get(user.id);

          if (!existingUser) {
            if (auth?.value) {
              auth.remove();
            }
            return redirect(`${WEBROOT}/login`, 302);
          }
        }
      }

      if (!user) {
        return redirect(`${WEBROOT}/login`, 302);
      }

      // create a new job
      db.query("INSERT INTO jobs (user_id, date_created) VALUES (?, ?)").run(
        user.id,
        new Date().toISOString(),
      );

      const { id } = db
        .query("SELECT id FROM jobs WHERE user_id = ? ORDER BY id DESC")
        .get(user.id) as { id: number };

      if (!jobId) {
        return { message: "Cookies should be enabled to use this app." };
      }

      jobId.set({
        value: id,
        httpOnly: true,
        secure: !HTTP_ALLOWED,
        maxAge: 24 * 60 * 60,
        sameSite: "strict",
      });

      console.log("jobId set to:", id);

      const tx = translator(lang);

      return (
        <BaseHtml webroot={WEBROOT} lang={lang} title={`${BRANDING} | ${tx("title.convert")}`}>
          <>
            <Header
              webroot={WEBROOT}
              branding={BRANDING}
              accountRegistration={ACCOUNT_REGISTRATION}
              allowUnauthenticated={ALLOW_UNAUTHENTICATED}
              hideHistory={HIDE_HISTORY}
              lang={lang}
              active="convert"
              loggedIn
            />
            <main
              class={`
                w-full flex-1 px-3
                sm:px-4
              `}
            >
              <section
                class="
                  mx-auto max-w-5xl px-1 pt-8 pb-6
                  sm:pt-12 sm:pb-8
                "
              >
                <h1
                  class={`
                    w-fit bg-linear-to-r from-accent-600 to-accent-alt bg-clip-text text-3xl
                    font-extrabold tracking-tight text-transparent
                    sm:text-4xl
                  `}
                  safe
                >
                  {tx("convert.title")}
                </h1>
                <p class="mt-2 max-w-2xl text-neutral-400" safe>
                  {tx("convert.subtitle")}
                </p>
              </section>
              <article class="article">
                <div class="mb-4 flex items-center gap-3">
                  <span class="step">1</span>
                  <div>
                    <h2 class="text-lg font-semibold text-neutral-100" safe>
                      {tx("convert.step.files")}
                    </h2>
                    <p class="text-sm text-neutral-500" safe>
                      {tx("convert.step.files.hint")}
                    </p>
                  </div>
                </div>
                <div class="mb-4 scrollbar-thin max-h-[40vh] overflow-y-auto">
                  <table id="file-list" class="w-full table-auto text-sm" />
                </div>
                <div
                  id="dropzone"
                  class={`
                    group relative flex min-h-48 w-full flex-col items-center justify-center gap-3
                    rounded-2xl border-2 border-dashed border-neutral-700 bg-neutral-900/50 p-6
                    text-center transition-all
                    hover:border-accent-500 hover:bg-accent-500/5
                  `}
                >
                  <span
                    class={`
                      flex size-14 items-center justify-center rounded-2xl bg-accent-500/15
                      text-accent-600 transition-transform
                      group-hover:-translate-y-0.5
                    `}
                    aria-hidden="true"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke-width="1.7"
                      stroke="currentColor"
                      class="size-7"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
                      />
                    </svg>
                  </span>
                  <span class="text-neutral-300">
                    <b class="text-accent-600" safe>
                      {tx("convert.drop.choose")}
                    </b>{" "}
                    <span safe>{tx("convert.drop.or")}</span>
                  </span>
                  <input
                    type="file"
                    name="file"
                    multiple
                    aria-label={tx("convert.drop.choose")}
                    class="absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                </div>
              </article>
              <form
                method="post"
                action={`${WEBROOT}/convert`}
                class="relative mx-auto mb-[35vh] w-full max-w-5xl"
              >
                <input type="hidden" name="file_names" id="file_names" />
                <input type="hidden" name="options" id="cx-options-field" />
                <article class="article w-full">
                  <div class="mb-4 flex items-center gap-3">
                    <span class="step">2</span>
                    <div>
                      <h2 class="text-lg font-semibold text-neutral-100" safe>
                        {tx("convert.step.format")}
                      </h2>
                      <p class="text-sm text-neutral-500" safe>
                        {tx("convert.step.format.hint")}
                      </p>
                    </div>
                  </div>
                  <div class="relative">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke-width="2"
                      stroke="currentColor"
                      aria-hidden="true"
                      class="
                        pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2
                        text-neutral-500
                      "
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                      />
                    </svg>
                    <input
                      type="search"
                      name="convert_to_search"
                      placeholder={tx("convert.search")}
                      aria-label={tx("convert.search")}
                      autocomplete="off"
                      class="input pl-12"
                    />
                  </div>
                  <div class="select_container relative">
                    {converterChoice() ? (
                      <TargetPicker targets={getAllTargets()} lang={lang} />
                    ) : (
                      <EmptyTargetPicker lang={lang} />
                    )}
                  </div>
                  <ConversionOptionsPanel lang={lang} />
                </article>
                <input
                  class={`
                    btn-primary w-full py-4 text-lg opacity-100
                    disabled:cursor-not-allowed disabled:opacity-40
                    disabled:hover:brightness-100
                  `}
                  type="submit"
                  value={tx("convert.button")}
                  disabled
                />
              </form>
            </main>
            <script src="script.js" defer />
          </>
        </BaseHtml>
      );
    },
    {
      cookie: t.Cookie({
        auth: t.Optional(t.String()),
        jobId: t.Optional(t.String()),
      }),
    },
  );
