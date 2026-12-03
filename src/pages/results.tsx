import { Elysia } from "elysia";

import { BaseHtml } from "../components/base";
import { Header } from "../components/header";
import { ConversionError } from "../components/conversionError";
import { StatusBadge } from "../components/statusBadge";
import db from "../db/db";
import { Filename, Jobs } from "../db/types";
import { scriptDir } from "../helpers/assetUrl";
import { buildDownloadUrl } from "../helpers/buildDownloadUrl";
import { ALLOW_UNAUTHENTICATED, BRANDING, HIDE_HISTORY, WEBROOT } from "../helpers/env";
import { type Lang, translate, translator } from "../i18n/messages";
import { i18n } from "../i18n/server";
import { DeleteIcon } from "../icons/delete";
import { DownloadIcon } from "../icons/download";
import { EyeIcon } from "../icons/eye";
import { userService } from "./user";

// ChameleonX: content-hashed URL of the client bundle
const jsDir = scriptDir(WEBROOT, "results.js");

function ResultsArticle({
  job,
  files,
  outputPath,
  lang,
}: {
  job: Jobs;
  files: Filename[];
  outputPath: string;
  lang: Lang;
}) {
  const tx = translator(lang);
  const isCompleted =
    job.status === "completed" || (job.status !== "pending" && files.length >= job.num_files);
  const progressMax = Math.max(job.num_files, files.length);
  const pendingStyle = isCompleted ? "" : "pointer-events: none;";
  const pendingAttrs = isCompleted ? "" : { disabled: true, "aria-busy": "true" };
  const busyClass = isCompleted ? "" : "opacity-50";

  return (
    <article class="article">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-neutral-100" safe>
            {tx("results.title")}
          </h1>
          <p class="text-sm text-neutral-500" safe>
            {tx("results.progress", {
              done: isCompleted ? progressMax : files.length,
              total: progressMax,
            })}
          </p>
        </div>
        <div class="flex flex-row flex-wrap gap-2">
          <form action={`${WEBROOT}/delete/${job.id}`} method="POST">
            <button
              type="submit"
              style={pendingStyle}
              class={`
                btn-danger
                ${busyClass}
              `}
              {...pendingAttrs}
            >
              <DeleteIcon /> <span safe>{tx("results.delete")}</span>
            </button>
          </form>
          {/* ChameleonX: the .tar download is hidden ("hidden" class); kept in the markup for upstream tests */}
          <a
            style={pendingStyle}
            href={`${WEBROOT}/archive/${job.id}`}
            download={`converted_files_${job.id}.tar`}
            class={`
              hidden btn-secondary
              ${busyClass}
            `}
            {...pendingAttrs}
          >
            <DownloadIcon /> <span safe>{tx("results.tar")}</span>
          </a>
          <button class="btn-primary" data-action="download-all">
            <DownloadIcon /> <span safe>{tx("results.all")}</span>
          </button>
        </div>
      </div>
      <progress
        max={progressMax}
        {...(isCompleted ? { value: progressMax } : "")}
        class="mb-5 progress-bar"
      />
      <div class="overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th safe>{tx("results.col.file")}</th>
              <th safe>{tx("results.col.status")}</th>
              <th class="text-right" safe>
                {tx("results.col.actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {files.length === 0 ? (
              <tr>
                <td colspan="3" class="py-8 text-center text-neutral-500" safe>
                  {tx("results.empty")}
                </td>
              </tr>
            ) : null}
            {files.map((file) => {
              const conversionFailed = ["Failed, check logs", "File type not supported"].includes(
                file.status,
              );

              return (
                <tr>
                  <td
                    safe
                    class="
                      max-w-[40vw] truncate font-medium
                      sm:max-w-md
                    "
                  >
                    {file.output_file_name}
                  </td>
                  <td>
                    <StatusBadge status={file.status} lang={lang} />
                    {conversionFailed ? (
                      <ConversionError
                        outputPath={`${outputPath}${file.output_file_name}`}
                        lang={lang}
                      />
                    ) : null}
                  </td>
                  <td>
                    <div class="flex flex-row justify-end gap-1">
                      {conversionFailed ? (
                        <span class="text-neutral-500" safe>
                          {tx("results.unavailable")}
                        </span>
                      ) : (
                        <>
                          <a
                            class="icon-btn"
                            title={tx("results.preview")}
                            href={buildDownloadUrl(WEBROOT, outputPath, file.output_file_name)}
                          >
                            <EyeIcon />
                          </a>
                          <a
                            class="icon-btn"
                            title={tx("results.download")}
                            href={buildDownloadUrl(WEBROOT, outputPath, file.output_file_name)}
                            download={file.output_file_name}
                          >
                            <DownloadIcon />
                          </a>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export const results = new Elysia()
  .use(userService)
  .use(i18n)
  .get(
    "/results/:jobId",
    async ({ params, set, lang, cookie: { job_id }, user }) => {
      if (job_id?.value) {
        // Clear the job_id cookie since we are viewing the results
        job_id.remove();
      }

      const job = db
        .query("SELECT * FROM jobs WHERE user_id = ? AND id = ?")
        .as(Jobs)
        .get(user.id, params.jobId);

      if (!job) {
        set.status = 404;
        return {
          message: "Job not found.",
        };
      }

      const outputPath = `${user.id}/${params.jobId}/`;

      const files = db
        .query("SELECT * FROM file_names WHERE job_id = ?")
        .as(Filename)
        .all(params.jobId);

      return (
        <BaseHtml
          webroot={WEBROOT}
          lang={lang}
          title={`${BRANDING} | ${translate(lang, "title.result")}`}
        >
          <>
            <Header
              webroot={WEBROOT}
              allowUnauthenticated={ALLOW_UNAUTHENTICATED}
              hideHistory={HIDE_HISTORY}
              lang={lang}
              loggedIn
              branding={BRANDING}
            />
            <main
              class={`
                w-full flex-1 px-3 pt-6
                sm:px-4 sm:pt-10
              `}
            >
              <ResultsArticle job={job} files={files} outputPath={outputPath} lang={lang} />
            </main>
            <script src={`${jsDir}/results.js`} defer />
          </>
        </BaseHtml>
      );
    },
    { auth: true },
  )
  .post(
    "/progress/:jobId",
    async ({ set, params, lang, cookie: { job_id }, user }) => {
      if (job_id?.value) {
        // Clear the job_id cookie since we are viewing the results
        job_id.remove();
      }

      const job = db
        .query("SELECT * FROM jobs WHERE user_id = ? AND id = ?")
        .as(Jobs)
        .get(user.id, params.jobId);

      if (!job) {
        set.status = 404;
        return {
          message: "Job not found.",
        };
      }

      const outputPath = `${user.id}/${params.jobId}/`;

      const files = db
        .query("SELECT * FROM file_names WHERE job_id = ?")
        .as(Filename)
        .all(params.jobId);

      return <ResultsArticle job={job} files={files} outputPath={outputPath} lang={lang} />;
    },
    { auth: true },
  );
