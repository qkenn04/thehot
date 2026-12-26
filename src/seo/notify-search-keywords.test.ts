import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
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
    Asia/Ho_Chi_Minh) printf '2026-12-26\\n' ;;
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
const [tracked, , , low, , , menu, beer, , english] = JSON.parse(targetsJson);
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
  send({ access_token: token });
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
  if (fixture === "google-403") {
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
      row([tracked.toUpperCase().normalize("NFD")], 40, 1, 80.5),
      row([beer], 120, 9, 6),
      row([low], 9, 0, 17),
      row([tracked + " thêm"], 15, 1, 4),
      row(["*bia* _đà lạt_"], 2312, 100, 2),
      row([token + " " + serperKey], fixture === "reflected" ? 2500 : 3, 0, 2),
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
      send({ balance: 2312 });
    }
  } else {
    appendFileSync(trace, "search\n");
    assert.deepEqual(payload, targets.map(q => ({ q, gl: "vn", hl: "vi", location: "Vietnam", page: 1 })));
    if (fixture === "serper-403") {
      process.stderr.write(serperKey);
      send({ message: serperKey }, 403);
    } else if (fixture === "serper-short") {
      send([{ organic: [], credits: 1 }]);
    } else if (fixture === "serper-json") {
      process.stdout.write(serperKey + "\n200");
    } else {
      send(payload.map(({ q }) => ({
        credits: 1,
        organic: fixture === "all-on"
          ? links("thehot.vn")
          : fixture === "all-off"
            ? links("nothehot.vn")
            : fixture === "long"
              ? links(...Array.from({ length: 5 }, (_, i) => i + "d".repeat(60) + "." + "a".repeat(60) + ".test"))
              : q === tracked
                ? links("www.pasgo.vn", "pasgo.vn", "facebook.com", "agotourist.com", "sixth.test")
                : q === beer || q === english
                  ? links("events.thehot.vn", "nothehot.vn")
                  : q === menu
                    ? links("nothehot.vn", "a.test", "b.test", "c.test", "d.test", "e.test", "thehot.vn")
                    : links("nothehot.vn"),
      })));
    }
  }
} else {
  process.exit(2);
}
`, { mode: 0o700 });
});

afterAll(() => rmSync(fixtureDir, { recursive: true, force: true }));

const reportDate = "2026-12-26";
const previousLines = { [targets[3]]: 9, [targets[6]]: 9, [targets[7]]: 1, [targets[9]]: null };
const ranks = {
  [targets[0]]: { rank: 67, page: 8, path: "/blog/chill-beer-garden-dalat", measuredAt: reportDate },
  [targets[8]]: { rank: null, page: null, path: null, measuredAt: "2026-12-27" },
};
const ranksJson = JSON.stringify(ranks);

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
  const oldPage = JSON.stringify({ date: state === "old" ? "2026-12-24" : "2026-12-25", lines: previousLines });
  if (state !== "missing") {
    writeFileSync(rankFile, state === "bad-ranks" ? "{ broken" : ranksJson);
    if (state === "blocked-save") {
      mkdirSync(pageFile);
    } else {
      writeFileSync(pageFile, state === "bad-page1" ? '{"date":"2026-12-99","lines":{}}' : oldPage);
    }
  }
  const result = spawnSync("bash", ["ci/notify-search.sh", "keywords", "https://thehot.vn"], {
    encoding: "utf8",
    timeout: 8000,
    env: {
      ...process.env,
      PATH: fixtureDir + delimiter + process.env.PATH,
      GSC_SITE: "",
      GSC_KEY_FILE: join(fixtureDir, "account.json"),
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
  if (state === "valid" || state === "old" || state === "absent") {
    expect(readFileSync(rankFile, "utf8")).toBe(ranksJson);
    expect(result.stderr).toBe(state === "absent" ? "Cảnh báo trạng thái từ khoá: thư mục trạng thái\n" : "");
  }
  return { ...result, stateDir, pageFile, oldPage, requests: readFileSync(trace, "utf8").trim().split("\n") };
}

const googleRequests = ["token", "current query", "previous query", "current query,page"];
const title = "Từ khoá Google của The Hot, 26/12/2026";
const googleTitle = "**Khách thật thấy The Hot, 28 ngày qua**";
const google = [
  googleTitle,
  "beer garden đà lạt: vị trí 6 (trước 7), 120 lần hiển thị, 9 lượt bấm",
  "quán nhậu đà lạt: vị trí 81 (trước 94), 40 lần hiển thị, 1 lượt bấm",
  "quán nhậu chill đà lạt: vị trí 17, 9 lần hiển thị, 0 lượt bấm (ít dữ liệu)",
  "7 từ còn lại: chưa hiển thị lần nào",
].join("\n");
const top = [
  "**Khách đang tìm thấy The Hot qua**",
  "\\*bia\\* \\_đà lạt\\_ (2.312 lần hiển thị)",
  "beer garden đà lạt (120)",
  "QUÁN NHẬU ĐÀ LẠT".normalize("NFD") + " (40)",
  "quán nhậu đà lạt thêm (15)",
  "quán nhậu chill đà lạt (9)",
].join("\n");
const firstPage = [
  "**Đang ở trang 1 (3 từ)**",
  "beer garden đà lạt: dòng 1",
  "da lat beer garden: dòng 1 (hôm qua chưa ở trang 1)",
  "thực đơn quán nhậu đà lạt: dòng 7 (hôm qua dòng 9)",
].join("\n");
const outside = [
  "**Chưa ở trang 1 (7 từ), ai đang đứng đó**",
  "quán nhậu đà lạt: hạng 67, trang 8 (đo 26/12). Trang 1: pasgo.vn, facebook.com, agotourist.com",
  "quán bia đà lạt: ngoài 10 trang (đo 27/12). Trang 1: nothehot.vn",
  "quán nhậu ngon đà lạt: nothehot.vn",
  "quán nhậu đà lạt về đêm: nothehot.vn",
  "quán nhậu chill đà lạt: nothehot.vn (hôm qua dòng 9)",
  "quán nhậu bình dân đà lạt: nothehot.vn",
  "quán nhậu có nhạc sống đà lạt: nothehot.vn",
].join("\n");
const credit = "Serper còn 2.312 credit";
const message = (...sections: string[]) => sections.join("\n\n") + "\n";
const sample = message(title, firstPage, outside, google, top, credit);

it("reports all three sources and writes the complete current first-page state", () => {
  const result = run("full");
  expect(result.status).toBe(0);
  expect(result.requests).toEqual([...googleRequests, "search", "account"]);
  expect(result.stdout).toBe(sample);
  expect(statSync(result.pageFile).mode & 0o777).toBe(0o660);
  expect(JSON.parse(readFileSync(result.pageFile, "utf8"))).toEqual({
    date: reportDate,
    lines: Object.fromEntries(targets.map((query, index) => [query, index === 6 ? 7 : index >= 7 && index !== 8 ? 1 : null])),
  });
});

it("shows the date of changes when the state does not come from yesterday", () => {
  const result = run("full", serperKey, "old");
  expect(result.status).toBe(0);
  expect(result.stdout).toBe(sample.replaceAll("hôm qua", "24/12"));
});

it("skips Serper and leaves the last successful snapshot intact when the key is empty", () => {
  const result = run("full", "");
  expect(result.status).toBe(0);
  expect(result.requests).toEqual(googleRequests);
  expect(result.stdout).toBe(message(title, google, top));
  expect(readFileSync(result.pageFile, "utf8")).toBe(result.oldPage);
});

it("reports missing impressions when Google omits or empties rows", () => {
  const result = run("empty", "");
  expect(result.status).toBe(0);
  expect(result.requests).toEqual(googleRequests);
  expect(result.stdout).toBe(message(title, googleTitle + "\n10 từ còn lại: chưa hiển thị lần nào"));
});

it.each([
  ["google-403", "Google trả HTTP 403"],
  ["google-json", "dữ liệu báo cáo không hợp lệ"],
  ["google-shape", "dữ liệu báo cáo không hợp lệ"],
  ["google-nul", "dữ liệu báo cáo không hợp lệ"],
])("keeps Google failures on one line for %s", (fixture, reason) => {
  const result = run(fixture);
  expect(result.status).toBe(1);
  expect(result.stdout).toBe(`Không lấy được số từ khoá: ${reason}\n`);
  expect(result.requests).not.toContain("search");
  expect(readFileSync(result.pageFile, "utf8")).toBe(result.oldPage);
});

it.each([
  ["serper-403", "Serper trả HTTP 403"],
  ["serper-short", "Serper trả số kết quả không khớp số từ khoá"],
  ["serper-json", "Serper trả kết quả không hợp lệ"],
])("uses one search error line and does not retry on %s", (fixture, reason) => {
  const result = run(fixture);
  expect(result.status).toBe(1);
  expect(result.requests).toEqual([...googleRequests, "search"]);
  expect(result.stdout).toBe(message(title, `Không xem được trang 1 Google: ${reason}`, google, top));
  expect(readFileSync(result.pageFile, "utf8")).toBe(result.oldPage);
});

it("keeps first-page results and saves the snapshot if checking the balance fails", () => {
  const result = run("account-403");
  expect(result.status).toBe(1);
  expect(result.requests).toEqual([...googleRequests, "search", "account"]);
  expect(result.stdout).toBe(message(title, firstPage, outside, google, top, "Không xem được trang 1 Google: Serper trả HTTP 403"));
  expect(JSON.parse(readFileSync(result.pageFile, "utf8")).date).toBe(reportDate);
});

it.each([
  ["absent", "thư mục trạng thái", false, false],
  ["missing", "ranks.json, page1.json", false, false],
  ["bad-ranks", "ranks.json", false, true],
  ["bad-page1", "page1.json", true, false],
] as const)("keeps the unrelated sections when state is %s", (state, warning, showRanks, showHistory) => {
  const result = run("full", serperKey, state);
  expect(result.status).toBe(0);
  expect(result.stdout.includes("hạng 67")).toBe(showRanks);
  expect(result.stdout.includes("hôm qua")).toBe(showHistory);
  expect(result.stderr).toBe(`Cảnh báo trạng thái từ khoá: ${warning}\n`);
  const saved = readFileSync(result.pageFile, "utf8");
  expect(JSON.parse(saved).date).toBe(state === "absent" ? "2026-12-25" : reportDate);
});

it.each([
  ["all-on", "Đang ở trang 1 (10 từ)", "Chưa ở trang 1"],
  ["all-off", "Chưa ở trang 1 (10 từ)", "Đang ở trang 1"],
])("omits empty Serper groups for %s", (fixture, present, absent) => {
  const result = run(fixture);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain(present);
  expect(result.stdout).not.toContain(absent);
});

it("shortens external text to fit Discord while preserving all the totals", () => {
  const result = run("long");
  expect(result.status).toBe(0);
  expect(result.stdout.length).toBeLessThan(4000);
  expect(result.stdout.match(/100 lần hiển thị/g)).toHaveLength(10);
  expect(result.stdout.match(/\(200(?: lần hiển thị)?\)/g)).toHaveLength(5);
  expect(result.stdout).toContain(credit);
});

it("redacts credentials reflected in a valid query row", () => {
  const result = run("reflected");
  expect(result.status).toBe(0);
  expect(result.stdout).toContain("… … (2.500 lần hiển thị)");
});

it("keeps the report and cleans its temporary file if the snapshot cannot be replaced", () => {
  const result = run("full", serperKey, "blocked-save");
  expect(result.status).toBe(0);
  expect(result.stderr).toBe("Cảnh báo trạng thái từ khoá: page1.json, ghi page1.json\n");
  expect(result.stdout).toContain("hạng 67");
  expect(readdirSync(result.stateDir).sort()).toEqual(["page1.json", "ranks.json", "trace"]);
});
