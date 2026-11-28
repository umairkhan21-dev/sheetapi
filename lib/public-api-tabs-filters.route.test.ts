import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, afterEach, describe, it } from "node:test";
import * as baseRoute from "../app/api/v1/[slug]/route";
import * as tabRoute from "../app/api/v1/[slug]/tabs/[tab]/route";
import { createOwnedApiKey } from "./api-key-store";
import { API_FILTER_WRITE_ROW_LIMIT } from "./google-worksheets";
import { TAB_NOT_ALLOWED_MESSAGE } from "./public-api-handlers";
import { prisma } from "./prisma";

const originalFetch = globalThis.fetch;
const createdEmails: string[] = [];

afterEach(() => {
  globalThis.fetch = originalFetch;
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  await prisma.$disconnect();
});

type GoogleCall = { method: string; path: string; body: string | null };
type Tab = { sheetId: number; title: string; values: string[][] };

const PEOPLE: Tab = {
  sheetId: 0,
  title: "People",
  values: [
    ["id", "name", "city"],
    ["1", "ada", "london"],
    ["2", "bob", "paris"],
    ["3", "cy", "london"],
    ["4", "di", "london"],
  ],
};

const ORDERS: Tab = {
  sheetId: 77,
  title: "Orders 2026",
  values: [
    ["order", "status"],
    ["A1", "pending"],
    ["A2", "shipped"],
  ],
};

function installGoogle(tabs: Tab[] = [PEOPLE, ORDERS]) {
  const calls: GoogleCall[] = [];

  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const path = decodeURIComponent(url.split("?")[0] ?? url);
    const body = typeof init?.body === "string" ? init.body : null;
    calls.push({ method, path, body });

    if (url.includes(":batchUpdate") || url.includes(":append") || method === "PUT") {
      if (url.includes(":append")) {
        return Response.json({ updates: { updatedRange: "'Orders 2026'!A4:B4" } });
      }

      return Response.json({ ok: true });
    }

    if (path.includes("/values/")) {
      const tab = tabs.find((candidate) => path.includes(`/values/'${candidate.title}'!`));
      return Response.json({ values: tab?.values ?? [] });
    }

    const spreadsheetId = path.split("/spreadsheets/")[1]?.split(":")[0] ?? "";

    return Response.json({
      spreadsheetId,
      properties: { title: "Workbook" },
      sheets: tabs.map((tab, index) => ({
        properties: { sheetId: tab.sheetId, title: tab.title, index },
      })),
    });
  };

  return calls;
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function call(
  method: Method,
  slug: string,
  options: { bearer: string; tab?: string; query?: string; body?: unknown },
) {
  const headers = new Headers({ authorization: options.bearer });
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);

  if (body !== undefined) {
    headers.set("content-type", "application/json");
  }

  const path =
    options.tab === undefined
      ? `/api/v1/${slug}`
      : `/api/v1/${slug}/tabs/${encodeURIComponent(options.tab)}`;
  const request = new Request(`http://localhost${path}${options.query ?? ""}`, {
    method,
    headers,
    body,
  });
  const response =
    options.tab === undefined
      ? await baseRoute[method](request, { params: Promise.resolve({ slug }) })
      : await tabRoute[method](request, {
          params: Promise.resolve({ slug, tab: options.tab }),
        });
  const text = await response.text();

  return { status: response.status, body: text ? (JSON.parse(text) as unknown) : null };
}

function errorOf(body: unknown) {
  const record = body as { success?: unknown; error?: { code?: unknown; message?: unknown } };
  assert.equal(record.success, false);
  return { code: record.error?.code, message: record.error?.message };
}

async function createFixture(label: string, allowAllTabs = false) {
  const id = `${Date.now()}-${randomBytes(3).toString("hex")}`;
  const email = `tabs-filters-${id}-${label}@example.com`;
  createdEmails.push(email);
  const user = await prisma.user.create({
    data: { name: "Tabs owner", email, password: "not-used" },
  });
  const spreadsheetId = `sheet-tabs-${id}`;
  await prisma.selectedSpreadsheet.create({
    data: { userId: user.id, spreadsheetId, name: "Workbook" },
  });
  const api = await prisma.api.create({
    data: {
      userId: user.id,
      name: "People API",
      slug: `tab${id.replace(/[^a-z0-9]/g, "")}`,
      spreadsheetId,
      worksheetId: PEOPLE.sheetId,
      worksheetName: PEOPLE.title,
      allowAllTabs,
    },
  });
  const created = await createOwnedApiKey(user.id, api.id, "Website");

  if (!created.ok) {
    throw new Error("API key was not created");
  }

  await prisma.googleConnection.create({
    data: {
      userId: user.id,
      googleAccountId: `google-${user.id}`,
      accessToken: "tabs-access-token",
      refreshToken: null,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  return { slug: api.slug, bearer: `Bearer ${created.secret}` };
}

function writes(calls: GoogleCall[]) {
  return calls.filter((entry) => entry.method !== "GET");
}

describe("public API tabs", { concurrency: 1 }, () => {
  it("keeps other tabs closed until the owner allows them", async () => {
    const fixture = await createFixture("closed");

    let calls = installGoogle();
    const other = await call("GET", fixture.slug, { bearer: fixture.bearer, tab: ORDERS.title });
    assert.equal(other.status, 403);
    assert.deepEqual(errorOf(other.body), {
      code: "TAB_NOT_ALLOWED",
      message: TAB_NOT_ALLOWED_MESSAGE,
    });
    assert.equal(calls.some((entry) => entry.path.includes("/values/")), false);

    // A missing tab answers the same way, so tab names cannot be probed.
    calls = installGoogle();
    const missing = await call("GET", fixture.slug, { bearer: fixture.bearer, tab: "Secret" });
    assert.equal(missing.status, 403);
    assert.equal(errorOf(missing.body).code, "TAB_NOT_ALLOWED");

    calls = installGoogle();
    const write = await call("DELETE", fixture.slug, {
      bearer: fixture.bearer,
      tab: ORDERS.title,
      query: "?status=pending",
    });
    assert.equal(write.status, 403);
    assert.deepEqual(writes(calls), []);

    // The API's own worksheet is always reachable by name.
    installGoogle();
    const own = await call("GET", fixture.slug, { bearer: fixture.bearer, tab: PEOPLE.title });
    assert.equal(own.status, 200);
    assert.equal((own.body as unknown[]).length, 4);
  });

  it("reads and writes any tab once allowed", async () => {
    const fixture = await createFixture("open", true);

    let calls = installGoogle();
    const read = await call("GET", fixture.slug, {
      bearer: fixture.bearer,
      tab: ORDERS.title,
      query: "?status=pending",
    });
    assert.equal(read.status, 200);
    assert.deepEqual(read.body, [{ order: "A1", status: "pending" }]);
    assert.equal(
      calls.some((entry) => entry.path.includes(`/values/'${ORDERS.title}'!`)),
      true,
    );

    calls = installGoogle();
    const created = await call("POST", fixture.slug, {
      bearer: fixture.bearer,
      tab: ORDERS.title,
      body: { order: "A3", status: "pending" },
    });
    assert.equal(created.status, 201);
    const append = writes(calls)[0];
    assert.ok(append?.path.includes(`/values/'${ORDERS.title}'!A:B:append`));

    calls = installGoogle();
    const deleted = await call("DELETE", fixture.slug, {
      bearer: fixture.bearer,
      tab: ORDERS.title,
      query: "?rowNumber=3",
    });
    assert.equal(deleted.status, 200);
    const batch = JSON.parse(writes(calls)[0]?.body ?? "{}") as {
      requests: Array<{ deleteDimension: { range: { sheetId: number } } }>;
    };
    assert.equal(batch.requests[0]?.deleteDimension.range.sheetId, ORDERS.sheetId);

    installGoogle();
    const missing = await call("GET", fixture.slug, { bearer: fixture.bearer, tab: "Nope" });
    assert.equal(missing.status, 404);
    assert.equal(errorOf(missing.body).code, "WORKSHEET_NOT_FOUND");

    // The plain endpoint still uses the API's own worksheet.
    installGoogle();
    const base = await call("GET", fixture.slug, { bearer: fixture.bearer });
    assert.equal((base.body as unknown[]).length, 4);
  });

  it("rejects a tab name that is too long", async () => {
    const fixture = await createFixture("long", true);
    const calls = installGoogle();
    const response = await call("GET", fixture.slug, {
      bearer: fixture.bearer,
      tab: "x".repeat(201),
    });
    assert.equal(response.status, 400);
    assert.equal(calls.length, 0);
  });
});

describe("public API writes by filter", { concurrency: 1 }, () => {
  it("deletes every matching row, bottom first, in one batch", async () => {
    const fixture = await createFixture("delete");
    const calls = installGoogle();
    const response = await call("DELETE", fixture.slug, {
      bearer: fixture.bearer,
      query: "?city=london",
    });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { success: true, deleted: 3, rowNumbers: [2, 4, 5] });

    const batch = JSON.parse(writes(calls)[0]?.body ?? "{}") as {
      requests: Array<{ deleteDimension: { range: { startIndex: number; endIndex: number } } }>;
    };
    // Rows 4-5 merge into one range and go first, then row 2.
    assert.deepEqual(
      batch.requests.map((request) => request.deleteDimension.range),
      [
        { sheetId: 0, dimension: "ROWS", startIndex: 3, endIndex: 5 },
        { sheetId: 0, dimension: "ROWS", startIndex: 1, endIndex: 2 },
      ],
    );
  });

  it("patches and replaces every matching row in one batch", async () => {
    const fixture = await createFixture("update");

    let calls = installGoogle();
    const patched = await call("PATCH", fixture.slug, {
      bearer: fixture.bearer,
      query: "?city=london&name__starts=c",
      body: { city: "leeds" },
    });
    assert.equal(patched.status, 200);
    assert.deepEqual(patched.body, {
      success: true,
      updated: 1,
      rows: [{ rowNumber: 4, row: { id: "3", name: "cy", city: "leeds" } }],
    });
    const patchWrite = writes(calls)[0];
    assert.ok(patchWrite?.path.endsWith("/values:batchUpdate"));
    assert.deepEqual(
      (JSON.parse(patchWrite?.body ?? "{}") as { data: unknown[] }).data,
      [{ majorDimension: "ROWS", range: "'People'!A4:C4", values: [["3", "cy", "leeds"]] }],
    );

    calls = installGoogle();
    const replaced = await call("PUT", fixture.slug, {
      bearer: fixture.bearer,
      query: "?q=london",
      body: { id: "0", name: "gone" },
    });
    assert.equal(replaced.status, 200);
    assert.equal((replaced.body as { updated: number }).updated, 3);
    const data = (JSON.parse(writes(calls)[0]?.body ?? "{}") as {
      data: Array<{ range: string; values: string[][] }>;
    }).data;
    assert.deepEqual(
      data.map((entry) => entry.range),
      ["'People'!A2:C2", "'People'!A4:C4", "'People'!A5:C5"],
    );
    assert.deepEqual(data[0]?.values, [["0", "gone", ""]]);
  });

  it("changes nothing when no row matches", async () => {
    const fixture = await createFixture("none");
    const calls = installGoogle();
    const response = await call("DELETE", fixture.slug, {
      bearer: fixture.bearer,
      query: "?city=rome",
    });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { success: true, deleted: 0, rowNumbers: [] });
    assert.deepEqual(writes(calls), []);
  });

  it("refuses unsafe or ambiguous selectors before writing", async () => {
    const fixture = await createFixture("guards");

    const cases: Array<{ method: Method; query: string; body?: unknown; message: RegExp }> = [
      { method: "DELETE", query: "", message: /Choose the rows to change/ },
      { method: "PATCH", query: "", body: { name: "x" }, message: /Choose the rows to change/ },
      { method: "DELETE", query: "?rowNumber=2&city=london", message: /not both/ },
      { method: "DELETE", query: "?city=london&limit=1", message: /only apply to GET/ },
      { method: "DELETE", query: "?town=london", message: /town is not a column/ },
      { method: "PATCH", query: "?city=london", body: { town: "x" }, message: /town is not a column/ },
    ];

    for (const entry of cases) {
      const calls = installGoogle();
      const response = await call(entry.method, fixture.slug, {
        bearer: fixture.bearer,
        query: entry.query,
        body: entry.body,
      });
      assert.equal(response.status, 400, `${entry.method} ${entry.query}`);
      assert.match(String(errorOf(response.body).message), entry.message);
      assert.deepEqual(writes(calls), [], `${entry.method} ${entry.query} wrote`);
    }
  });

  it(`refuses a filter that matches more than ${API_FILTER_WRITE_ROW_LIMIT} rows`, async () => {
    const fixture = await createFixture("limit");
    const values = [["id", "group"]];

    for (let index = 0; index <= API_FILTER_WRITE_ROW_LIMIT; index += 1) {
      values.push([String(index), "all"]);
    }

    const calls = installGoogle([{ sheetId: 0, title: "People", values }]);
    const response = await call("DELETE", fixture.slug, {
      bearer: fixture.bearer,
      query: "?group=all",
    });
    assert.equal(response.status, 400);
    assert.equal(errorOf(response.body).code, "TOO_MANY_ROWS");
    assert.deepEqual(writes(calls), []);
  });
});
