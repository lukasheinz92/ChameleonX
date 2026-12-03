import { describe, expect, test } from "bun:test";

import { request } from "./helpers/app";

async function conversionsFor(fileType: string) {
  return (await request("/conversions", { json: { fileType } })).text();
}

describe("POST /conversions", () => {
  // ChameleonX: one dropdown of formats (grouped by kind), the tools that can do each in data-tools
  test("lists the targets of every converter that accepts the file type", async () => {
    const body = await conversionsFor("vcf");

    expect(body).toContain('<option value="csv" data-category="spreadsheet" data-tools="vcf">');
  });

  test("normalizes the file type", async () => {
    expect(await conversionsFor("VCF")).toBe(await conversionsFor("vcf"));
    expect(await conversionsFor("jpg")).toBe(await conversionsFor("jpeg"));
  });

  test("resolves compound extensions from the file name", async () => {
    // the client only knows the last segment ("gz"), the file name carries "nii.gz"
    const response = await request("/conversions", {
      json: { fileType: "gz", fileName: "scan.nii.gz" },
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(await conversionsFor("nii.gz"));
    expect(await conversionsFor("nii.gz")).toMatch(/data-tools="[^"]*vips/);
  });

  test("advertises the 3cx.wav telephony preset under ffmpeg", async () => {
    const body = await conversionsFor("wav");

    expect(body).toContain('<option value="3cx.wav" data-category="audio" data-tools="ffmpeg">');
  });

  test("falls back to fileType when the file name has no parseable extension", async () => {
    // a name without an extension (or a dotfile) parses to an empty filetype and
    // must not clobber the fileType the client supplied
    for (const fileName of ["noextfile", ".bashrc", "README"]) {
      const response = await request("/conversions", { json: { fileType: "png", fileName } });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe(await conversionsFor("png"));
    }
  });

  test("offers no converters for an unknown file type", async () => {
    const body = await conversionsFor("xyz123");

    expect(body).not.toContain("<optgroup");
    // the placeholder of the select is still rendered
    expect(body).toMatch(/<option value="" selected disabled>/);
  });

  test("returns a fragment, not a full page", async () => {
    const body = await conversionsFor("vcf");

    expect(body).toStartWith('<div class="cx-picker');
    expect(body).not.toContain("<html");
  });

  test("works without a session, as it only exposes the converter list", async () => {
    const response = await request("/conversions", { json: { fileType: "vcf" } });

    expect(response.status).toBe(200);
  });

  test("rejects a request without a file type", async () => {
    const response = await request("/conversions", { json: {} });

    expect(response.status).toBe(422);
  });
});
