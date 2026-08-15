from __future__ import annotations

import shutil
import sqlite3
import sys
import time
from datetime import datetime
from pathlib import Path


BRAVE_HISTORY_FILE = Path(
    r"C:\Users\Administrator\AppData\Local\BraveSoftware\Brave-Browser\User Data\Default\History"
)

TEMP_DIR = Path(
    r"C:\Users\Administrator\Documents\myworks\newcodeprojects\lifeledger\helper_agents_apps\helper_agent_1___browser_history_daily_analytics_app\temp"
)

DEFAULT_TARGET_DATE = "2026-08-10"

QUERY = """
SELECT
    datetime(last_visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime') AS last_visited,
    visit_count,
    title,
    url
FROM urls
WHERE date(datetime(last_visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime')) = ?
ORDER BY last_visit_time DESC
LIMIT 500;
"""

DATE_SUMMARY_QUERY = """
SELECT
    date(datetime(last_visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime')) AS history_date,
    count(*) AS url_count,
    max(datetime(last_visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime')) AS latest_url_time
FROM urls
GROUP BY history_date
ORDER BY history_date DESC
LIMIT 10;
"""

VISIT_DATE_SUMMARY_QUERY = """
SELECT
    date(datetime(visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime')) AS visit_date,
    count(*) AS visit_count,
    max(datetime(visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime')) AS latest_visit_time
FROM visits
GROUP BY visit_date
ORDER BY visit_date DESC
LIMIT 10;
"""


def build_temp_db_path() -> Path:
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    return TEMP_DIR / f"brave_history_copy_{timestamp}.db"


def is_our_temp_copy(path: Path) -> bool:
    return (
        path.parent == TEMP_DIR
        and path.name.startswith("brave_history_copy_")
        and path.suffix == ".db"
    )


def verify_paths() -> None:
    if not BRAVE_HISTORY_FILE.exists():
        raise FileNotFoundError(f"Brave History file not found: {BRAVE_HISTORY_FILE}")

    if not BRAVE_HISTORY_FILE.is_file():
        raise FileNotFoundError(f"Brave History path is not a file: {BRAVE_HISTORY_FILE}")

    if not TEMP_DIR.exists():
        raise FileNotFoundError(f"Required temp folder not found: {TEMP_DIR}")

    if not TEMP_DIR.is_dir():
        raise FileNotFoundError(f"Temp path is not a folder: {TEMP_DIR}")


def get_target_date() -> str:
    if len(sys.argv) > 2:
        raise ValueError("Usage: python run_browser_analytics.py [YYYY-MM-DD]")

    target_date = sys.argv[1] if len(sys.argv) == 2 else DEFAULT_TARGET_DATE

    try:
        datetime.strptime(target_date, "%Y-%m-%d")
    except ValueError as error:
        raise ValueError("Target date must use YYYY-MM-DD format") from error

    return target_date


def print_date_summary(
    url_summary_rows: list[sqlite3.Row],
    visit_summary_rows: list[sqlite3.Row],
) -> None:
    print("Latest dates available in urls table:")
    for row in url_summary_rows:
        print(
            f"  {row['history_date']} | urls: {row['url_count']} | latest: {row['latest_url_time']}"
        )

    print("Latest dates available in visits table:")
    for row in visit_summary_rows:
        print(
            f"  {row['visit_date']} | visits: {row['visit_count']} | latest: {row['latest_visit_time']}"
        )


def print_rows(
    rows: list[sqlite3.Row],
    target_date: str,
    url_summary_rows: list[sqlite3.Row],
    visit_summary_rows: list[sqlite3.Row],
) -> None:
    if not rows:
        print(f"No Brave history rows found for {target_date}.")
        print_date_summary(url_summary_rows, visit_summary_rows)
        return

    print(f"Brave history rows for {target_date}: {len(rows)}")
    print("-" * 100)

    for index, row in enumerate(rows, start=1):
        title = row["title"] or "(no title)"
        url = row["url"] or "(no url)"

        print(f"{index:03d}. {row['last_visited']} | visits: {row['visit_count']}")
        print(f"     title: {title}")
        print(f"     url:   {url}")
        print("-" * 100)


def delete_temp_copy(path: Path) -> None:
    if not path.exists():
        return

    if not is_our_temp_copy(path):
        raise ValueError(f"Refusing to delete unexpected path: {path}")

    last_error: Exception | None = None

    for attempt in range(1, 6):
        try:
            path.unlink()
            print(f"Deleted temporary DB copy: {path}")
            return
        except PermissionError as error:
            last_error = error
            time.sleep(0.25 * attempt)

    print(
        f"Warning: could not delete temporary DB copy after retries: {path}",
        file=sys.stderr,
    )
    if last_error:
        print(f"Last delete error: {last_error}", file=sys.stderr)


def cleanup_previous_temp_copies() -> None:
    for path in TEMP_DIR.glob("brave_history_copy_*.db"):
        delete_temp_copy(path)


def main() -> int:
    temp_db_path = build_temp_db_path()

    try:
        verify_paths()
        target_date = get_target_date()
        cleanup_previous_temp_copies()

        print(f"Source Brave History file: {BRAVE_HISTORY_FILE}")
        print(f"Temporary DB copy: {temp_db_path}")
        print(f"Target local date: {target_date}")

        shutil.copy2(BRAVE_HISTORY_FILE, temp_db_path)

        connection = sqlite3.connect(f"file:{temp_db_path}?mode=ro", uri=True)
        try:
            connection.row_factory = sqlite3.Row
            rows = connection.execute(QUERY, (target_date,)).fetchall()
            url_summary_rows = connection.execute(DATE_SUMMARY_QUERY).fetchall()
            visit_summary_rows = connection.execute(
                VISIT_DATE_SUMMARY_QUERY
            ).fetchall()
        finally:
            connection.close()

        print_rows(rows, target_date, url_summary_rows, visit_summary_rows)
        return 0

    except Exception as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1

    finally:
        delete_temp_copy(temp_db_path)


if __name__ == "__main__":
    raise SystemExit(main())
