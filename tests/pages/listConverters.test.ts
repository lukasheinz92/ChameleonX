import { describe, expect, test } from "bun:test";

import { getAllInputs, getAllTargets } from "../../src/converters/main";
import { createUser, request } from "./helpers/app";

describe("GET /converters", () => {
  test("redirects to the login page without a session", async () => {
    const response = await request("/converters", { headers: { accept: "text/html" } });

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/login");
  });

  test("lists every converter with the number of inputs and targets", async () => {
    const user = await createUser();

    const body = await (await request("/converters", { cookies: { auth: user.token } })).text();

    for (const [converter, targets] of Object.entries(getAllTargets())) {
      // ChameleonX: one collapsible <details> per converter, "inputs → targets" in the summary
      expect(body).toContain(`>${converter}</span>`);
      expect(body).toContain(`${getAllInputs(converter).length} → ${targets.length}`);
    }
  });

  test("lists the inputs and targets of a converter", async () => {
    const user = await createUser();

    const body = await (await request("/converters", { cookies: { auth: user.token } })).text();

    const vcf = body.slice(body.indexOf(">vcf</span>"));
    const section = vcf.slice(0, vcf.indexOf("</details>"));
    expect(section).toContain("<span>Count: 1</span>");
    expect(section).toMatch(/<li[^>]*>vcf<\/li><\/ul>/);
    expect(section).toMatch(/<li[^>]*>csv<\/li><\/ul>/);
  });
});
