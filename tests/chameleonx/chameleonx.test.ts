// ChameleonX features: settings, compatible formats, automatic converter, conversion options.
import { afterEach, describe, expect, test } from "bun:test";

import {
  categoryOf,
  compatibleTargets,
  isCompatible,
  recommendedConverter,
  simpleTargets,
} from "../../src/chameleonx/formats";
import {
  ffmpegOptionArgs,
  magickOptionArgs,
  parseOptions,
  vipsArgs,
} from "../../src/chameleonx/options";
import { accountRequired, converterChoice } from "../../src/chameleonx/settings";
import { convert as ffmpegConvert } from "../../src/converters/ffmpeg";
import { convert as magickConvert } from "../../src/converters/imagemagick";
import { getPossibleTargets } from "../../src/converters/main";
import { convert as vipsConvert } from "../../src/converters/vips";
import { request } from "../pages/helpers/app";

const targetsOf = (from: string) => simpleTargets(from, getPossibleTargets(from));
const flat = (from: string) => targetsOf(from).flatMap(([, list]) => list.map((t) => t.target));

describe("settings", () => {
  test("ACCOUNT_REQUIRED defaults to false and wins over ALLOW_UNAUTHENTICATED", () => {
    expect(accountRequired({})).toBe(false);
    expect(accountRequired({ ACCOUNT_REQUIRED: "true" })).toBe(true);
    expect(accountRequired({ ACCOUNT_REQUIRED: "FALSE" })).toBe(false);
    expect(accountRequired({ ACCOUNT_REQUIRED: "false", ALLOW_UNAUTHENTICATED: "false" })).toBe(
      false,
    );
    expect(accountRequired({ ALLOW_UNAUTHENTICATED: "false" })).toBe(true);
    expect(accountRequired({ ALLOW_UNAUTHENTICATED: "true" })).toBe(false);
  });

  test("CONVERTER_CHOICE defaults to false", () => {
    expect(converterChoice({})).toBe(false);
    expect(converterChoice({ CONVERTER_CHOICE: "true" })).toBe(true);
  });
});

describe("format categories", () => {
  test("classifies common formats", () => {
    expect(categoryOf("png")).toBe("image");
    expect(categoryOf("jpeg")).toBe("image");
    expect(categoryOf("flac")).toBe("audio");
    expect(categoryOf("mkv")).toBe("video");
    expect(categoryOf("pdf")).toBe("print");
    expect(categoryOf("markdown")).toBe("document");
    expect(categoryOf("xlsx")).toBe("spreadsheet");
    expect(categoryOf("epub")).toBe("ebook");
    expect(categoryOf("stl")).toBe("model");
    expect(categoryOf("srt")).toBe("subtitle");
  });

  test("never offers audio for images or images for audio", () => {
    expect(isCompatible("png", "mp3")).toBe(false);
    expect(isCompatible("flac", "png")).toBe(false);
    expect(isCompatible("flac", "mp4")).toBe(false);
    expect(isCompatible("png", "webp")).toBe(true);
    expect(isCompatible("png", "pdf")).toBe(true);
    expect(isCompatible("mp4", "mp3")).toBe(true);
  });

  test("lets animated images become videos, still images not", () => {
    expect(isCompatible("gif", "mp4")).toBe(true);
    expect(isCompatible("png", "mp4")).toBe(false);
  });

  test("drops ffmpeg devices and protocols", () => {
    expect(flat("wav")).not.toContain("null");
    expect(flat("mp4")).not.toContain("rtp");
  });

  test("keeps upstream's behaviour for unknown inputs", () => {
    expect(isCompatible("xyz123", "png")).toBe(true);
  });
});

describe("simple picker", () => {
  test("groups png targets as images, vector and print, popular first", () => {
    const groups = targetsOf("png");
    expect(groups.map(([category]) => category)).toEqual(["image", "vector", "print"]);
    const images = groups[0]![1].map((t) => t.target);
    expect(images.slice(0, 3)).toEqual(["jpg", "webp", "avif"]);
    expect(images).not.toContain("png");
    expect(images).not.toContain("jpeg"); // alias of jpg
  });

  test("flac only gets audio, all through ffmpeg", () => {
    const groups = targetsOf("flac");
    expect(groups.map(([category]) => category)).toEqual(["audio"]);
    expect(new Set(groups[0]![1].map((t) => t.converter))).toEqual(new Set(["ffmpeg"]));
    expect(groups[0]![1][0]!.target).toBe("mp3");
  });

  test("does not offer the input's own format under another spelling", () => {
    expect(flat("jpeg")).not.toContain("jpg");
    expect(flat("markdown")).not.toContain("md");
  });
});

describe("recommended converter", () => {
  const rec = (from: string, to: string) =>
    recommendedConverter(
      from,
      to,
      Object.entries(getPossibleTargets(from))
        .filter(([, targets]) => targets.includes(to))
        .map(([name]) => name),
    );

  test("picks the specialist for each kind of conversion", () => {
    expect(rec("flac", "mp3")).toBe("ffmpeg");
    expect(rec("png", "webp")).toBe("vips");
    expect(rec("png", "svg")).toBe("vtracer");
    expect(rec("svg", "png")).toBe("inkscape");
    expect(rec("png", "jxl")).toBe("libjxl");
    expect(rec("docx", "pdf")).toBe("libreoffice");
    expect(rec("markdown", "docx")).toBe("pandoc");
    expect(rec("epub", "mobi")).toBe("calibre");
    expect(rec("pdf", "png")).toBe("imagemagick");
    expect(rec("json", "yaml")).toBe("dasel");
    expect(rec("obj", "stl")).toBe("assimp");
  });

  test("CONVERTER_CHOICE keeps converters but only with compatible targets", () => {
    const targets = compatibleTargets("png", getPossibleTargets("png"));
    expect(targets.ffmpeg ?? []).not.toContain("mp3");
    expect(targets.vips).toContain("webp");
  });
});

describe("conversion options", () => {
  test("accepts only allow-listed values", () => {
    expect(parseOptions('{"audioBitrate":"192","audioChannels":1}')).toEqual({
      audioBitrate: 192,
      audioChannels: 1,
    });
    expect(parseOptions('{"audioBitrate":"999","imageQuality":"80; rm -rf /"}')).toEqual({});
    expect(parseOptions("not json")).toEqual({});
    expect(parseOptions(undefined)).toEqual({});
    expect(parseOptions("[1,2]")).toEqual({});
  });

  test("builds ffmpeg arguments", () => {
    expect(ffmpegOptionArgs({ audioBitrate: 320, audioSampleRate: 48000 }, "mp3")).toEqual([
      "-b:a",
      "320k",
      "-ar",
      "48000",
    ]);
    // no bitrate for lossless targets
    expect(ffmpegOptionArgs({ audioBitrate: 320 }, "flac")).toEqual([]);
    expect(ffmpegOptionArgs({ videoHeight: 720, videoQuality: "low" }, "webm")).toEqual([
      "-vf",
      "scale=-2:'min(720,ih)'",
      "-crf",
      "28",
      "-b:v",
      "0",
    ]);
    // the 3CX preset is fixed
    expect(ffmpegOptionArgs({ audioChannels: 2 }, "3cx.wav")).toEqual([]);
  });

  test("builds image arguments", () => {
    expect(magickOptionArgs({ imageQuality: 80, imageMaxSize: 1920 }, "jpg")).toEqual([
      "-resize",
      "1920x1920>",
      "-quality",
      "80",
    ]);
    expect(magickOptionArgs({ imageQuality: 80 }, "png")).toEqual([]);
    expect(vipsArgs("copy", "in.png", "out.webp", "webp", { imageQuality: 75 })).toEqual([
      "copy",
      "in.png",
      "out.webp[Q=75]",
    ]);
    expect(vipsArgs("copy", "in.png", "out.png", "png", { imageMaxSize: 512 })).toEqual([
      "thumbnail",
      "in.png",
      "out.png",
      "512",
      "--height",
      "512",
      "--size",
      "down",
    ]);
  });

  test("reach the tools' command lines", async () => {
    const calls: string[][] = [];
    const record = (cmd: string, args: string[], ...rest: unknown[]) => {
      calls.push([cmd, ...args]);
      const callback = rest.find((r) => typeof r === "function") as (
        e: null,
        o: string,
        s: string,
      ) => void;
      callback(null, "", "");
    };

    await ffmpegConvert("in.flac", "flac", "mp3", "out.mp3", { audioBitrate: 128 }, record);
    await vipsConvert("in.png", "png", "jpg", "out.jpg", { imageQuality: 90 }, record);
    await magickConvert("in.png", "png", "jpg", "out.jpg", { imageMaxSize: 800 }, record);

    expect(calls[0]).toContain("128k");
    expect(calls[0]!.at(-1)).toBe("out.mp3");
    expect(calls[1]).toEqual(["vips", "copy", "in.png", "out.jpg[Q=90]"]);
    expect(calls[2]).toContain("800x800>");
  });
});

describe("POST /conversions in simple mode", () => {
  afterEach(() => {
    process.env.CONVERTER_CHOICE = "true";
  });

  test("lists compatible formats by category with an automatic converter", async () => {
    process.env.CONVERTER_CHOICE = "false";
    const body = await (await request("/conversions", { json: { fileType: "flac" } })).text();

    expect(body).toContain('data-converter="audio"');
    expect(body).toContain('data-value="mp3,ffmpeg"');
    expect(body).toContain('data-label="mp3"');
    expect(body).toContain('data-category="audio"');
    expect(body).not.toContain('data-category="image"');
    expect(body).toContain('<optgroup label="Audio">');
  });

  test("the convert page waits for a file before showing formats", async () => {
    process.env.CONVERTER_CHOICE = "false";
    const { createUser } = await import("../pages/helpers/app");
    const user = await createUser();
    const body = await (await request("/", { cookies: { auth: user.token } })).text();

    expect(body).toContain("Add a file first");
    expect(body).not.toContain("convert_to_group");
    expect(body).toContain('id="cx-options"');
    expect(body).toContain('name="options"');
  });
});
