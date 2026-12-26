import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import targets from "../../seo/keywords.json";

let fixtureDir: string;
const token = "fixture-google-token";
const serperKey = "fixture-serper-key";

beforeAll(() => {
  fixtureDir = mkdtempSync(join(tmpdir(), "notify-search-keywords-"));
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  writeFileSync(join(fixtureDir, "account.json"), JSON.stringify({
    type: "service_account",
    client_email: "crawler@example.test",
    private_key: privateKey,
  }), { mode: 0o600 });
  writeFileSync(join(fixtureDir, "date"), `#!/bin/bash
if [[ $1 == +%F ]]; then
  case "$TZ" in
    America/Los_Angeles) printf '2026-03-09\\n' ;;
    Asia/Ho_Chi_Minh) printf '2027-01-05\\n' ;;
    *) exit 2 ;;
  esac
else
  exec /usr/bin/date "$@"
fi
`, { mode: 0o700 });
  writeFileSync(join(fixtureDir, "curl"), `#!${process.execPath}\n` + String.raw`
const assert = require("node:assert/strict");
const { appendFileSync, readFileSync } = require("node:fs");
const {
  KEYWORD_FIXTURE: fixture, KEYWORD_TRACE: trace, KEYWORD_TARGETS: targetsJson,
  KEYWORD_TOKEN: token, SERPER_API_KEY: serperKey,
} = process.env;
const args = process.argv.slice(2);
const url = args.find(arg => arg.startsWith("https://"));
const send = (body, status = 200) => process.stdout.write(JSON.stringify(body) + "\n" + status);
const [tracked, , , , , , menu, beer, , english] = JSON.parse(targetsJson);
const targets = JSON.parse(targetsJson);
const input = readFileSync(0, "utf8");
assert.ok(!args.some(arg => arg.includes(token) || (serperKey && arg.includes(serperKey))));
assert.ok(!args.includes("--retry"));
assert.ok(!args.includes("--retry-all-errors"));
const payloadIndex = args.indexOf("--data-binary");
const payload = payloadIndex < 0 ? undefined : JSON.parse(args[payloadIndex + 1]);
const row = (keys, impressions, clicks, position) => ({ keys, impressions, clicks, position });
const links = (...domains) => domains.map(host => ({ link: "https://" + host + "/page" }));

if (url === "https://oauth2.googleapis.com/token") {
  appendFileSync(trace, "token\n");
  const [, claims] = input.split(".");
  assert.equal(JSON.parse(Buffer.from(claims, "base64url")).scope, "https://www.googleapis.com/auth/webmasters.readonly");
  if (fixture === "google-token") send({ message: token }, 403);
  else send({ access_token: token });
} else if (url === "https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Athehot.vn/searchAnalytics/query") {
  assert.equal(args[args.indexOf("-X") + 1], "POST");
  assert.equal(input, 'header = "Authorization: Bearer ' + token + '"\n');
  assert.ok(args.includes("-K") && args[args.indexOf("-K") + 1] === "-");
  const period = payload.endDate === "2026-03-06" ? "current" : "previous";
  const group = payload.dimensions.length === 1 ? "query" : "query,page";
  appendFileSync(trace, period + " " + group + "\n");
  const dates = period === "current" ? ["2026-02-07", "2026-03-06"] : ["2026-01-10", "2026-02-06"];
  assert.deepEqual(payload, {
    startDate: dates[0], endDate: dates[1], dimensions: group.split(","), type: "web", rowLimit: 25000,
  });
  if (fixture === "google-403" || fixture === "errors") {
    process.stderr.write(token);
    send({ error: { message: token } }, 403);
  } else if (fixture === "google-json") {
    process.stdout.write('{"rows": ["' + token + '"\n200');
  } else if (fixture === "google-nul") {
    process.stdout.write('{"rows": []}\0\n200');
  } else if (fixture === "google-shape") {
    send({ rows: null });
  } else if (fixture === "empty") {
    send(group === "query,page" ? { rows: [] } : {});
  } else if (fixture === "long") {
    send({ rows: group === "query,page"
      ? targets.map(query => row([query, "https://thehot.vn/" + "a".repeat(500)], 100, 9, 2))
      : [...targets.map(query => row([query], 100, 9, 2)),
        ...Array.from({ length: 5 }, (_, i) => row([i + "*".repeat(1000)], 200, 1, 1))] });
  } else if (group === "query,page") {
    send({ rows: [
      row([tracked, "https://thehot.vn/blog/less"], 39, 1, 1),
      row([tracked, "https://thehot.vn/blog/tie-but-worse"], 40, 1, 90),
      row([tracked.normalize("NFD"), "https://thehot.vn/blog/late-night-dining-dalat"], 40, 1, 81),
      row([beer, "https://thehot.vn/beer-garden"], 120, 9, 6),
    ] });
  } else if (period === "previous") {
    send({ rows: [row([tracked], 21, 1, 94), row([beer], 60, 4, 7)] });
  } else {
    send({ rows: [
      row([tracked.toUpperCase().normalize("NFD")], 9, 0, 83.5),
      row([beer], 12, 2, 3),
      row(["the hot beer garden"], 187, 20, 2),
      row(["the hot"], 91, 10, 2),
      row(["the hot beer garden đà lạt"], 88, 9, 2),
      row(["thực đơn của the hot beer garden"], 53, 6, 2),
      row(["the hot đà lạt"], 34, 4, 2),
      row([tracked + " thêm"], 15, 1, 4),
      row([fixture === "reflected" ? token + " " + serperKey : "*bia* _đà lạt_"], fixture === "reflected" || fixture === "markdown" ? 2500 : 3, 3, 2),
    ] });
  }
} else if (url === "https://google.serper.dev/search" || url === "https://google.serper.dev/account") {
  assert.equal(args[0], "-q");
  assert.ok(args.includes("-K") && args[args.indexOf("-K") + 1] === "-");
  assert.ok(serperKey);
  assert.equal(input, 'header = "X-API-KEY: ' + serperKey + '"\n');
  if (url.endsWith("/account")) {
    appendFileSync(trace, "account\n");
    assert.equal(payload, undefined);
    assert.ok(!args.includes("-X") || args[args.indexOf("-X") + 1] === "GET");
    if (fixture === "account-403") {
      send({ message: serperKey }, 403);
    } else {
      send({ balance: 2222 });
    }
  } else {
    appendFileSync(trace, "search\n");
    assert.deepEqual(payload, targets.map(q => ({ q, gl: "vn", hl: "vi", location: "Vietnam", page: 1 })));
    if (fixture === "serper-403" || fixture === "errors") {
      process.stderr.write(serperKey);
      send({ message: serperKey }, 403);
    } else if (fixture === "serper-short") {
      send([{ organic: [], credits: 1 }]);
    } else if (fixture === "serper-json") {
      process.stdout.write(serperKey + "\n200");
    } else {
      send(payload.map(({ q }, index) => {
        const competitors = [
          index < 5 ? "pasgo.vn" : "tiktok.com",
          ...Array.from({ length: 5 }, (_, entry) => "result" + index + "-" + entry + ".test"),
          "facebook.com", "www.facebook.com",
        ];
        if (q === tracked) competitors.unshift("nothehot.vn");
        if (fixture === "serper-all") {
          competitors.unshift("thehot.vn");
        } else if (fixture !== "serper-none") {
          if (q === beer || q === english) competitors.unshift("events.thehot.vn");
          if (q === menu && fixture !== "serper-two") competitors.splice(6, 0, "thehot.vn");
        }
        return {
          credits: 1,
          organic: fixture === "long"
            ? links(...Array.from({ length: 6 }, (_, i) => (i + "đ".repeat(800)) + ".test"))
            : links(...competitors),
        };
      }));
    }
  }
} else {
  process.exit(2);
}
`, { mode: 0o700 });
});

afterAll(() => rmSync(fixtureDir, { recursive: true, force: true }));

const reportDate = "2027-01-05";
const previousLines = { [targets[3]]: 7, [targets[6]]: 9, [targets[7]]: 1, [targets[9]]: null };
const ranks = {
  [targets[0]]: { rank: 61, page: 7, path: "/blog/chill-beer-garden-dalat", measuredAt: reportDate, previousRank: 67 },
  [targets[1]]: { rank: null, page: null, path: null, measuredAt: "2026-12-31" },
  [targets[2]]: { rank: 74, page: 8, path: "/", measuredAt: "2027-01-03", previousRank: 70 },
  [targets[3]]: { rank: 52, page: 6, path: "/", measuredAt: "2026-12-30", previousRank: 52 },
  [targets[4]]: { rank: null, page: null, path: null, measuredAt: "2027-01-01" },
  [targets[5]]: { rank: null, page: null, path: null, measuredAt: "2027-01-04" },
  [targets[6]]: { rank: 6, page: 1, path: "/menu", measuredAt: reportDate, previousRank: 8 },
  [targets[7]]: { rank: 1, page: 1, path: "/beer-garden", measuredAt: reportDate, previousRank: null },
  [targets[8]]: { rank: 38, page: 5, path: "/", measuredAt: "2027-01-02", previousRank: 45 },
  [targets[9]]: { rank: 1, page: 1, path: "/beer-garden", measuredAt: reportDate },
};

function run(
  fixture: string,
  key = serperKey,
  state: "valid" | "old" | "absent" | "missing" | "bad-ranks" | "bad-page1" | "blocked-save" = "valid",
) {
  const stateDir = mkdtempSync(join(fixtureDir, "state-"));
  const trace = join(stateDir, "trace");
  writeFileSync(trace, "");
  const rankFile = join(stateDir, "ranks.json");
  const pageFile = join(stateDir, "page1.json");
  const fixtureRanks = { ...ranks };
  if (fixture === "chrome-old-page1") {
    fixtureRanks[targets[7]] = { ...fixtureRanks[targets[7]], measuredAt: "2027-01-04" };
  } else if (fixture === "chrome-partial") {
    delete fixtureRanks[targets[9]];
  }
  const historyByFixture: Record<string, Record<string, number | null>> = {
    "serper-down": { ...previousLines, [targets[6]]: 5 },
    "serper-two": { [targets[7]]: 1, [targets[9]]: null },
    "serper-none": Object.fromEntries(targets.map(query => [query, null])),
  };
  const oldPage = JSON.stringify({
    date: state === "old" ? "2027-01-02" : "2027-01-04",
    lines: historyByFixture[fixture] ?? previousLines,
  });
  if (state !== "missing") {
    writeFileSync(rankFile, state === "bad-ranks" ? "{ broken" : JSON.stringify(fixtureRanks));
    if (state === "blocked-save") {
      mkdirSync(pageFile);
    } else {
      writeFileSync(pageFile, state === "bad-page1" ? '{"date":"2026-12-99","lines":{}}' : oldPage);
    }
  }
  const originalRanks = state === "missing" ? undefined : readFileSync(rankFile, "utf8");
  let toolPath = fixtureDir + delimiter + process.env.PATH;
  if (fixture === "no-python") {
    toolPath = join(stateDir, "bin");
    mkdirSync(toolPath);
    for (const tool of ["sed", "dirname", "jq", "awk"]) {
      symlinkSync("/usr/bin/" + tool, join(toolPath, tool));
    }
    symlinkSync(join(fixtureDir, "curl"), join(toolPath, "curl"));
  }
  const result = spawnSync("/bin/bash", ["ci/notify-search.sh", "keywords", "https://thehot.vn"], {
    encoding: "utf8",
    timeout: 8000,
    env: {
      ...process.env,
      PATH: toolPath,
      GSC_SITE: "",
      GSC_KEY_FILE: fixture === "no-key" ? "" : join(fixtureDir, "account.json"),
      SERPER_API_KEY: key,
      KEYWORD_STATE_DIR: state === "absent" ? "" : stateDir,
      KEYWORD_FIXTURE: fixture,
      KEYWORD_TRACE: trace,
      KEYWORD_TARGETS: JSON.stringify(targets),
      KEYWORD_TOKEN: token,
    },
  });
  expect(result.error).toBeUndefined();
  expect(result.stdout + result.stderr).not.toContain(token);
  expect(result.stdout + result.stderr).not.toContain(serperKey);
  if (originalRanks !== undefined) {
    expect(readFileSync(rankFile, "utf8")).toBe(originalRanks);
  }
  if (state === "valid" || state === "old" || state === "absent") {
    expect(result.stderr).toBe(state === "absent" ? "Cảnh báo trạng thái từ khoá: thư mục trạng thái\n" : "");
  }
  const { embeds } = JSON.parse(result.stdout) as { embeds: Embed[] };
  expect(embeds.length).toBeLessThanOrEqual(3);
  return { ...result, embeds, stateDir, pageFile, oldPage, requests: readFileSync(trace, "utf8").split("\n").filter(Boolean) };
}

type Embed = { title: string; color: number; description: string; footer?: { text: string } };

const googleRequests = ["token", "current query", "previous query", "current query,page"];
const chromeTitle = "Bảng 1: Hạng đo bằng Chrome";
const serperTitle = "Bảng 2: Trang 1 Google theo Serper";
const googleTitle = "Khách thật, 28 ngày qua";
const google = [
  "Theo Google Search Console",
  "",
  "beer garden đà lạt: vị trí 3, 12 lần hiển thị, 2 lượt bấm",
  "quán nhậu đà lạt: vị trí 84, 9 lần hiển thị, 0 lượt bấm (ít dữ liệu)",
  "8 từ còn lại: chưa hiển thị lần nào",
  "",
  "**Khách đang tìm thấy The Hot qua**",
  "the hot beer garden (187), the hot (91), the hot beer garden đà lạt (88), thực đơn của the hot beer garden (53), the hot đà lạt (34)",
].join("\n");
const column = (value: number | "–") =>
  String.fromCharCode(96) + String(value).padStart(3, "\u00a0") + String.fromCharCode(96);
const chrome = [
  "Sáng 05/01/2027, tắt cá nhân hoá",
  "",
  column(1) + " beer garden đà lạt trang 1",
  column(1) + " da lat beer garden trang 1",
  column(6) + " thực đơn quán nhậu đà lạt trang 1 ▲ từ 8",
  column(38) + " quán bia đà lạt trang 5, đo 02/01 ▲ từ 45",
  column(52) + " quán nhậu chill đà lạt trang 6, đo 30/12",
  column(61) + " quán nhậu đà lạt trang 7, đo 05/01 ▲ từ 67",
  column(74) + " quán nhậu đà lạt về đêm trang 8, đo 03/01 ▼ từ 70",
  column("–") + " quán nhậu ngon đà lạt ngoài 10 trang, đo 31/12",
  column("–") + " quán nhậu bình dân đà lạt ngoài 10 trang, đo 01/01",
  column("–") + " quán nhậu có nhạc sống đà lạt ngoài 10 trang, đo 04/01",
].join("\n");
const serperCompetitors = [
  "",
  "**Ai đang chiếm trang 1**",
  "facebook.com 10/10 từ, pasgo.vn 5/10, tiktok.com 5/10",
];

const serper = [
  "05/01/2027: có The Hot ở 3/10 từ",
  "",
  column(1) + " beer garden đà lạt",
  column(1) + " da lat beer garden ▲ hôm qua chưa có",
  column(7) + " thực đơn quán nhậu đà lạt ▲ hôm qua 9",
  column("–") + " quán nhậu chill đà lạt ▼ hôm qua 7",
  "Không có ở trang 1: 6 từ còn lại",
  ...serperCompetitors,
].join("\n");
const chromeCard = { title: chromeTitle, color: 4359668, description: chrome };
const googleCard = { title: googleTitle, color: 3908957, description: google };
const serperCard = { title: serperTitle, color: 16098851, description: serper, footer: { text: "Còn 2.222 credit" } };

it("matches the approved three cards, counts domains after the first five results and saves the group-readable snapshot", () => {
  const result = run("full");
  expect(result.status).toBe(0);
  expect(result.requests).toEqual([...googleRequests, "search", "account"]);
  expect(result.embeds).toEqual([chromeCard, serperCard, googleCard]);
  expect(statSync(result.pageFile).mode & 0o777).toBe(0o660);
  expect(JSON.parse(readFileSync(result.pageFile, "utf8"))).toEqual({
    date: reportDate,
    lines: Object.fromEntries(targets.map((query, index) => [query, index === 6 ? 7 : index === 7 || index === 9 ? 1 : null])),
  });
});

it.each([
  ["serper-two", 2, [
    column(1) + " beer garden đà lạt",
    column(1) + " da lat beer garden ▲ hôm qua chưa có",
    "Không có ở trang 1: 8 từ còn lại",
  ]],
  ["serper-none", 0, ["Không có ở trang 1: cả 10 từ"]],
  ["serper-all", 10, targets.map(query => {
    const transition = query === targets[3] ? " ▲ hôm qua 7" :
      query === targets[6] ? " ▲ hôm qua 9" :
      query === targets[9] ? " ▲ hôm qua chưa có" : "";
    return column(1) + " " + query + transition;
  })],
] as const)("only lists page-one ranks and recent drops for %s", (fixture, count, rows) => {
  const result = run(fixture);
  expect(result.status).toBe(0);
  expect(result.embeds).toEqual([chromeCard, {
    ...serperCard,
    description: [
      "05/01/2027: có The Hot ở " + count + "/10 từ",
      "",
      ...rows,
      ...serperCompetitors,
    ].join("\n"),
  }, googleCard]);
  expect(JSON.parse(readFileSync(result.pageFile, "utf8"))).toEqual({
    date: reportDate,
    lines: Object.fromEntries(targets.map((query, index) => [
      query, count === 10 || (count === 2 && (index === 7 || index === 9)) ? 1 : null,
    ])),
  });
});

it("uses the earlier date for each Serper transition when the snapshot is older", () => {
  const result = run("full", serperKey, "old");
  expect(result.status).toBe(0);
  expect(result.embeds[1].description).toBe(serper.replaceAll("hôm qua", "02/01"));
});

it("shows a decline within page one, and dates Chrome page-one ranks measured before today", () => {
  expect(run("serper-down").embeds[1].description).toContain("thực đơn quán nhậu đà lạt ▼ hôm qua 5");
  expect(run("chrome-old-page1").embeds[0].description).toContain("beer garden đà lạt trang 1, đo 04/01");
});

it("lists an unmeasured keyword after all measured ones, including those outside ten pages", () => {
  const result = run("chrome-partial");
  expect(result.status).toBe(0);
  const lines = result.embeds[0].description.split("\n");
  expect(lines.slice(-2)).toEqual([
    column("–") + " quán nhậu có nhạc sống đà lạt ngoài 10 trang, đo 04/01",
    column("–") + " da lat beer garden chưa đo",
  ]);
});

it("omits the Serper card and leaves the snapshot intact without a key", () => {
  const result = run("full", "");
  expect(result.status).toBe(0);
  expect(result.requests).toEqual(googleRequests);
  expect(result.embeds).toEqual([chromeCard, googleCard]);
  expect(readFileSync(result.pageFile, "utf8")).toBe(result.oldPage);
});

it("reports zero impressions without treating an empty Google result as an error", () => {
  const result = run("empty", "");
  expect(result.status).toBe(0);
  expect(result.embeds).toEqual([chromeCard, { ...googleCard, description: "Theo Google Search Console\n\n10 từ còn lại: chưa hiển thị lần nào" }]);
});

it.each([
  ["google-403", "Google trả HTTP 403"],
  ["google-token", "không lấy được token Google"],
  ["google-json", "dữ liệu báo cáo không hợp lệ"],
  ["google-shape", "dữ liệu báo cáo không hợp lệ"],
  ["google-nul", "dữ liệu báo cáo không hợp lệ"],
])("keeps Chrome and Serper complete when Google fails with %s", (fixture, reason) => {
  const result = run(fixture);
  expect(result.status).toBe(1);
  expect(result.embeds).toEqual([chromeCard, serperCard, {
    ...googleCard, description: "Không lấy được số từ khoá: " + reason,
  }]);
  expect(result.requests.slice(-2)).toEqual(["search", "account"]);
  expect(JSON.parse(readFileSync(result.pageFile, "utf8")).date).toBe(reportDate);
});

it.each([
  ["serper-403", "Serper trả HTTP 403"],
  ["serper-short", "Serper trả số kết quả không khớp số từ khoá"],
  ["serper-json", "Serper trả kết quả không hợp lệ"],
])("uses an error-only Serper card and avoids a second search on %s", (fixture, reason) => {
  const result = run(fixture);
  expect(result.status).toBe(1);
  expect(result.requests).toEqual([...googleRequests, "search"]);
  expect(result.embeds).toEqual([chromeCard, {
    title: serperTitle, color: 16098851, description: "Không xem được trang 1 Google: " + reason,
  }, googleCard]);
  expect(readFileSync(result.pageFile, "utf8")).toBe(result.oldPage);
});

it("uses an error-only card when the balance fails and preserves the successful search snapshot", () => {
  const result = run("account-403");
  expect(result.status).toBe(1);
  expect(result.requests).toEqual([...googleRequests, "search", "account"]);
  expect(result.embeds[1]).toEqual({
    title: serperTitle, color: 16098851, description: "Không xem được trang 1 Google: Serper trả HTTP 403",
  });
  expect(JSON.parse(readFileSync(result.pageFile, "utf8")).date).toBe(reportDate);
});

it("preserves the Chrome card alongside two source failures", () => {
  const result = run("errors");
  expect(result.status).toBe(1);
  expect(result.embeds).toEqual([chromeCard, {
    title: serperTitle, color: 16098851, description: "Không xem được trang 1 Google: Serper trả HTTP 403",
  }, { ...googleCard, description: "Không lấy được số từ khoá: Google trả HTTP 403" }]);
});

it.each([
  ["no-key", "thiếu khóa Google hoặc khóa không hợp lệ"],
  ["no-python", "thiếu Python 3"],
])("sends one valid JSON error before entering Python for %s", (fixture, reason) => {
  const result = run(fixture);
  expect(result.status).toBe(1);
  expect(result.requests).toEqual([]);
  expect(result.embeds).toEqual([{ ...googleCard, description: "Không lấy được số từ khoá: " + reason }]);
});

it.each([
  ["absent", "thư mục trạng thái", false, false],
  ["missing", "ranks.json, page1.json", false, false],
  ["bad-ranks", "ranks.json", false, true],
  ["bad-page1", "page1.json", true, false],
] as const)("keeps unrelated cards usable when state is %s", (state, warning, showRanks, showHistory) => {
  const result = run("full", serperKey, state);
  expect(result.status).toBe(0);
  if (showRanks) {
    expect(result.embeds[0]).toEqual(chromeCard);
  } else {
    expect(result.embeds[0].description.split("\n").slice(2)).toEqual(targets.map(query => column("–") + " " + query + " chưa đo"));
  }
  expect(result.embeds[1].description.includes("hôm qua")).toBe(showHistory);
  expect(result.stderr).toBe("Cảnh báo trạng thái từ khoá: " + warning + "\n");
  expect(JSON.parse(readFileSync(result.pageFile, "utf8")).date).toBe(state === "absent" ? "2027-01-04" : reportDate);
});

it("shortens long external text within both Discord limits and preserves all totals", () => {
  const result = run("long");
  expect(result.status).toBe(0);
  expect(result.stdout.length).toBeLessThan(6000);
  expect(result.embeds.every(embed => embed.description.length < 4096)).toBe(true);
  expect(result.embeds[2].description.match(/100 lần hiển thị/g)).toHaveLength(10);
  expect(result.embeds[2].description.match(/\(200\)/g)).toHaveLength(5);
});

it("escapes Markdown and redacts credentials reflected in valid query rows", () => {
  expect(run("markdown").embeds[2].description).toContain("\\*bia\\* \\_đà lạt\\_ (2.500)");
  const result = run("reflected");
  expect(result.status).toBe(0);
  expect(result.embeds[2].description).toContain("… … (2.500)");
});

it("keeps the report and cleans the temporary file when the snapshot cannot be replaced", () => {
  const result = run("full", serperKey, "blocked-save");
  expect(result.status).toBe(0);
  expect(result.stderr).toBe("Cảnh báo trạng thái từ khoá: page1.json, ghi page1.json\n");
  expect(result.embeds[0]).toEqual(chromeCard);
  expect(readdirSync(result.stateDir).sort()).toEqual(["page1.json", "ranks.json", "trace"]);
});
