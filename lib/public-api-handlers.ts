import { isApiSlug } from "@/lib/api-config";
import { SPREADSHEET_SELECTION_DISCONNECTED_MESSAGE } from "@/lib/google-disconnect-copy";
import { authenticateApiKey, markApiKeyUsed } from "@/lib/api-key-store";
import { withGoogleAccessToken } from "@/lib/google-access";
import {
  API_FILTER_WRITE_ROW_LIMIT,
  GoogleSheetsError,
  WorksheetNotFoundError,
  appendWorksheetRow,
  deleteWorksheetRow,
  deleteWorksheetRows,
  findWorksheetByTitle,
  readWorksheetRecords,
  updateWorksheetRow,
  updateWorksheetRows,
} from "@/lib/google-worksheets";
import { prisma } from "@/lib/prisma";
import {
  filterWorksheetRows,
  matchingRowNumbers,
  publicApiUnknownFilterMessage,
  readPublicFilters,
  unknownPublicFilterColumn,
  type PublicApiFilter,
} from "@/lib/public-api-filter";
import {
  pageWorksheetRows,
  readPublicPagination,
} from "@/lib/public-api-pagination";
import {
  publicApiErrorResponse,
  publicError,
  publicJson,
  publicRateLimitedResponse,
} from "@/lib/public-api-error";
import {
  deleteDimensionIndexes,
  isPublicRowInRange,
  mergePatchedRow,
  parsePublicJsonObject,
  publicRowOutOfRangeMessage,
  readPublicJsonContentType,
  readPublicRowSelector,
  validatePublicRowBody,
} from "@/lib/public-api-write";
import {
  PUBLIC_API_RATE_LIMIT,
  clientIpFromRequest,
  consumeRateLimit,
  rateLimitIdentityFromAuthorization,
} from "@/lib/rate-limit";

const MAX_WRITE_BODY_BYTES = 1_000_000;
// Google limits a tab title to 100 characters; the stored worksheet name
// allows 200. Anything longer cannot name a tab.
const MAX_TAB_NAME_LENGTH = 200;

export const READ_ONLY_SPREADSHEET_MESSAGE =
  "This spreadsheet is read-only for the Google account behind this API. Ask the sheet's owner for edit access, then try again.";

export const TAB_NOT_ALLOWED_MESSAGE =
  "This API can only use its own worksheet. The owner can allow other tabs in the dashboard.";

/**
 * The route's tab segment. `null` is the plain /api/v1/{slug} route, which
 * always uses the worksheet chosen when the API was created.
 */
export type PublicTab = string | null;

type PublicApiContext = {
  api: {
    id: number;
    userId: number;
    spreadsheetId: string;
    worksheetId: number;
    allowAllTabs: boolean;
  };
  keyId: number;
  spreadsheetId: string;
};

type SlugParams = Promise<{ slug: string }>;

class ReadOnlySpreadsheetError extends Error {
  constructor() {
    super("Spreadsheet is read-only for this account");
    this.name = "ReadOnlySpreadsheetError";
  }
}

/**
 * Runs one Google write. Every write handler reads the worksheet with the
 * same token just before writing, so a 403 permission error here means the
 * account can view the sheet but not edit it, not that the connection is
 * broken. Rate-limit 403s (kind "unavailable") pass through unchanged.
 * The saved spreadsheet is marked read-only so the dashboard can show it.
 */
async function googleWrite<T>(context: PublicApiContext, write: () => Promise<T>) {
  try {
    return await write();
  } catch (error) {
    if (
      error instanceof GoogleSheetsError &&
      error.httpStatus === 403 &&
      (error.kind === "reauth" || error.kind === "not_found")
    ) {
      await prisma.selectedSpreadsheet
        .updateMany({
          where: {
            userId: context.api.userId,
            spreadsheetId: context.spreadsheetId,
          },
          data: { canEdit: false },
        })
        .catch(() => undefined);
      throw new ReadOnlySpreadsheetError();
    }

    throw error;
  }
}

class TabNotAllowedError extends Error {
  constructor() {
    super("Tab is not allowed for this API");
    this.name = "TabNotAllowedError";
  }
}

function readTab(tab: PublicTab) {
  if (tab == null) {
    return { ok: true as const, tab: null };
  }

  if (tab.length === 0 || tab.length > MAX_TAB_NAME_LENGTH) {
    return { ok: false as const, message: "The tab name is not valid." };
  }

  return { ok: true as const, tab };
}

/**
 * The sheetId a request works on. Without a tab it is the API's worksheet.
 * With a tab, the title is looked up in the spreadsheet. A tab other than
 * the API's own worksheet needs allowAllTabs. When that is off, a missing
 * tab and a different tab give the same answer, so a caller cannot learn
 * which tab names exist.
 */
async function resolveWorksheetId(
  accessToken: string,
  context: PublicApiContext,
  tab: string | null,
) {
  if (tab == null) {
    return context.api.worksheetId;
  }

  try {
    const worksheet = await findWorksheetByTitle(
      accessToken,
      context.spreadsheetId,
      tab,
    );

    if (worksheet.id !== context.api.worksheetId && !context.api.allowAllTabs) {
      throw new TabNotAllowedError();
    }

    return worksheet.id;
  } catch (error) {
    if (error instanceof WorksheetNotFoundError && !context.api.allowAllTabs) {
      throw new TabNotAllowedError();
    }

    throw error;
  }
}

function handlerErrorResponse(error: unknown) {
  if (error instanceof TabNotAllowedError) {
    return publicError("TAB_NOT_ALLOWED", TAB_NOT_ALLOWED_MESSAGE, 403);
  }

  if (error instanceof ReadOnlySpreadsheetError) {
    return publicError(
      "READ_ONLY_SPREADSHEET",
      READ_ONLY_SPREADSHEET_MESSAGE,
      403,
    );
  }

  return publicApiErrorResponse(error);
}

async function enforcePublicApiRateLimit(request: Request) {
  const authorization = request.headers.get("authorization");
  const identity =
    rateLimitIdentityFromAuthorization(authorization) ??
    clientIpFromRequest(request);
  const limited = await consumeRateLimit({
    key: `public:${identity}`,
    limit: PUBLIC_API_RATE_LIMIT.limit,
    windowSeconds: PUBLIC_API_RATE_LIMIT.windowSeconds,
  });

  if (!limited.ok) {
    return publicRateLimitedResponse(limited.retryAfterSeconds);
  }

  return null;
}

async function authorizePublicApi(
  request: Request,
  slug: string,
): Promise<PublicApiContext | Response> {
  const rateLimited = await enforcePublicApiRateLimit(request);

  if (rateLimited) {
    return rateLimited;
  }

  if (!isApiSlug(slug)) {
    return publicError("NOT_FOUND", "This API was not found.", 404);
  }

  const api = await prisma.api.findUnique({
    where: { slug },
    select: {
      id: true,
      userId: true,
      spreadsheetId: true,
      worksheetId: true,
      allowAllTabs: true,
      status: true,
    },
  });

  if (!api) {
    return publicError("NOT_FOUND", "This API was not found.", 404);
  }

  const key = await authenticateApiKey(
    api.id,
    request.headers.get("authorization"),
  );

  if (!key.ok) {
    return publicError(
      "INVALID_API_KEY",
      key.reason === "missing"
        ? "A valid API key is required."
        : "The API key is invalid or revoked.",
      401,
    );
  }

  if (api.status !== "ACTIVE") {
    return publicError("API_DISABLED", "This API is disabled.", 403);
  }

  const saved = await prisma.selectedSpreadsheet.findUnique({
    where: {
      userId_spreadsheetId: {
        userId: api.userId,
        spreadsheetId: api.spreadsheetId,
      },
    },
    select: { spreadsheetId: true },
  });

  if (!saved) {
    return publicError(
      "SPREADSHEET_NOT_FOUND",
      SPREADSHEET_SELECTION_DISCONNECTED_MESSAGE,
      404,
    );
  }

  return {
    api: {
      id: api.id,
      userId: api.userId,
      spreadsheetId: api.spreadsheetId,
      worksheetId: api.worksheetId,
      allowAllTabs: api.allowAllTabs,
    },
    keyId: key.keyId,
    spreadsheetId: saved.spreadsheetId,
  };
}

async function markAuthorizedKeyUsed(context: PublicApiContext) {
  const keyStillActive = await markApiKeyUsed(context.keyId, context.api.id);

  if (!keyStillActive) {
    return publicError(
      "INVALID_API_KEY",
      "The API key is invalid or revoked.",
      401,
    );
  }

  return null;
}

async function readWriteBody(request: Request) {
  const contentType = readPublicJsonContentType(
    request.headers.get("content-type"),
  );

  if (!contentType.ok) {
    return publicError("INVALID_INPUT", contentType.message, 400);
  }

  const contentLength = request.headers.get("content-length");

  if (contentLength != null && /^\d+$/.test(contentLength)) {
    const length = Number(contentLength);

    if (Number.isSafeInteger(length) && length > MAX_WRITE_BODY_BYTES) {
      return publicError(
        "INVALID_INPUT",
        "The request body is too large.",
        400,
      );
    }
  }

  let text: string;

  try {
    text = await request.text();
  } catch {
    return publicError(
      "INVALID_INPUT",
      "The request body could not be read.",
      400,
    );
  }

  if (text.length > MAX_WRITE_BODY_BYTES) {
    return publicError("INVALID_INPUT", "The request body is too large.", 400);
  }

  const parsed = parsePublicJsonObject(text);

  if (!parsed.ok) {
    return publicError("INVALID_INPUT", parsed.message, 400);
  }

  return parsed.body;
}

/**
 * The shared steps before any Google call: tab syntax, rate limit, slug,
 * key, status, and the saved spreadsheet.
 */
async function begin(request: Request, params: SlugParams, tab: PublicTab) {
  const { slug } = await params;
  const authorized = await authorizePublicApi(request, slug);

  if (authorized instanceof Response) {
    return authorized;
  }

  const tabName = readTab(tab);

  if (!tabName.ok) {
    return publicError("INVALID_INPUT", tabName.message, 400);
  }

  return { authorized, tab: tabName.tab };
}

function tooManyRowsResponse() {
  return publicError(
    "TOO_MANY_ROWS",
    `The filters match more than ${API_FILTER_WRITE_ROW_LIMIT} rows. Narrow them and try again.`,
    400,
  );
}

function unknownFilterResponse(
  filters: readonly PublicApiFilter[],
  columns: readonly string[],
) {
  const unknownColumn = unknownPublicFilterColumn(filters, columns);

  return unknownColumn
    ? publicError(
        "INVALID_INPUT",
        publicApiUnknownFilterMessage(unknownColumn),
        400,
      )
    : null;
}

export async function handlePublicGet(
  request: Request,
  params: SlugParams,
  tab: PublicTab,
) {
  try {
    const started = await begin(request, params, tab);

    if (started instanceof Response) {
      return started;
    }

    const { authorized } = started;
    const searchParams = new URL(request.url).searchParams;
    const page = readPublicPagination(searchParams);

    if (!page.ok) {
      return publicError("INVALID_INPUT", page.message, 400);
    }

    const filters = readPublicFilters(searchParams);

    if (!filters.ok) {
      return publicError("INVALID_INPUT", filters.message, 400);
    }

    const used = await markAuthorizedKeyUsed(authorized);

    if (used) {
      return used;
    }

    // The Google read stays on the existing bounded worksheet range. Sheets
    // omits empty rows that are trailing inside a requested range, so reading
    // only the filtered page would skip blank data rows that the full array
    // includes. Filters and pagination both run on that mapped array.
    const records = await withGoogleAccessToken(
      authorized.api.userId,
      async (accessToken) =>
        readWorksheetRecords(
          accessToken,
          authorized.spreadsheetId,
          await resolveWorksheetId(accessToken, authorized, started.tab),
        ),
    );

    const unknown = unknownFilterResponse(filters.filters, records.columns);

    if (unknown) {
      return unknown;
    }

    return publicJson(
      pageWorksheetRows(
        filterWorksheetRows(records.rows, filters.filters, filters.search),
        page.page,
      ),
    );
  } catch (error) {
    return handlerErrorResponse(error);
  }
}

export async function handlePublicPost(
  request: Request,
  params: SlugParams,
  tab: PublicTab,
) {
  try {
    const started = await begin(request, params, tab);

    if (started instanceof Response) {
      return started;
    }

    const { authorized } = started;
    const body = await readWriteBody(request);

    if (body instanceof Response) {
      return body;
    }

    const used = await markAuthorizedKeyUsed(authorized);

    if (used) {
      return used;
    }

    const result = await withGoogleAccessToken(
      authorized.api.userId,
      async (accessToken) => {
        const worksheetId = await resolveWorksheetId(
          accessToken,
          authorized,
          started.tab,
        );
        const records = await readWorksheetRecords(
          accessToken,
          authorized.spreadsheetId,
          worksheetId,
        );
        const validated = validatePublicRowBody(
          body,
          records.columns,
          "create",
        );

        if (!validated.ok) {
          return { ok: false as const, message: validated.message };
        }

        const rowNumber = await googleWrite(authorized, () =>
          appendWorksheetRow(
            accessToken,
            authorized.spreadsheetId,
            worksheetId,
            validated.values,
            records.rows.length,
          ),
        );

        return {
          ok: true as const,
          row: validated.row,
          rowNumber,
        };
      },
    );

    if (!result.ok) {
      return publicError("INVALID_INPUT", result.message, 400);
    }

    return publicJson(
      {
        success: true,
        row: result.row,
        rowNumber: result.rowNumber,
      },
      201,
    );
  } catch (error) {
    return handlerErrorResponse(error);
  }
}

type WriteFailure =
  | { ok: false; kind: "invalid"; message: string }
  | { ok: false; kind: "response"; response: Response };

export async function handlePublicDelete(
  request: Request,
  params: SlugParams,
  tab: PublicTab,
) {
  try {
    const started = await begin(request, params, tab);

    if (started instanceof Response) {
      return started;
    }

    const { authorized } = started;
    const selector = readPublicRowSelector(new URL(request.url).searchParams);

    if (!selector.ok) {
      return publicError("INVALID_INPUT", selector.message, 400);
    }

    const used = await markAuthorizedKeyUsed(authorized);

    if (used) {
      return used;
    }

    const result = await withGoogleAccessToken(
      authorized.api.userId,
      async (
        accessToken,
      ): Promise<
        WriteFailure | { ok: true; rowNumber?: number; rowNumbers?: number[] }
      > => {
        const worksheetId = await resolveWorksheetId(
          accessToken,
          authorized,
          started.tab,
        );
        const records = await readWorksheetRecords(
          accessToken,
          authorized.spreadsheetId,
          worksheetId,
        );

        if (selector.kind === "row") {
          if (!isPublicRowInRange(selector.rowNumber, records.rows.length)) {
            return {
              ok: false,
              kind: "invalid",
              message: publicRowOutOfRangeMessage(selector.rowNumber),
            };
          }

          const indexes = deleteDimensionIndexes(selector.rowNumber);

          await googleWrite(authorized, () =>
            deleteWorksheetRow(
              accessToken,
              authorized.spreadsheetId,
              worksheetId,
              indexes.startIndex,
              indexes.endIndex,
            ),
          );

          return { ok: true, rowNumber: selector.rowNumber };
        }

        const unknown = unknownFilterResponse(selector.filters, records.columns);

        if (unknown) {
          return { ok: false, kind: "response", response: unknown };
        }

        const rowNumbers = matchingRowNumbers(
          records.rows,
          selector.filters,
          selector.search,
        );

        if (rowNumbers.length > API_FILTER_WRITE_ROW_LIMIT) {
          return { ok: false, kind: "response", response: tooManyRowsResponse() };
        }

        await googleWrite(authorized, () =>
          deleteWorksheetRows(
            accessToken,
            authorized.spreadsheetId,
            worksheetId,
            rowNumbers,
          ),
        );

        return { ok: true, rowNumbers };
      },
    );

    if (!result.ok) {
      return result.kind === "response"
        ? result.response
        : publicError("INVALID_INPUT", result.message, 400);
    }

    if (result.rowNumbers) {
      return publicJson({
        success: true,
        deleted: result.rowNumbers.length,
        rowNumbers: result.rowNumbers,
      });
    }

    return publicJson({
      success: true,
      deleted: true,
      rowNumber: result.rowNumber,
    });
  } catch (error) {
    return handlerErrorResponse(error);
  }
}

export async function handlePublicUpdate(
  request: Request,
  params: SlugParams,
  tab: PublicTab,
  mode: "replace" | "patch",
) {
  try {
    const started = await begin(request, params, tab);

    if (started instanceof Response) {
      return started;
    }

    const { authorized } = started;
    const selector = readPublicRowSelector(new URL(request.url).searchParams);

    if (!selector.ok) {
      return publicError("INVALID_INPUT", selector.message, 400);
    }

    const body = await readWriteBody(request);

    if (body instanceof Response) {
      return body;
    }

    const used = await markAuthorizedKeyUsed(authorized);

    if (used) {
      return used;
    }

    type Updated = { rowNumber: number; row: Record<string, string> };

    const result = await withGoogleAccessToken(
      authorized.api.userId,
      async (
        accessToken,
      ): Promise<
        | WriteFailure
        | { ok: true; single: Updated }
        | { ok: true; many: Updated[] }
      > => {
        const worksheetId = await resolveWorksheetId(
          accessToken,
          authorized,
          started.tab,
        );
        const records = await readWorksheetRecords(
          accessToken,
          authorized.spreadsheetId,
          worksheetId,
        );

        if (
          selector.kind === "row" &&
          !isPublicRowInRange(selector.rowNumber, records.rows.length)
        ) {
          return {
            ok: false,
            kind: "invalid",
            message: publicRowOutOfRangeMessage(selector.rowNumber),
          };
        }

        const validated = validatePublicRowBody(body, records.columns, mode);

        if (!validated.ok) {
          return { ok: false, kind: "invalid", message: validated.message };
        }

        const nextRow = (rowNumber: number) => {
          const existing = records.rows[rowNumber - 2] ?? {};

          return mode === "patch"
            ? mergePatchedRow(existing, records.columns, validated.row)
            : { values: validated.values, row: validated.row };
        };

        if (selector.kind === "row") {
          const next = nextRow(selector.rowNumber);

          await googleWrite(authorized, () =>
            updateWorksheetRow(
              accessToken,
              authorized.spreadsheetId,
              worksheetId,
              selector.rowNumber,
              next.values,
            ),
          );

          return {
            ok: true,
            single: { rowNumber: selector.rowNumber, row: next.row },
          };
        }

        const unknown = unknownFilterResponse(selector.filters, records.columns);

        if (unknown) {
          return { ok: false, kind: "response", response: unknown };
        }

        const rowNumbers = matchingRowNumbers(
          records.rows,
          selector.filters,
          selector.search,
        );

        if (rowNumbers.length > API_FILTER_WRITE_ROW_LIMIT) {
          return { ok: false, kind: "response", response: tooManyRowsResponse() };
        }

        const updates = rowNumbers.map((rowNumber) => ({
          rowNumber,
          ...nextRow(rowNumber),
        }));

        await googleWrite(authorized, () =>
          updateWorksheetRows(
            accessToken,
            authorized.spreadsheetId,
            worksheetId,
            updates,
          ),
        );

        return {
          ok: true,
          many: updates.map((update) => ({
            rowNumber: update.rowNumber,
            row: update.row,
          })),
        };
      },
    );

    if (!result.ok) {
      return result.kind === "response"
        ? result.response
        : publicError("INVALID_INPUT", result.message, 400);
    }

    if ("many" in result) {
      return publicJson({
        success: true,
        updated: result.many.length,
        rows: result.many,
      });
    }

    return publicJson({
      success: true,
      row: result.single.row,
      rowNumber: result.single.rowNumber,
    });
  } catch (error) {
    return handlerErrorResponse(error);
  }
}
