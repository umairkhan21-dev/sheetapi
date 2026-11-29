import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDriveFilesPage } from "./google-sheets";

const SHEET = "application/vnd.google-apps.spreadsheet";

describe("Drive file parsing", () => {
  it("reads capabilities.canEdit as true, false, or unknown", () => {
    const page = parseDriveFilesPage({
      files: [
        { id: "a", name: "Edit", mimeType: SHEET, capabilities: { canEdit: true } },
        { id: "b", name: "View", mimeType: SHEET, capabilities: { canEdit: false } },
        { id: "c", name: "Unknown", mimeType: SHEET },
        { id: "d", name: "Odd", mimeType: SHEET, capabilities: { canEdit: "yes" } },
      ],
    });

    assert.deepEqual(
      page.spreadsheets.map((sheet) => [sheet.id, sheet.canEdit]),
      [
        ["a", true],
        ["b", false],
        ["c", null],
        ["d", null],
      ],
    );
  });
});
