import Elysia, { t } from "elysia";

import { TargetPicker } from "../components/targetPicker";
import { getPossibleTargets, parseFileName } from "../converters/main";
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
      const possibleTargets = getPossibleTargets(fileType);
      return <TargetPicker targets={possibleTargets} lang={lang} />;
    },
    { body: t.Object({ fileType: t.String(), fileName: t.Optional(t.String()) }) },
  );
