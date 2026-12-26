import json
import math
import os
import re
import subprocess
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile
from unicodedata import normalize
from urllib.parse import urlsplit


CHROME = ("Bảng 1: Hạng đo bằng Chrome", 4359668)
SERPER = ("Bảng 2: Trang 1 Google theo Serper", 16098851)
GOOGLE = ("Khách thật, 28 ngày qua", 3908957)


def card(kind, description):
    title, color = kind
    return {"title": title, "color": color, "description": description}


def error_card(kind, prefix, reason):
    return card(kind, f"{prefix}: {reason}")


def payload(cards):
    return json.dumps({"embeds": cards}, ensure_ascii=False, separators=(",", ":"))


def unexpected_error(*_):
    print(payload([error_card(GOOGLE, "Không lấy được số từ khoá", "lỗi khi tạo báo cáo")]))


def invalid_json(_):
    raise ValueError


def load_json(data):
    return json.loads(data, parse_constant=invalid_json)


def google_rows(data, dimensions):
    result = load_json(data)
    if not isinstance(result, dict) or "error" in result:
        raise ValueError
    rows = result.get("rows", [])
    if not isinstance(rows, list):
        raise ValueError
    for row in rows:
        keys = row["keys"]
        if (not isinstance(keys, list) or len(keys) != dimensions
                or not all(isinstance(key, str) and key for key in keys)):
            raise ValueError
        for metric in ("position", "impressions", "clicks"):
            value = row[metric]
            if type(value) not in (int, float) or not 0 <= value < 2**63:
                raise ValueError
    return rows


def query_key(query):
    return normalize("NFC", query.lower())


def by_query(rows):
    queries = {}
    for row in rows:
        impressions = row["impressions"]
        if not impressions:
            continue
        query = row["keys"][0]
        total = queries.setdefault(query_key(query), [query, 0, 0, 0])
        total[1] += impressions
        total[2] += row["clicks"]
        total[3] += row["position"] * impressions
    return queries


def number(value):
    rounded = value if type(value) is int else math.floor(value + 0.5)
    return f"{rounded:,}".replace(",", ".")


def visible(text, width, secrets):
    text = text.encode("utf-8", "replace").decode("utf-8")
    for secret in secrets:
        if secret:
            text = text.replace(secret, "…")
    text = " ".join(text.split())
    encoded = text.encode("utf-16-le")
    if width and len(encoded) > width * 2:
        return encoded[:(width - 1) * 2].decode("utf-16-le", "ignore") + "…"
    return text


def markdown(text, width, secrets):
    text = visible(text, width, secrets).replace("@", "@\u200b")
    return re.sub(r"([\\`*_~|\[\]()<>#])", r"\\\1", text)


def serper_api(serper_key, path, payload=None):
    args = ["curl", "-q", "-sS", "--max-time", "30", "-K", "-", "-w", "\n%{http_code}"]
    if payload is not None:
        args += ["-H", "Content-Type: application/json", "--data-binary", json.dumps(payload)]
    header = json.dumps(f"X-API-KEY: {serper_key}")
    try:
        response = subprocess.run(
            [*args, f"https://google.serper.dev/{path}"],
            input=f"header = {header}\n", capture_output=True, encoding="utf-8", check=True,
        ).stdout
    except (OSError, UnicodeError, subprocess.CalledProcessError):
        raise ValueError("không kết nối được Serper") from None
    body, _, code = response.rpartition("\n")
    if code != "200":
        if re.fullmatch(r"[1-5][0-9]{2}", code):
            raise ValueError(f"Serper trả HTTP {code}")
        raise ValueError("Serper trả mã HTTP không hợp lệ")
    try:
        return load_json(body)
    except (ValueError, RecursionError):
        raise ValueError("Serper trả kết quả không hợp lệ") from None


def first_page(result):
    domains = set()
    rank = None
    organic = result["organic"]
    if not isinstance(organic, list):
        raise TypeError
    for position, entry in enumerate(organic, 1):
        url = urlsplit(entry["link"])
        if url.scheme not in ("http", "https") or not url.hostname:
            raise ValueError
        domain = url.hostname.rstrip(".").removeprefix("www.")
        if domain == "thehot.vn" or domain.endswith(".thehot.vn"):
            if rank is None:
                rank = position
        else:
            domains.add(domain)
    return rank, domains


def search_pages(serper_key, targets):
    results = serper_api(serper_key, "search", [
        {"q": query, "gl": "vn", "hl": "vi", "location": "Vietnam", "page": 1}
        for query in targets
    ])
    if not isinstance(results, list) or len(results) != len(targets):
        raise ValueError("Serper trả số kết quả không khớp số từ khoá")
    try:
        return dict(zip(targets, map(first_page, results)))
    except (KeyError, TypeError, ValueError, AttributeError):
        raise ValueError("Serper trả kết quả không hợp lệ") from None



def read_state(state_dir, filename, parse, warnings):
    try:
        return parse(load_json((state_dir / filename).read_bytes()))
    except (OSError, KeyError, TypeError, ValueError, RecursionError):
        warnings.append(filename)
        return {}


def positive_int(value):
    return type(value) is int and 0 < value < 2**63


def parse_day(value):
    day = date.fromisoformat(value)
    if day.isoformat() != value:
        raise ValueError
    return day


def parse_ranks(data):
    if not isinstance(data, dict):
        raise ValueError
    for entry in data.values():
        rank, page, path = (entry[field] for field in ("rank", "page", "path"))
        if (rank, page, path) != (None, None, None) and not (
            positive_int(rank) and positive_int(page) and page <= 10
            and isinstance(path, str) and path.startswith("/")
        ):
            raise ValueError
        previous_rank = entry.get("previousRank")
        if previous_rank is not None and not positive_int(previous_rank):
            raise ValueError
        parse_day(entry["measuredAt"])
    return data


def parse_page1(data):
    lines = data["lines"]
    parse_day(data["date"])
    if not isinstance(lines, dict) or not all(
        line is None or positive_int(line) for line in lines.values()
    ):
        raise ValueError
    return data


def save_page1(state_dir, today, search, warnings):
    temporary_path = None
    try:
        with NamedTemporaryFile(mode="w", dir=state_dir, encoding="utf-8", delete=False) as temporary:
            temporary_path = Path(temporary.name)
            json.dump(
                {"date": today.isoformat(), "lines": {query: rank for query, (rank, _) in search.items()}},
                temporary, ensure_ascii=False,
            )
        temporary_path.chmod(0o660)
        temporary_path.replace(state_dir / "page1.json")
    except OSError:
        warnings.append("ghi page1.json")
        if temporary_path is not None:
            try:
                temporary_path.unlink(missing_ok=True)
            except OSError:
                pass



def rank_column(rank):
    value = "–" if rank is None else str(rank)
    return value.rjust(3, " ")


def ranked_line(query, rank, details=""):
    suffix = f" {details}" if details else ""
    return f"`{rank_column(rank)}` {query}{suffix}"


def movement(rank, previous):
    return "▲" if rank is not None and (previous is None or rank < previous) else "▼"


def rank_order(rank):
    return (rank is None, rank or 0)


def chrome_card(targets, ranks, today):
    def order(query):
        return (query not in ranks, *rank_order(ranks.get(query, {}).get("rank")))

    lines = [f"Sáng {today:%d/%m/%Y}, tắt cá nhân hoá", ""]
    for query in sorted(targets, key=order):
        entry = ranks.get(query)
        if entry is None:
            lines.append(ranked_line(query, None, "chưa đo"))
            continue
        rank, page = entry["rank"], entry["page"]
        measured = parse_day(entry["measuredAt"])
        details = f"trang {page}" if rank is not None else "ngoài 10 trang"
        if measured != today or page != 1:
            details += f", đo {measured:%d/%m}"
        previous = entry.get("previousRank")
        if previous is not None and previous != rank:
            details += f" {movement(rank, previous)} từ {number(previous)}"
        lines.append(ranked_line(query, rank, details))
    return card(CHROME, "\n".join(lines))


def page_history(page1, today, query, rank):
    old_lines = page1.get("lines", {})
    if query not in old_lines or old_lines[query] == rank:
        return ""
    previous = old_lines[query]
    old_day = parse_day(page1["date"])
    day = "hôm qua" if old_day == today - timedelta(days=1) else old_day.strftime("%d/%m")
    previous_line = "chưa có" if previous is None else number(previous)
    return f"{movement(rank, previous)} {day} {previous_line}"


def serper_card(search, page1, today, balance, width, secrets):
    count = sum(rank is not None for rank, _ in search.values())
    lines = [f"{today:%d/%m/%Y}: có The Hot ở {count}/{len(search)} từ", ""]
    remaining = 0
    for query, (rank, _) in sorted(search.items(), key=lambda entry: rank_order(entry[1][0])):
        history = page_history(page1, today, query, rank)
        if rank is None and not history:
            remaining += 1
        else:
            lines.append(ranked_line(query, rank, history))
    if remaining:
        summary = f"cả {remaining} từ" if remaining == len(search) else f"{remaining} từ còn lại"
        lines.append(f"Không có ở trang 1: {summary}")

    appearances = Counter()
    for _, domains in search.values():
        appearances.update(domains)
    top = sorted(appearances.items(), key=lambda entry: (-entry[1], entry[0]))[:3]
    if top:
        competitors = []
        for index, (domain, count) in enumerate(top):
            unit = " từ" if index == 0 else ""
            competitors.append(f"{markdown(domain, width, secrets)} {count}/{len(search)}{unit}")
        lines.extend(("", "**Ai đang chiếm trang 1**", ", ".join(competitors)))
    return {**card(SERPER, "\n".join(lines)), "footer": {"text": f"Còn {number(balance)} credit"}}


def google_card(targets, current, width, secrets):
    lines = ["Theo Google Search Console", ""]
    visible_targets = sorted(
        (query for query in targets if query_key(query) in current),
        key=lambda query: -current[query_key(query)][1],
    )
    for query in visible_targets:
        _, impressions, clicks, positions = current[query_key(query)]
        position = number(positions / impressions)
        suffix = " (ít dữ liệu)" if impressions < 10 else ""
        lines.append(f"{query}: vị trí {position}, {number(impressions)} lần hiển thị, {number(clicks)} lượt bấm{suffix}")
    if unseen := len(targets) - len(visible_targets):
        lines.append(f"{unseen} từ còn lại: chưa hiển thị lần nào")

    if current:
        top = sorted(current.values(), key=lambda row: -row[1])[:5]
        phrases = [f"{markdown(query, width, secrets)} ({number(impressions)})" for query, impressions, _, _ in top]
        lines.extend(("", "**Khách đang tìm thấy The Hot qua**", ", ".join(phrases)))
    return card(GOOGLE, "\n".join(lines))


def text_length(text):
    return len(text.encode("utf-16-le")) // 2


def main():
    today = parse_day(sys.argv[1])
    token, google_failure, current_data, previous_data, page_data, _ = sys.stdin.buffer.read().split(b"\0")
    serper_key = os.environ.get("SERPER_API_KEY", "")
    secrets = (token.decode("ascii"), serper_key)
    targets = load_json(Path("seo/keywords.json").read_bytes())
    if (not isinstance(targets, list) or len(targets) != 10
            or not all(isinstance(query, str) and query for query in targets)
            or len({query_key(query) for query in targets}) != len(targets)):
        raise ValueError

    google_error = google_failure.decode("utf-8")
    current = {}
    if not google_error:
        try:
            current = by_query(google_rows(current_data, 1))
            google_rows(previous_data, 1)
            google_rows(page_data, 2)
        except (KeyError, TypeError, ValueError, RecursionError):
            google_error = "dữ liệu báo cáo không hợp lệ"

    warnings = []
    state_value = os.environ.get("KEYWORD_STATE_DIR", "")
    state_dir = Path(state_value) if state_value else None
    ranks, page1 = {}, {}
    try:
        has_state_dir = state_dir is not None and state_dir.is_dir()
    except OSError:
        has_state_dir = False
    if has_state_dir:
        ranks = read_state(state_dir, "ranks.json", parse_ranks, warnings)
        if serper_key:
            page1 = read_state(state_dir, "page1.json", parse_page1, warnings)
    else:
        state_dir = None
        warnings.append("thư mục trạng thái")

    serper_error = ""
    search, balance = {}, 0
    if serper_key:
        try:
            if not re.fullmatch(r"[!-~]+", serper_key):
                raise ValueError("khóa Serper không hợp lệ")
            search = search_pages(serper_key, targets)
            if state_dir is not None:
                save_page1(state_dir, today, search, warnings)
            account = serper_api(serper_key, "account")
            if not isinstance(account, dict) or type(account.get("balance")) is not int or not 0 <= account["balance"] < 2**63:
                raise ValueError("Serper trả số credit không hợp lệ")
            balance = account["balance"]
        except ValueError as error:
            serper_error = str(error)

    chrome = chrome_card(targets, ranks, today)
    for width in (0, 128, 64, 32, 16):
        cards = [chrome]
        if serper_error:
            cards.append(error_card(SERPER, "Không xem được trang 1 Google", serper_error))
        elif serper_key:
            cards.append(serper_card(search, page1, today, balance, width, secrets))
        if google_error:
            cards.append(error_card(GOOGLE, "Không lấy được số từ khoá", google_error))
        else:
            cards.append(google_card(targets, current, width, secrets))
        message = payload(cards)
        if text_length(message) + 1 < 6000 and all(text_length(entry["description"]) < 4096 for entry in cards):
            break
    else:
        raise ValueError

    print(message)
    if warnings:
        print("Cảnh báo trạng thái từ khoá: " + ", ".join(warnings), file=sys.stderr)
    return int(bool(google_error or serper_error))


if __name__ == "__main__":
    sys.excepthook = unexpected_error
    sys.exit(main())
