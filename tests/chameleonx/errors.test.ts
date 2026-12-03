// ChameleonX: the reason of a failed conversion is stored and shown on the results page.
import { describe, expect, test } from "bun:test";

import { getError, saveError, summarizeError } from "../../src/chameleonx/errors";
import { simpleTargets } from "../../src/chameleonx/formats";
import { ffmpegOptionArgs } from "../../src/chameleonx/options";
import { getPossibleTargets } from "../../src/converters/main";
import { createJob, createUser, request } from "../pages/helpers/app";

const ffmpegError =
  "error: Error: Command failed: ffmpeg -i ./data/uploads/1/24/song.mp3 ./data/output/1/24/song.oma\n" +
  "ffmpeg version 9.0.2-6+b1 Copyright (c) 2000-2026 the FFmpeg developers\n" +
  "  built with gcc 16 (Debian 16.2.0-4)\n" +
  "  configuration: --prefix=/usr --enable-gpl\n" +
  "  libavutil      61.  1.102 / 61.  1.102\n" +
  "Input #0, mp3, from './data/uploads/1/24/song.mp3':\n" +
  "[aost#0:0 @ 0x5556] Automatic encoder selection failed Default encoder for format oma (codec atrac3) is probably disabled. Please choose an encoder manually.\n" +
  "Error opening output files: Encoder not found\n" +
  "\nstderr: ffmpeg version 9.0.2-6+b1 (the same output again)";

describe("conversion errors", () => {
  test("keep the failed command and the reason, without the banner and the repeated stderr", () => {
    const summary = summarizeError(ffmpegError);
    expect(summary.split("\n")[0]).toStartWith("Command failed: ffmpeg -i");
    expect(summary).toContain("Encoder not found");
    expect(summary).not.toContain("configuration:");
    expect(summary).not.toContain("the same output again");
  });

  test("are stored per <user>/<job>/<file>", () => {
    saveError("./data/output/7/42/song.oma", ffmpegError);
    expect(getError("7/42/song.oma")).toContain("Encoder not found");
    expect(getError("7/42/other.oma")).toBeUndefined();
  });

  test("are shown under the failed badge with a plain-language hint", async () => {
    const user = await createUser();
    const job = createJob(user.id, {
      numFiles: 1,
      files: [
        { file_name: "song.mp3", output_file_name: "song.oma", status: "Failed, check logs" },
      ],
    });
    saveError(`./data/output/${user.id}/${job}/song.oma`, ffmpegError);

    const body = await (
      await request(`/results/${job}`, { cookies: { auth: user.token, lang: "cs" } })
    ).text();
    expect(body).toContain("Zobrazit důvod");
    expect(body).toContain("umí formát číst, ale ne do něj zapisovat");
    expect(body).toContain("Encoder not found");
  });

  test("formats ffmpeg cannot write are not offered", () => {
    const targets = simpleTargets("mp3", getPossibleTargets("mp3")).flatMap(([, list]) =>
      list.map((t) => t.target),
    );
    expect(targets).toContain("ogg");
    for (const format of ["oma", "amr", "ac4", "mmf"]) expect(targets).not.toContain(format);
    for (const format of ["rso", "gsm", "tun", "dts"]) expect(targets).toContain(format);
  });
});

describe("formats with fixed settings", () => {
  test("get them, and they win over the user's choice", () => {
    expect(ffmpegOptionArgs({}, "rso")).toEqual(["-ac", "1"]);
    expect(ffmpegOptionArgs({ audioChannels: 2, audioSampleRate: 44100 }, "gsm")).toEqual([
      "-ac",
      "1",
      "-ar",
      "8000",
    ]);
    expect(ffmpegOptionArgs({ audioSampleRate: 48000 }, "dts")).toEqual([
      "-ar",
      "48000",
      "-strict",
      "experimental",
    ]);
  });
});
