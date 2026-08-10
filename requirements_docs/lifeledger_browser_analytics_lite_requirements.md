# LifeLedger Browser Analytics Lite Requirements

**Project:** LifeLedger Suite  
**Document:** Lite Phase - Helper Agent 1 only  
**Focus:** Browser History Daily Analytics App  
**Mode:** Manual-run Python app, no scheduler for now  
**Target Runtime:** Local Windows laptop  
**Status:** Ready for Codex-assisted implementation

## 1. Change of Plan

The earlier LifeLedger expansion plan contained three helper agents and future AI/ML ideas. For the current implementation wave, the scope is deliberately reduced.

Current build scope:

1. Build only **Helper Agent 1: Browser History Daily Analytics App**.
2. Run it manually from VS Code or terminal.
3. Extract Brave browser history safely.
4. Produce daily descriptive analytics.
5. Save analytics into the existing LifeLedger MySQL database.
6. Save raw/cleaned local snapshots into a warehouse folder.
7. Print the inserted analytics row ID to the console.
8. Append the inserted analytics row ID to a static text bucket file.

Out of scope for this lite phase:

- Windows Task Scheduler.
- Daily Note Maker / Reminder Agent.
- Pushover, Telegram, WhatsApp, mobile prompts, or notifications.
- Weekly lecture-browser reconciliation report.
- AI, ML, LLM, or automated interpretation.
- Auto-fill/import into the LifeLedger UI5 form.
- Chrome/Edge support unless trivial after Brave works.

## 2. Current LifeLedger Baseline

LifeLedger Core Changes are already completed and stable:

- User can enter brush time.
- User can enter breakfast/lunch/dinner times.
- User can enter personal goals notes.
- Screen time labels clearly say mobile-only.
- Deadline has type.
- Daily Entry Detail shows all new fields.
- Daily Entry List remains readable.

This document does not modify the LifeLedger UI5 daily form. It adds a standalone Python helper app around the existing database.

## 3. Helper Agent 1 Goal

The Browser Analytics Lite app should answer this basic daily question:

> What did my browser activity look like for a selected date, and how much of it seems learning, coding, entertainment, social, job search, office, or other?

It should not claim perfect truth. It should collect browser activity evidence and store it consistently for later review.

## 4. Browser Scope

### 4.1 MVP Browser

Use **Brave only** for MVP.

Reason:

- User primarily uses Brave.
- One browser reduces profile/path/schema complexity.
- Brave is Chromium-based and its local history storage can be read from a copied SQLite database.

### 4.2 Later Browser Support

Chrome and Edge can be added in Phase 2.

## 5. Safe Browser History Handling

### 5.1 Principle

Never directly query or write against the active Brave History file.

The app must:

1. Locate the Brave History file.
2. Copy it to a temporary/snapshot location.
3. Open the copied file using SQLite.
4. Query only the copied file.
5. Never modify the original browser file.

### 5.2 Expected Source Path Pattern

The source path should be configurable, but the default Windows Brave history path is expected to be similar to:

```text
C:\Users\<USERNAME>\AppData\Local\BraveSoftware\Brave-Browser\User Data\Default\History
```

The app should support a config value for this path instead of burying it deeply in code.

### 5.3 Snapshot Handling

For each run, copy the original `History` file into a dated local warehouse folder.

Suggested warehouse path:

```text
lifeledger_data_warehouse/browser_history/YYYY/MM/DD/
```

Suggested files per run:

```text
brave_history_snapshot.db
cleaned_history.csv
domain_summary.csv
job_metadata.json
```

The copied `.db` file can be retained for audit/debugging. Do not delete it by default. Retaining it supports future experiments and verification.

## 6. Run Mode

### 6.1 Manual Run Only

For now, run manually from VS Code or terminal.

Example:

```powershell
python scripts/browser_analytics/run_browser_analytics.py --date 2026-08-10
```

If no date is passed, default to yesterday.

### 6.2 No Scheduler Yet

Do not configure Windows Task Scheduler in this lite phase.

## 7. Date Window

The app must analyze a calendar day, not a rolling 24-hour window.

For a selected activity date:

```text
start = selected date 00:00:00 local time
end   = selected date 23:59:59 local time
```

If no date is supplied:

```text
activity_date = yesterday
```

## 8. Data Extraction Requirements

Query the copied Brave SQLite database and extract at least:

- last visited datetime;
- visit count;
- page title;
- URL;
- domain/host;
- browser name;
- profile name;
- activity date.

Initial query can use the `urls` table and the Chromium timestamp conversion already verified by the user:

```sql
SELECT
    datetime(last_visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime') AS last_visited,
    visit_count,
    title,
    url
FROM urls
ORDER BY last_visit_time DESC;
```

For the MVP, this is acceptable. Later, the `visits` table can be used for more accurate per-visit timestamps.

## 9. Cleaning Requirements

The Python app should clean/extract:

- normalized URL;
- domain/host;
- title;
- last visited datetime;
- visit count;
- category based on domain rules;
- whether URL is localhost/internal;
- whether URL is probably learning/coding/entertainment/social/job search/office/other.

Exclude or separately classify:

- `localhost` LifeLedger usage;
- `127.0.0.1` Swagger/API docs usage;
- browser internal pages if present;
- empty/malformed URLs.

Localhost can be kept in the cleaned CSV but should not inflate entertainment/learning calculations.

## 10. Domain Classification

Use rule-based classification only.

Recommended categories:

```text
LEARNING
CODING
ENTERTAINMENT
SOCIAL
JOB_SEARCH
OFFICE
LOCAL_DEV
OTHER
```

Use a MySQL lookup table for domain rules so the user can improve classification over time without changing code.

Example rules:

| Pattern | Category |
| --- | --- |
| udemy.com | LEARNING |
| youtube.com | ENTERTAINMENT or LEARNING depending later rules |
| leetcode.com | CODING |
| github.com | CODING |
| linkedin.com | JOB_SEARCH or SOCIAL |
| localhost | LOCAL_DEV |
| 127.0.0.1 | LOCAL_DEV |

For ambiguous domains like YouTube, keep basic domain classification now. Title/URL keyword classification can come later.

## 11. MySQL Tables Required

### 11.1 `browser_domain_categories`

Stores manual domain/category rules.

```sql
CREATE TABLE IF NOT EXISTS browser_domain_categories (
    domain_category_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    domain_pattern VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

Recommended initial seed rows:

```sql
INSERT INTO browser_domain_categories (domain_pattern, category) VALUES
('udemy.com', 'LEARNING'),
('coursera.org', 'LEARNING'),
('youtube.com', 'ENTERTAINMENT'),
('leetcode.com', 'CODING'),
('github.com', 'CODING'),
('stackoverflow.com', 'CODING'),
('linkedin.com', 'JOB_SEARCH'),
('localhost', 'LOCAL_DEV'),
('127.0.0.1', 'LOCAL_DEV');
```

### 11.2 `browser_history_job_runs`

Tracks each manual run.

```sql
CREATE TABLE IF NOT EXISTS browser_history_job_runs (
    job_run_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    activity_date DATE NOT NULL,
    window_start DATETIME NOT NULL,
    window_end DATETIME NOT NULL,
    browser_name VARCHAR(50) NOT NULL,
    profile_name VARCHAR(100) NULL,
    status VARCHAR(30) NOT NULL,
    started_at DATETIME NOT NULL,
    finished_at DATETIME NULL,
    error_message TEXT NULL,
    snapshot_folder_path TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_browser_history_job_runs_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);
```

Status values:

```text
STARTED
SUCCESS
FAILED
```

### 11.3 `browser_daily_analytics`

Stores one analytics result row per run/date.

```sql
CREATE TABLE IF NOT EXISTS browser_daily_analytics (
    analytics_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    activity_date DATE NOT NULL,
    job_run_id BIGINT NOT NULL,

    browser_name VARCHAR(50) NOT NULL,
    profile_name VARCHAR(100) NULL,

    total_urls_visited INT NOT NULL DEFAULT 0,
    total_visit_count INT NOT NULL DEFAULT 0,
    distinct_domain_count INT NOT NULL DEFAULT 0,

    learning_visit_count INT NOT NULL DEFAULT 0,
    coding_visit_count INT NOT NULL DEFAULT 0,
    entertainment_visit_count INT NOT NULL DEFAULT 0,
    social_visit_count INT NOT NULL DEFAULT 0,
    job_search_visit_count INT NOT NULL DEFAULT 0,
    office_visit_count INT NOT NULL DEFAULT 0,
    local_dev_visit_count INT NOT NULL DEFAULT 0,
    other_visit_count INT NOT NULL DEFAULT 0,

    top_domains_json JSON NULL,
    category_summary_json JSON NULL,

    raw_snapshot_path TEXT NULL,
    cleaned_snapshot_path TEXT NULL,
    domain_summary_path TEXT NULL,
    bucket_output_path TEXT NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_browser_daily_analytics_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_browser_daily_analytics_job_run
        FOREIGN KEY (job_run_id)
        REFERENCES browser_history_job_runs(job_run_id)
        ON DELETE CASCADE
);
```

Note: This MVP uses counts, not estimated minutes. Accurate time-on-site is harder and should not be faked in this first version.

## 12. Output Bucket File

After successful insertion into `browser_daily_analytics`, append a line to a static text file.

Suggested path:

```text
lifeledger_data_warehouse/browser_history/browser_analytics_bucket.txt
```

Line format:

```text
2026-08-10 | user_id=2 | analytics_id=15 | browser=BRAVE | status=SUCCESS | snapshot=C:\...\2026\08\10
```

Also print the same analytics ID and paths to the console.

## 13. Configuration Requirements

Use a simple config file or `.env`.

Suggested config keys:

```text
LIFELEDGER_DB_HOST=localhost
LIFELEDGER_DB_PORT=3306
LIFELEDGER_DB_NAME=lifeledgerdb
LIFELEDGER_DB_USER=...
LIFELEDGER_DB_PASSWORD=...
LIFELEDGER_USER_ID=2
BRAVE_HISTORY_PATH=C:\Users\Administrator\AppData\Local\BraveSoftware\Brave-Browser\User Data\Default\History
BRAVE_PROFILE_NAME=Default
WAREHOUSE_ROOT=C:\Users\Administrator\Documents\myworks\lifeledger_data_warehouse
BUCKET_FILE=C:\Users\Administrator\Documents\myworks\lifeledger_data_warehouse\browser_history\browser_analytics_bucket.txt
```

Do not commit real secrets.

## 14. Recommended Code Structure

Create a helper folder inside the repo, for example:

```text
helper_agents/browser_analytics/
```

Suggested files:

```text
helper_agents/browser_analytics/
    README.md
    requirements.txt
    .env.example
    run_browser_analytics.py
    config.py
    db.py
    brave_history_reader.py
    classifier.py
    analytics_calculator.py
    warehouse.py
    bucket_writer.py
    migrations/
        browser_analytics_tables.sql
```

Keep this separate from FastAPI app code for now. It can still write to the same LifeLedger database.

## 15. Main Processing Flow

```text
Start script
↓
Read config
↓
Resolve activity_date
↓
Create job run row with STARTED
↓
Create warehouse folder
↓
Copy Brave History file to warehouse snapshot
↓
Read copied SQLite database
↓
Filter records for activity_date
↓
Clean URLs/domains/titles
↓
Load domain category rules from MySQL
↓
Classify domains
↓
Write cleaned_history.csv
↓
Write domain_summary.csv
↓
Calculate analytics summary
↓
Insert browser_daily_analytics row
↓
Update job run SUCCESS
↓
Append analytics_id to bucket text file
↓
Print analytics_id and summary to console
```

On failure:

```text
Update job run FAILED if possible
Print error
Do not corrupt existing analytics rows
```

## 16. Rerun Behavior

For the MVP, allow multiple analytics rows for the same date.

Reason:

- easier implementation;
- useful during testing;
- avoids destructive overwrite logic.

Later, add rerun policy:

```text
--replace-existing
```

or a unique constraint on user/date/browser/profile.

## 17. Acceptance Criteria

The lite app is complete when:

1. User can manually run the Python script.
2. The script safely copies Brave History before querying.
3. The script extracts rows for the selected date.
4. The script writes raw snapshot and cleaned CSV files to the warehouse.
5. The script inserts one row into `browser_history_job_runs`.
6. The script inserts one row into `browser_daily_analytics`.
7. The script prints `analytics_id` to console.
8. The script appends `analytics_id` to the bucket text file.
9. If an error occurs, the job run is marked FAILED where possible.
10. The original Brave History file is never modified.

## 18. Explicit Non-Goals

Do not build now:

- scheduler;
- notifications;
- note maker agent;
- weekly report;
- AI/ML/LLM;
- UI5 integration;
- daily entry auto-fill;
- Chrome extension;
- Google Calendar;
- mobile app;
- WhatsApp/Telegram/Pushover.

