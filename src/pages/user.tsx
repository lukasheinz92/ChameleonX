import { Elysia, t } from "elysia";

import { BaseHtml } from "../components/base";
import { Header } from "../components/header";
import { Logo } from "../components/logo";
import db from "../db/db";
import { User } from "../db/types";
import {
  ACCOUNT_REGISTRATION,
  ALLOW_UNAUTHENTICATED,
  BRANDING,
  HIDE_HISTORY,
  HTTP_ALLOWED,
  WEBROOT,
} from "../helpers/env";
import { type Lang, translate, translator } from "../i18n/messages";
import { i18n } from "../i18n/server";
import { userService } from "../services/user";

export { userService } from "../services/user";

export let FIRST_RUN = db.query("SELECT * FROM users").get() === null || false;

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      class="
        rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700
        dark:text-red-300
      "
      role="alert"
    >
      <p safe>{message}</p>
    </div>
  );
}

/** Centered card used by the login, register, setup and account pages. */
function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: JSX.Element;
}) {
  return (
    <article class="article max-w-md">
      <div class="mb-6 flex flex-col items-center gap-3 text-center">
        <Logo class="size-12" />
        <h1 class="text-2xl font-bold tracking-tight text-neutral-100" safe>
          {title}
        </h1>
        <p class="text-sm text-neutral-500" safe>
          {subtitle}
        </p>
      </div>
      {children}
    </article>
  );
}

function Field({ label, children }: { label: string; children: JSX.Element }) {
  return (
    <label class="flex flex-col gap-1.5 text-sm font-medium text-neutral-300">
      <span safe>{label}</span>
      {children}
    </label>
  );
}

const pageMain = `
  flex w-full flex-1 flex-col justify-center px-3 py-8
  sm:px-4
`;

function LoginPage({ error, email = "", lang }: { error?: string; email?: string; lang: Lang }) {
  const tx = translator(lang);
  return (
    <BaseHtml webroot={WEBROOT} lang={lang} title={`${BRANDING} | ${tx("title.login")}`}>
      <>
        <Header
          webroot={WEBROOT}
          branding={BRANDING}
          accountRegistration={ACCOUNT_REGISTRATION}
          allowUnauthenticated={ALLOW_UNAUTHENTICATED}
          hideHistory={HIDE_HISTORY}
          lang={lang}
        />
        <main class={pageMain}>
          <AuthCard title={tx("login.title")} subtitle={tx("login.subtitle")}>
            <form method="post" class="flex flex-col gap-4">
              {error ? <ErrorBanner message={error} /> : null}
              <fieldset class="flex flex-col gap-4">
                <Field label={tx("auth.email")}>
                  <input
                    type="email"
                    name="email"
                    class="input"
                    placeholder={tx("auth.email")}
                    autocomplete="email"
                    value={email}
                    autofocus
                    required
                  />
                </Field>
                <Field label={tx("auth.password")}>
                  <input
                    type="password"
                    name="password"
                    class="input"
                    placeholder={tx("auth.password")}
                    autocomplete="current-password"
                    required
                  />
                </Field>
              </fieldset>
              <div
                class="
                  mt-2 flex flex-col-reverse gap-3
                  sm:flex-row
                "
              >
                {ACCOUNT_REGISTRATION ? (
                  <a
                    href={`${WEBROOT}/register`}
                    role="button"
                    class="btn-secondary w-full text-center"
                    safe
                  >
                    {tx("nav.register")}
                  </a>
                ) : null}
                <input type="submit" value={tx("login.submit")} class="btn-primary w-full" />
              </div>
            </form>
          </AuthCard>
        </main>
      </>
    </BaseHtml>
  );
}

function AccountPage({ email, error, lang }: { email: string; error?: string; lang: Lang }) {
  const tx = translator(lang);
  return (
    <BaseHtml webroot={WEBROOT} lang={lang} title={`${BRANDING} | ${tx("title.account")}`}>
      <>
        <Header
          webroot={WEBROOT}
          branding={BRANDING}
          accountRegistration={ACCOUNT_REGISTRATION}
          allowUnauthenticated={ALLOW_UNAUTHENTICATED}
          hideHistory={HIDE_HISTORY}
          lang={lang}
          active="account"
          loggedIn
        />
        <main class={pageMain}>
          <AuthCard title={tx("account.title")} subtitle={tx("account.subtitle")}>
            <form method="post" class="flex flex-col gap-4">
              {error ? <ErrorBanner message={error} /> : null}
              <fieldset class="flex flex-col gap-4">
                <Field label={tx("auth.email")}>
                  <input
                    type="email"
                    name="email"
                    class="input"
                    placeholder={tx("auth.email")}
                    autocomplete="email"
                    value={email}
                    required
                  />
                </Field>
                <Field label={tx("account.newPassword")}>
                  <input
                    type="password"
                    name="newPassword"
                    class="input"
                    placeholder={tx("auth.password")}
                    autocomplete="new-password"
                  />
                </Field>
                <Field label={tx("account.currentPassword")}>
                  <input
                    type="password"
                    name="password"
                    class="input"
                    placeholder={tx("auth.password")}
                    autocomplete="current-password"
                    required
                  />
                </Field>
              </fieldset>
              <div role="group" class="mt-2">
                <input type="submit" value={tx("account.submit")} class="btn-primary w-full" />
              </div>
            </form>
          </AuthCard>
        </main>
      </>
    </BaseHtml>
  );
}

export const user = new Elysia()
  .use(userService)
  .use(i18n)
  .get("/setup", ({ redirect, lang }) => {
    if (!FIRST_RUN) {
      return redirect(`${WEBROOT}/login`, 302);
    }

    const tx = translator(lang);
    return (
      <BaseHtml title={`${BRANDING} | ${tx("title.setup")}`} webroot={WEBROOT} lang={lang}>
        <main class={pageMain}>
          <AuthCard
            title={tx("setup.welcome", { brand: BRANDING })}
            subtitle={tx("setup.subtitle")}
          >
            <>
              <h2 class="mb-4 text-base font-semibold text-neutral-200" safe>
                {tx("setup.create")}
              </h2>
              <form method="post" action={`${WEBROOT}/register`} class="flex flex-col gap-4">
                <fieldset class="flex flex-col gap-4">
                  <Field label={tx("auth.email")}>
                    <input
                      type="email"
                      name="email"
                      class="input"
                      placeholder={tx("auth.email")}
                      autocomplete="email"
                      required
                    />
                  </Field>
                  <Field label={tx("auth.password")}>
                    <input
                      type="password"
                      name="password"
                      class="input"
                      placeholder={tx("auth.password")}
                      autocomplete="new-password"
                      required
                    />
                  </Field>
                </fieldset>
                <input type="submit" value={tx("setup.submit")} class="mt-2 btn-primary w-full" />
              </form>
              <p class="mt-6 text-center text-sm text-neutral-500">
                <span safe>{tx("setup.issues")}</span>{" "}
                <a
                  class={`
                    text-accent-600 underline
                    hover:text-accent-500
                  `}
                  href="https://github.com/C4illin/ConvertX"
                >
                  GitHub
                </a>
                .
              </p>
            </>
          </AuthCard>
        </main>
      </BaseHtml>
    );
  })
  .get("/register", ({ redirect, lang }) => {
    if (!ACCOUNT_REGISTRATION) {
      return redirect(`${WEBROOT}/login`, 302);
    }

    const tx = translator(lang);
    return (
      <BaseHtml webroot={WEBROOT} lang={lang} title={`${BRANDING} | ${tx("title.register")}`}>
        <>
          <Header
            webroot={WEBROOT}
            branding={BRANDING}
            accountRegistration={ACCOUNT_REGISTRATION}
            allowUnauthenticated={ALLOW_UNAUTHENTICATED}
            hideHistory={HIDE_HISTORY}
            lang={lang}
          />
          <main class={pageMain}>
            <AuthCard title={tx("register.title")} subtitle={tx("register.subtitle")}>
              <form method="post" class="flex flex-col gap-4">
                <fieldset class="flex flex-col gap-4">
                  <Field label={tx("auth.email")}>
                    <input
                      type="email"
                      name="email"
                      class="input"
                      placeholder={tx("auth.email")}
                      autocomplete="email"
                      required
                    />
                  </Field>
                  <Field label={tx("auth.password")}>
                    <input
                      type="password"
                      name="password"
                      class="input"
                      placeholder={tx("auth.password")}
                      autocomplete="new-password"
                      required
                    />
                  </Field>
                </fieldset>
                <input
                  type="submit"
                  value={tx("register.submit")}
                  class="mt-2 btn-primary w-full"
                />
              </form>
            </AuthCard>
          </main>
        </>
      </BaseHtml>
    );
  })
  .post(
    "/register",
    async ({ body: { email, password }, set, redirect, jwt, cookie: { auth } }) => {
      if (!ACCOUNT_REGISTRATION && !FIRST_RUN) {
        return redirect(`${WEBROOT}/login`, 302);
      }

      if (FIRST_RUN) {
        FIRST_RUN = false;
      }

      const existingUser = await db.query("SELECT * FROM users WHERE email = ?").get(email);
      if (existingUser) {
        set.status = 400;
        return {
          message: "Email already in use.",
        };
      }
      const savedPassword = await Bun.password.hash(password);

      db.query("INSERT INTO users (email, password) VALUES (?, ?)").run(email, savedPassword);

      const user = db.query("SELECT * FROM users WHERE email = ?").as(User).get(email);

      if (!user) {
        set.status = 500;
        return {
          message: "Failed to create user.",
        };
      }

      const accessToken = await jwt.sign({
        id: String(user.id),
      });

      if (!auth) {
        set.status = 500;
        return {
          message: "No auth cookie, perhaps your browser is blocking cookies.",
        };
      }

      // set cookie
      auth.set({
        value: accessToken,
        httpOnly: true,
        secure: !HTTP_ALLOWED,
        maxAge: 60 * 60 * 24 * 7,
        sameSite: "strict",
      });

      return redirect(`${WEBROOT}/`, 302);
    },
    { body: "signIn" },
  )
  .get(
    "/login",
    async ({ jwt, redirect, lang, cookie: { auth } }) => {
      if (FIRST_RUN) {
        return redirect(`${WEBROOT}/setup`, 302);
      }

      // if already logged in, redirect to home
      if (auth?.value) {
        const user = await jwt.verify(auth.value);

        if (user) {
          return redirect(`${WEBROOT}/`, 302);
        }

        auth.remove();
      }

      return <LoginPage lang={lang} />;
    },
    { body: "signIn", cookie: "optionalSession" },
  )
  .post(
    "/login",
    async function handler({ body, set, redirect, jwt, lang, cookie: { auth } }) {
      const existingUser = db.query("SELECT * FROM users WHERE email = ?").as(User).get(body.email);

      if (!existingUser) {
        set.status = 403;
        return (
          <LoginPage
            lang={lang}
            error={translate(lang, "error.invalidCredentials")}
            email={body.email}
          />
        );
      }

      const validPassword = await Bun.password.verify(body.password, existingUser.password);

      if (!validPassword) {
        set.status = 403;
        return (
          <LoginPage
            lang={lang}
            error={translate(lang, "error.invalidCredentials")}
            email={body.email}
          />
        );
      }

      const accessToken = await jwt.sign({
        id: String(existingUser.id),
      });

      if (!auth) {
        set.status = 500;
        return {
          message: "No auth cookie, perhaps your browser is blocking cookies.",
        };
      }

      // set cookie
      auth.set({
        value: accessToken,
        httpOnly: true,
        secure: !HTTP_ALLOWED,
        maxAge: 60 * 60 * 24 * 7,
        sameSite: "strict",
      });

      return redirect(`${WEBROOT}/`, 302);
    },
    { body: "signIn" },
  )
  .get("/logoff", ({ redirect, cookie: { auth } }) => {
    if (auth?.value) {
      auth.remove();
    }

    return redirect(`${WEBROOT}/login`, 302);
  })
  .post("/logoff", ({ redirect, cookie: { auth } }) => {
    if (auth?.value) {
      auth.remove();
    }

    return redirect(`${WEBROOT}/login`, 302);
  })
  .get(
    "/account",
    async ({ user, redirect, lang }) => {
      if (!user) {
        return redirect(`${WEBROOT}/`, 302);
      }

      const userData = db.query("SELECT * FROM users WHERE id = ?").as(User).get(user.id);

      if (!userData) {
        return redirect(`${WEBROOT}/`, 302);
      }

      return <AccountPage email={userData.email} lang={lang} />;
    },
    {
      auth: true,
    },
  )
  .post(
    "/account",
    async function handler({ body, set, redirect, jwt, lang, cookie: { auth } }) {
      if (!auth?.value) {
        return redirect(`${WEBROOT}/login`, 302);
      }

      const user = await jwt.verify(auth.value);
      if (!user) {
        return redirect(`${WEBROOT}/login`, 302);
      }
      const existingUser = db.query("SELECT * FROM users WHERE id = ?").as(User).get(user.id);

      if (!existingUser) {
        if (auth?.value) {
          auth.remove();
        }
        return redirect(`${WEBROOT}/login`, 302);
      }

      const validPassword = await Bun.password.verify(body.password, existingUser.password);
      const emailValue = body.email || existingUser.email;

      if (!validPassword) {
        set.status = 403;
        return (
          <AccountPage
            email={emailValue}
            lang={lang}
            error={translate(lang, "error.invalidCredentials")}
          />
        );
      }

      const fields = [];
      const values = [];

      if (body.email) {
        const existingEmailUser = await db
          .query("SELECT id FROM users WHERE email = ?")
          .as(User)
          .get(body.email);
        if (existingEmailUser && existingEmailUser.id.toString() !== user.id) {
          set.status = 409;
          return (
            <AccountPage
              email={emailValue}
              lang={lang}
              error={translate(lang, "error.emailInUse")}
            />
          );
        }
        fields.push("email");
        values.push(body.email);
      }
      if (body.newPassword) {
        fields.push("password");
        values.push(await Bun.password.hash(body.newPassword));
      }

      if (fields.length > 0) {
        db.query(
          `UPDATE users SET ${fields.map((field) => `${field}=?`).join(", ")} WHERE id=?`,
        ).run(...values, user.id);
      }

      return redirect(`${WEBROOT}/`, 302);
    },
    {
      body: t.Object({
        email: t.MaybeEmpty(t.String()),
        newPassword: t.MaybeEmpty(t.String()),
        password: t.String(),
      }),
      cookie: "session",
    },
  );
