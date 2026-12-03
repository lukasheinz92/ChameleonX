import Elysia, { t } from "elysia";

import { simpleTargets } from "../chameleonx/formats";
import { TargetPicker } from "../components/targetPicker";
import { getPossibleTargets, parseFileName } from "../converters/main";
import { normalizeFiletype } from "../helpers/normalizeFiletype";
import { i18n } from "../i18n/server";
import { userService } from "./user";

export const chooseConverter = new Elysia()
  .use(userService)
  .use(i18n)
  .post(
    "/conversions",
    ({ body, lang }) => {
      // prefer the file name so compound extensions like "nii.gz" resolve correctly,
      // but fall back to fileType when the name has no parseable extension
      const fileType =
        (body.fileName ? parseFileName(body.fileName).filetype : "") || body.fileType;
      // ChameleonX: only compatible formats; the recommended tool is preselected
      const from = normalizeFiletype(fileType);
      return (
        <TargetPicker groups={simpleTargets(from, getPossibleTargets(fileType))} lang={lang} />
      );
    },
    { body: t.Object({ fileType: t.String(), fileName: t.Optional(t.String()) }) },
  );
