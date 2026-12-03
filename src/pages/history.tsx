import { Elysia } from "elysia";

import { BaseHtml } from "../components/base";
import { Header } from "../components/header";
import { StatusBadge } from "../components/statusBadge";
import db from "../db/db";
import { Filename, Jobs } from "../db/types";
import { scriptDir } from "../helpers/assetUrl";
import {
  ALLOW_UNAUTHENTICATED,
  BRANDING,
  HIDE_HISTORY,
  LANGUAGE,
  TIMEZONE,
  WEBROOT,
} from "../helpers/env";
import { LOCALES, translator } from "../i18n/messages";
import { i18n } from "../i18n/server";
import { DeleteIcon } from "../icons/delete";
import { EyeIcon } from "../icons/eye";
import { userService } from "./user";

// ChameleonX: content-hashed URL of the client bundle
const jsDir = scriptDir(WEBROOT, "history.js");

export const history = new Elysia()
  .use(userService)
  .use(i18n)
  .get(
    "/history",
    async ({ redirect, user, lang }) => {
      if (HIDE_HISTORY) {
        return redirect(`${WEBROOT}/`, 302);
      }

      if (!user) {
        return redirect(`${WEBROOT}/login`, 302);
      }

      const tx = translator(lang);
      // An explicit LANGUAGE env still decides the date format; otherwise follow the UI language.
      const locale = process.env.LANGUAGE ? LANGUAGE : LOCALES[lang];

      let userJobs = db
        .query("SELECT * FROM jobs WHERE user_id = ?")
        .as(Jobs)
        .all(user.id)
        .reverse();

      for (const job of userJobs) {
        const files = db
          .query("SELECT * FROM file_names WHERE job_id = ?")
          .as(Filename)
          .all(job.id);

        job.finished_files = files.length;
        job.files_detailed = files;
      }

      // Filter out jobs with no files
      userJobs = userJobs.filter((job) => job.num_files > 0);

      return (
        <BaseHtml webroot={WEBROOT} lang={lang} title={`${BRANDING} | ${tx("title.history")}`}>
          <>
            <Header
              webroot={WEBROOT}
              branding={BRANDING}
              allowUnauthenticated={ALLOW_UNAUTHENTICATED}
              hideHistory={HIDE_HISTORY}
              lang={lang}
              active="history"
              loggedIn
            />
            <main
              class={`
                w-full flex-1 px-3 pt-6
                sm:px-4 sm:pt-10
              `}
            >
              <article class="article">
                <div class="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 class="text-2xl font-bold tracking-tight text-neutral-100" safe>
                      {tx("history.title")}
                    </h1>
                    <p class="text-sm text-neutral-500" safe>
                      {tx("history.subtitle")}
                    </p>
                  </div>
                  <div id="delete-selected-container">
                    <button
                      id="delete-selected-btn"
                      class={`
                        btn-danger
                        disabled:cursor-not-allowed disabled:opacity-40
                      `}
                      disabled
                    >
                      <DeleteIcon />{" "}
                      <span>
                        <span safe>{tx("history.deleteSelected")}</span> (
                        <span id="selected-count">0</span>)
                      </span>
                    </button>
                  </div>
                </div>
                {userJobs.length === 0 ? (
                  <div class="flex flex-col items-center gap-4 py-12 text-center">
                    <p class="text-neutral-500" safe>
                      {tx("history.empty")}
                    </p>
                    <a href={`${WEBROOT}/`} class="btn-primary" safe>
                      {tx("history.start")}
                    </a>
                  </div>
                ) : (
                  <div class="overflow-x-auto">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th class="w-0">
                            <input
                              type="checkbox"
                              id="select-all"
                              class="size-4 cursor-pointer accent-accent-500"
                              title={tx("history.selectAll")}
                            />
                          </th>
                          <th class="w-0">
                            <span class="sr-only" safe>
                              {tx("history.expand")}
                            </span>
                          </th>
                          <th safe>{tx("history.col.time")}</th>
                          <th safe>{tx("history.col.files")}</th>
                          <th class="max-sm:hidden" safe>
                            {tx("history.col.done")}
                          </th>
                          <th safe>{tx("history.col.status")}</th>
                          <th class="text-right" safe>
                            {tx("history.col.actions")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {userJobs.map((job) => (
                          <>
                            <tr id={`job-row-${job.id}`}>
                              <td>
                                <input
                                  type="checkbox"
                                  class="size-4 cursor-pointer accent-accent-500"
                                  data-checkbox-type="job"
                                  data-job-id={job.id}
                                />
                              </td>
                              <td
                                class="
                                  job-details-toggle cursor-pointer text-neutral-500
                                  hover:text-accent-500
                                "
                                data-job-id={job.id}
                                title={tx("history.expand")}
                              >
                                <svg
                                  id={`arrow-${job.id}`}
                                  xmlns="http://www.w3.org/2000/svg"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke-width="1.5"
                                  stroke="currentColor"
                                  class="inline-block size-4"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                                  />
                                </svg>
                              </td>
                              <td class="whitespace-nowrap tabular-nums" safe>
                                {new Date(job.date_created).toLocaleString(locale, {
                                  timeZone: TIMEZONE,
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}
                              </td>
                              <td>{job.num_files}</td>
                              <td class="max-sm:hidden">{job.finished_files}</td>
                              <td>
                                <StatusBadge status={job.status} lang={lang} />
                              </td>
                              <td>
                                <div class="flex flex-row justify-end gap-1">
                                  <a
                                    class="icon-btn"
                                    title={tx("history.view")}
                                    href={`${WEBROOT}/results/${job.id}`}
                                  >
                                    <EyeIcon />
                                  </a>
                                  <form
                                    action={`${WEBROOT}/delete/${job.id}`}
                                    method="POST"
                                    class="inline"
                                  >
                                    <button
                                      type="submit"
                                      class="
                                        icon-btn
                                        hover:text-red-500
                                      "
                                      title={tx("history.delete")}
                                    >
                                      <DeleteIcon />
                                    </button>
                                  </form>
                                </div>
                              </td>
                            </tr>
                            <tr id={`details-${job.id}`} class="hidden">
                              <td colspan="7">
                                <div class="rounded-xl bg-neutral-900/60 p-3 text-sm text-neutral-400">
                                  <div class="mb-2 font-semibold text-neutral-300" safe>
                                    {tx("history.details")}
                                  </div>
                                  {job.files_detailed.map((file: Filename) => (
                                    <div class="flex items-center py-0.5">
                                      <span class="w-5/12 truncate" title={file.file_name} safe>
                                        {file.file_name}
                                      </span>
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                        class={`mx-2 inline-block size-4 text-accent-500`}
                                      >
                                        <path
                                          fill-rule="evenodd"
                                          d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z"
                                          clip-rule="evenodd"
                                        />
                                      </svg>
                                      <span
                                        class="w-5/12 truncate"
                                        title={file.output_file_name}
                                        safe
                                      >
                                        {file.output_file_name}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          </>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            </main>
            <script src={`${jsDir}/history.js`} defer />
          </>
        </BaseHtml>
      );
    },
    {
      auth: true,
    },
  );
