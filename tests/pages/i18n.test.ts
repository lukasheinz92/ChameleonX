// ChameleonX: UI language (CZ / EN) selection and rendering.
import { afterEach, describe, expect, test } from "bun:test";

import { messages, translate, translateStatus } from "../../src/i18n/messages";
import { backPath, fromAcceptLanguage, resolveLang } from "../../src/i18n/server";
import { createJob, createUser, request, setCookie } from "./helpers/app";

afterEach(() => {
  delete process.env.UI_LANGUAGE;
});

describe("messages", () => {
  test("Czech and English have the same keys", () => {
    expect(Object.keys(messages.cs).sort()).toEqual(Object.keys(messages.en).sort());
  });

  test("fills in parameters and keeps unknown ones", () => {
    expect(translate("en", "results.progress", { done: 1, total: 3 })).toBe(
      "1 of 3 files converted",
    );
    expect(translate("cs", "setup.welcome", {})).toBe("Vítejte v {brand}!");
  });

  test("translates known statuses and leaves unknown ones as they are", () => {
    expect(translateStatus("cs", "Done")).toBe("Hotovo");
    expect(translateStatus("cs", "something new")).toBe("something new");
  });
});

describe("language resolution", () => {
  test("reads the preferred supported language from Accept-Language", () => {
    expect(fromAcceptLanguage("de-DE,cs;q=0.8,en;q=0.9")).toBe("en");
    expect(fromAcceptLanguage("cs-CZ,cs;q=0.9,en;q=0.8")).toBe("cs");
    expect(fromAcceptLanguage("sk")).toBe("cs");
    expect(fromAcceptLanguage("de")).toBeUndefined();
    expect(fromAcceptLanguage(null)).toBeUndefined();
  });

  test("cookie beats UI_LANGUAGE, which beats the browser", () => {
    process.env.UI_LANGUAGE = "cs";
    expect(resolveLang("en", "cs")).toBe("en");
    expect(resolveLang(undefined, "en-US")).toBe("cs");
    delete process.env.UI_LANGUAGE;
    expect(resolveLang(undefined, "cs-CZ")).toBe("cs");
    expect(resolveLang("xx", null)).toBe("en");
  });

  test("only returns to same-origin paths", () => {
    expect(backPath("http://localhost/history?x=1", "localhost")).toBe("/history?x=1");
    expect(backPath("https://evil.example/history", "localhost")).toBe("/");
    expect(backPath("http://localhost/lang/cs", "localhost")).toBe("/");
    expect(backPath("not a url", "localhost")).toBe("/");
    expect(backPath(undefined, "localhost")).toBe("/");
  });
});

describe("GET /lang/:code", () => {
  test("stores the language in a cookie and goes back", async () => {
    const response = await request("/lang/cs", {
      headers: { referer: "http://localhost/history", host: "localhost" },
    });

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/history");
    expect(setCookie(response, "lang")).toStartWith("lang=cs;");
  });

  test("ignores unsupported languages", async () => {
    const response = await request("/lang/de");

    expect(response.status).toBe(302);
    expect(setCookie(response, "lang")).toBeUndefined();
  });
});

describe("rendering", () => {
  test("renders pages in Czech when the cookie says so", async () => {
    const user = await createUser();
    createJob(user.id, {
      numFiles: 1,
      files: [{ file_name: "a.vcf", output_file_name: "a.csv", status: "Done" }],
    });

    const body = await (
      await request("/history", { cookies: { auth: user.token, lang: "cs" } })
    ).text();

    expect(body).toContain('<html lang="cs">');
    expect(body).toContain("Historie");
    expect(body).toContain('aria-current="true"');
  });

  test("follows the browser language without a cookie", async () => {
    const body = await (
      await request("/login", { headers: { "accept-language": "cs-CZ,cs;q=0.9" } })
    ).text();

    expect(body).toContain('<html lang="cs">');
    expect(body).toContain("Přihlásit se");
  });

  test("defaults to English", async () => {
    const body = await (await request("/login")).text();

    expect(body).toContain('<html lang="en">');
    expect(body).toContain('value="Login"');
  });
});
