export { readData } from "./data.ts";
export { collectJobs, readOpenList } from "./jobs.ts";
export { collectParts } from "./parts.ts";
export { readScreen } from "./screen.ts";

import type { Finding, Page } from "../types.ts";
import { describe, isVisible } from "./dom.ts";
import { checkBoxControls, checkChatLines, checkChatWidth } from "./rules/chat.ts";
import {
  checkButtonAir,
  checkButtonArrows,
  checkButtonWidth,
  checkDateFields,
  checkDeleteButtons,
  checkDragOnPhone,
  checkFileButtons,
  checkHints,
  checkInputs,
  checkMenuIcons,
  checkPeriodButton,
  checkPeriodList,
  checkTapTargets,
  checkTwinActions,
} from "./rules/controls.ts";
import { checkAccess, checkHeaderAction, checkLinkPreview, checkLogo, checkMotion } from "./rules/document.ts";
import {
  checkCardHeights,
  checkClosedPopups,
  checkCoveredControls,
  checkDropdownArrows,
  checkFieldStart,
  checkGluedIcons,
  checkPlainControls,
} from "./rules/finish.ts";
import { checkConnectedFields, checkDropdownWidth, checkLongLists, checkRepeatedTitles, checkTypedChoices } from "./rules/forms.ts";
import { checkIcons, checkListIcons, checkProviderLogos } from "./rules/icons.ts";
import {
  checkCards,
  checkCutText,
  checkLonelyButtons,
  checkOverflow,
  checkPlanFeatures,
  checkRowEnds,
  checkRowOfControls,
  checkRows,
  checkStartLine,
} from "./rules/layout.ts";
import { checkPageLines } from "./rules/lines.ts";
import {
  checkButtonSets,
  checkCloseButtons,
  checkNavigation,
  checkSettingsTitle,
  checkSheets,
  checkSideMenu,
  checkStackedPopups,
} from "./rules/popups.ts";
import { checkGlassCount, checkSlowMotion } from "./rules/speed.ts";
import { checkSideStripes, checkStyles } from "./rules/style.ts";
import { checkNumberColumns, checkTables } from "./rules/tables.ts";
import {
  checkDashes,
  checkHeadline,
  checkHiddenSections,
  checkHypeWords,
  checkLastLines,
  checkOneLineLabels,
  checkText,
} from "./rules/text.ts";
import {
  checkFontFamilies,
  checkHeadingOrder,
  checkHeadingSpace,
  checkLandingScale,
  checkLineHeight,
  checkLineLength,
  checkTextSizes,
} from "./rules/type.ts";

const CHECKS = [
  checkOverflow,
  checkCutText,
  checkCards,
  checkCardHeights,
  checkPlainControls,
  checkDropdownArrows,
  checkFieldStart,
  checkGluedIcons,
  checkRowEnds,
  checkPlanFeatures,
  checkLastLines,
  checkMenuIcons,
  checkHints,
  checkSheets,
  checkNavigation,
  checkSideMenu,
  checkStackedPopups,
  checkCloseButtons,
  checkSettingsTitle,
  checkButtonSets,
  checkInputs,
  checkTypedChoices,
  checkConnectedFields,
  checkDropdownWidth,
  checkLongLists,
  checkRepeatedTitles,
  checkChatWidth,
  checkChatLines,
  checkBoxControls,
  checkPageLines,
  checkLogo,
  checkStyles,
  checkText,
  checkDashes,
  checkTwinActions,
  checkProviderLogos,
  checkLinkPreview,
  checkMotion,
  checkAccess,
  checkRows,
  checkStartLine,
  checkIcons,
  checkListIcons,
  checkHeadline,
  checkLonelyButtons,
  checkOneLineLabels,
  checkDragOnPhone,
  checkButtonWidth,
  checkButtonAir,
  checkDeleteButtons,
  checkPeriodButton,
  checkPeriodList,
  checkRowOfControls,
  checkTables,
  checkFileButtons,
  checkDateFields,
  checkSideStripes,
  checkButtonArrows,
  checkHypeWords,
  checkHiddenSections,
  checkNumberColumns,
  checkTapTargets,
  checkSlowMotion,
  checkGlassCount,
  checkFontFamilies,
  checkTextSizes,
  checkHeadingOrder,
  checkLineHeight,
  checkLineLength,
  checkHeadingSpace,
  checkLandingScale,
  checkHeaderAction,
  checkClosedPopups,
  checkCoveredControls,
];

// Runs inside the page. The build turns this folder into one script, which cli.ts sends to the browser.
export function inspectPage({ isPhone }: { isPhone: boolean }): Finding[] {
  const findings: Finding[] = [];
  const page: Page = {
    isPhone,
    visible: [...document.body.querySelectorAll<HTMLElement>("*")].filter(isVisible),
    add: (level, rule, element, message) => findings.push({ level, rule, where: describe(element), message }),
  };
  for (const check of CHECKS) check(page);
  return findings;
}
