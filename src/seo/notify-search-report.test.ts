import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, delimiter } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

let fixtureDir: string;

beforeAll(() => {
  fixtureDir = mkdtempSync(join(tmpdir(), "notify-search-report-"));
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
  writeFileSync(join(fixtureDir, "curl"), String.raw`#!/bin/bash
for arg in "$@"; do
  case "$arg" in
    https://example.test/sitemap.xml)
      [[ $REPORT_FIXTURE != sitemap-error ]] || exit 22
      printf '%s' '<urlset><url><loc>https://example.test</loc><image:image><image:loc>https://example.test/photo.jpg</image:loc></image:image></url>'
      for path in /events /en/reservation /en /about /beer-garden /en/menu/list; do
        printf '<url><loc>https://example.test%s</loc></url>' "$path"
      done
      printf '</urlset>'
      exit
      ;;
    https://oauth2.googleapis.com/token)
      cat >/dev/null
      if [[ $REPORT_FIXTURE == token-error ]]; then
        printf '{"error_description":"private fixture detail"}\n403'
      else
        printf '{"access_token":"fixture-token"}\n200'
      fi
      exit
      ;;
  esac
done

verdict=PASS
coverage='Submitted and indexed'
while (( $# )); do
  case "$1" in
    -X) [[ $2 == POST ]] || exit 2 ;;
    --data-binary) url=$(jq -er .inspectionUrl <<<"$2") || exit 2 ;;
    https://searchconsole.googleapis.com/v1/urlInspection/index:inspect) inspection=1 ;;
  esac
  shift
done
[[ $inspection == 1 ]] || exit 2
IFS= read -r auth
[[ $auth == 'header = "Authorization: Bearer fixture-token"' ]] || exit 2
case "$url" in
  https://example.test | https://example.test/en | https://example.test/about) ;;
  https://example.test/events)
    [[ $REPORT_FIXTURE != partial ]] || { verdict=NEUTRAL; coverage='URL is unknown to Google'; }
    ;;
  https://example.test/en/reservation)
    case "$REPORT_FIXTURE" in
      page-error) printf '{"error":{"message":"private fixture detail"}}\n503'; exit ;;
      missing-verdict) printf '{"inspectionResult":{}}\n200'; exit ;;
      missing-coverage) printf '{"inspectionResult":{"indexStatusResult":{"verdict":"NEUTRAL"}}}\n200'; exit ;;
      multiple-json) printf '{} '; verdict=PASS ;;
      unknown-verdict) verdict=VERDICT_UNSPECIFIED ;;
      partial) verdict=FAIL; coverage='Discovered - currently not indexed' ;;
    esac
    ;;
  https://example.test/beer-garden)
    [[ $REPORT_FIXTURE != partial ]] || { verdict=NEUTRAL; coverage='Crawled - currently not indexed'; }
    ;;
  https://example.test/en/menu/list)
    [[ $REPORT_FIXTURE != partial ]] || { verdict=FAIL; coverage='Blocked by robots.txt'; }
    ;;
  *) exit 2 ;;
esac
printf '{"inspectionResult":{"indexStatusResult":{"verdict":"%s","coverageState":"%s"}}}\n200' "$verdict" "$coverage"
`, { mode: 0o700 });
});

afterAll(() => rmSync(fixtureDir, { recursive: true, force: true }));

function run(fixture: string, withKey = true, fromStdin = false, mode = "report", before = "") {
  const script = "ci/notify-search.sh";
  return spawnSync("bash", [...(fromStdin ? ["-s", "--"] : [script]), mode, "https://example.test"], {
    encoding: "utf8",
    input: fromStdin ? readFileSync(script, "utf8") : undefined,
    cwd: fromStdin ? fixtureDir : undefined,
    timeout: 5000,
    env: {
      ...process.env,
      PATH: fixtureDir + delimiter + process.env.PATH,
      GSC_KEY_FILE: withKey ? join(fixtureDir, "account.json") : "",
      REPORT_FIXTURE: fixture,
      SITEMAP_BEFORE: before,
      EXPECTED_LASTMOD: "",
      GSC_SITE: "",
      DRY_RUN: "",
    },
  });
}

const allIndexed = [
  "Google đã index 7/7 trang",
  "Đã index (7):",
  "Tiếng Việt (4): /, /events, /about, /beer-garden",
  "Tiếng Anh (3): /en/reservation, /en, /en/menu/list",
].join("\n") + "\n";

it.each([
  ["all", allIndexed],
  ["partial", [
    "Google đã index 3/7 trang",
    "Chưa index (4):",
    "- /events: Google chưa biết trang này",
    "- /en/reservation: Google biết nhưng chưa ghé",
    "- /beer-garden: Google đã ghé nhưng chưa đưa vào",
    "- /en/menu/list: Blocked by robots.txt",
    "Đã index (3):",
    "Tiếng Việt (2): /, /about",
    "Tiếng Anh (1): /en",
  ].join("\n") + "\n"],
])("reports the sitemap results for %s", (fixture, message) => {
  const result = run(fixture);
  expect(result.stdout).toBe(message);
  expect(result.status).toBe(0);
});

it("reports when Bash reads the script from stdin outside the checkout", () => {
  const result = run("all", true, true);
  expect(result.stdout).toBe(allIndexed);
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
});

it.each([
  ["page-error", "Google trả HTTP 503", true],
  ["missing-verdict", "Google trả kết quả kiểm tra không hợp lệ", true],
  ["missing-coverage", "Google trả kết quả kiểm tra không hợp lệ", true],
  ["multiple-json", "Google trả kết quả kiểm tra không hợp lệ", true],
  ["unknown-verdict", "Google trả kết quả kiểm tra không hợp lệ", true],
  ["token-error", "không lấy được token Google", true],
  ["sitemap-error", "không đọc được sitemap", true],
  ["missing-key", "thiếu khóa Google hoặc khóa không hợp lệ", false],
])("reports failure for %s without a partial count", (fixture, reason, withKey) => {
  const result = run(fixture, withKey);
  expect(result.stdout).toBe("Không kiểm tra được Google: " + reason + "\n");
  expect(result.status).toBe(1);
  expect(result.stderr).not.toContain("private fixture detail");
});

it("keeps snapshot JSON and skips notifications when the live sitemap is unchanged", () => {
  const result = run("all", true, false, "snapshot");
  const paths = ["", "/events", "/en/reservation", "/en", "/about", "/beer-garden", "/en/menu/list"];
  const urls = Object.fromEntries(paths.map(path => ["https://example.test" + path, ""]));
  expect(result.status).toBe(0);
  expect(result.stdout).toBe(JSON.stringify(urls) + "\n");
  const notification = run("all", true, false, "notify", result.stdout);
  expect(notification.status).toBe(0);
  expect(notification.stdout).toBe("");
  expect(notification.stderr).toBe(
    "notify-search: not checking that the live sitemap is this build's (EXPECTED_LASTMOD is empty).\n"
    + "notify-search: no page changed (7 pages, same <lastmod> as before the deploy); nothing to send.\n",
  );
});

it("keeps the status table for sitemap URLs", () => {
  const result = run("all", true, false, "status");
  const tableRow = (url: string, verdict: string, coverage: string, crawl: string, canonical: string) =>
    [url.padEnd(30), verdict.padEnd(8), coverage.padEnd(36), crawl.padEnd(26), canonical].join(" ");
  const paths = ["", "/about", "/beer-garden", "/en", "/en/menu/list", "/en/reservation", "/events"];
  expect(result.status).toBe(0);
  expect(result.stdout).toBe([
    tableRow("URL", "VERDICT", "COVERAGE", "LAST_CRAWL", "GOOGLE_CANONICAL"),
    ...paths.map(path => tableRow("https://example.test" + path, "PASS", "Submitted and indexed", "-", "-")),
    "",
  ].join("\n"));
});
