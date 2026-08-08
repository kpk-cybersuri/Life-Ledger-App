# LifeLedger Expansion Requirements Document - v2

**Project:** LifeLedger local-first personal productivity suite  
**Owner:** Krishna Pranav Kuchimanchi  
**Purpose:** Structured requirements for LifeLedger core changes and helper agents.  
**Status:** Planning document for Codex-assisted development.

## 1. Purpose and Direction

LifeLedger is a local-first personal operating system for daily journalling, discipline tracking, deadlines, learning logs, browser-activity analytics, and weekly productivity reporting.

The next direction is to reduce the friction of filling daily journal entries by combining manual entry, helper agents, scheduled jobs, and database-backed pipelines.

The target for the current development wave is **not AI/ML/LLM automation**. The target is practical engineering:

- proper data collection;
- consistent database writes;
- scheduled jobs;
- simple but persistent reminders;
- traceable job runs;
- reporting and reconciliation;
- minimal daily form-filling pain.

Core principle:

> Use code to shape discipline. Keep the final daily journal as the source of truth. Use helper agents to reduce friction, not to replace manual judgment.

## 2. Naming: Helper Apps vs Helper Agents

The new support utilities should be called **LifeLedger Helper Agents** inside the wider LifeLedger suite.

This name is acceptable even if Phase 1 contains no AI. In Phase 1, an “agent” simply means a scheduled or interactive assistant process that performs useful work for the user:

- collects data;
- sends prompts;
- writes to tables;
- reads deadlines;
- prepares reports;
- assists the LifeLedger daily entry workflow.

If Phase 2 later introduces LLM/ML features, the name still fits.

## 3. Current System Context

Existing LifeLedger stack:

- Frontend: UI5/OpenUI5 local web app.
- Backend: FastAPI with SQLAlchemy and PyMySQL.
- Database: MySQL.
- Runtime: local Windows machine, localhost browser usage.
- Authentication: JWT-based login with protected APIs.

Existing modules:

- Login;
- Home;
- Daily Entry Form;
- Daily Entry List;
- Daily Entry Detail;
- Deadlines / Countdowns;
- Incomplete Lectures Report;
- Archived/Finished deadlines concept, partially planned.

## 4. Target High-Level Architecture

The expanded suite should contain:

1. **LifeLedger Core App** - final daily entries, deadlines, reports, detail pages.
2. **Helper Agent 1: Browser History Daily Analytics Job** - scheduled daily browser history extraction and analytics.
3. **Helper Agent 2: Daily Note Maker and Reminder Agent** - prompts user during the day and stores helper notes.
4. **Helper Agent 3: Weekly Lecture-Browser Reconciliation Report Job** - weekly report comparing manual lecture logs and browser analytics.

High-level flow:

```text
Browser History Daily Analytics Job
        ↓
browser_daily_analytics table + local snapshot files
        ↓
Daily Note Maker reads/records analytics reference
        ↓
User manually fills LifeLedger daily entry using helper notes
        ↓
Weekly Reconciliation Job compares manual logs vs browser evidence
        ↓
Excel/email weekly report
```

## 5. Phase Policy: Manual First, Auto-Fill Later

### Phase 1 Rule

For the current phase, **do not auto-fill LifeLedger Daily Entry fields from the Daily Note Maker Helper Agent**.

Specifically, do not build:

- Chrome extension auto-fill;
- UI5 field injection;
- automated browser-to-form filling;
- automatic final daily entry submission.

The Daily Note Maker Helper Agent should help the user collect notes and values. The user will manually copy/refer to those values while filling LifeLedger.

### Phase 2 Candidate

For Phase 2, consider:

- “Import Helper Note” button in Daily Entry Form;
- backend API to fetch helper notes by date;
- controlled prefill of wake-up, brush time, meal times, gym, notes, and browser analytics ID;
- optional browser extension only if it becomes genuinely useful.

## 6. LifeLedger Core App Changes

### 6.1 Day Info Section

| Field | Source | Required | Notes |
| --- | --- | --- | --- |
| Date | Manual | Yes | User selects entry date. |
| Wake Up Time | Helper/manual | Yes | User can copy from helper note. |
| Primary Location | Manual | Yes | Existing lookup-based field. |

The Day Info section should remain lightweight.

### 6.2 Lifestyle Section

| Field | Source | Required | Storage/Notes |
| --- | --- | --- | --- |
| Prayer Rounds | Manual | Yes/default 0 | Existing `daily_entries.prayer_rounds`. |
| Gym Done | Helper/manual | Boolean | Existing `daily_entries.gym_done`. |
| Body Weight KG | Manual | No | Existing/added `daily_entries.body_weight_kg`; empty should be NULL, not 0. |
| MSB Count | Manual | Yes/default 0 | Existing `daily_entries.masturbation_count`; UI label can be MSB. |
| Total Screen Time - Mobile Only | Manual from iPhone | Optional/recommended | Existing `screen_time_minutes`; UI label must say mobile-only. |
| Leisure Screen Time - Mobile Entertainment Only | Manual from iPhone | Optional/recommended | Existing `short_video_minutes`; for reels/entertainment time. |
| Brush Time | Helper/manual | Optional | New `daily_entries.brush_time TIME NULL`. |
| Breakfast Time | Helper/manual | Optional | New `daily_entries.breakfast_time TIME NULL`. |
| Lunch Time | Helper/manual | Optional | New `daily_entries.lunch_time TIME NULL`. |
| Dinner Time | Helper/manual | Optional | New `daily_entries.dinner_time TIME NULL`. |

Recommended DB additions:

```sql
ALTER TABLE daily_entries
ADD COLUMN brush_time TIME NULL,
ADD COLUMN breakfast_time TIME NULL,
ADD COLUMN lunch_time TIME NULL,
ADD COLUMN dinner_time TIME NULL;
```

### 6.3 Food Timing Data Modeling Decision

Use three direct columns for now:

- `breakfast_time`
- `lunch_time`
- `dinner_time`

Do not normalize into a separate meal table yet.

Reason:

- only three standard meal slots are needed now;
- easier form binding;
- easier detail page display;
- less backend complexity;
- sufficient for basic discipline analysis.

A normalized `food_timings` table can come later if meals become more detailed: snacks, calories, food items, skipped meals, multiple meals, meal notes.

### 6.4 Expense Section

No major change required.

Fields:

- Expense Category;
- Amount;
- Description;
- Spent At.

### 6.5 Lecture Section

Lecture logs should remain manually entered for now.

Keep:

- New vs Existing lecture entry mode;
- lecture ID or new lecture title;
- subject;
- source platform;
- lecture URL;
- total duration;
- watch input mode;
- watched minutes input;
- completed today;
- notes.

Important rule:

> Browser history should not auto-create lecture logs in Phase 1. Manual lecture logs remain the source of truth.

Reason: lectures may be watched on office laptop, phone, downloaded files, or other devices.

### 6.6 Coding Section

Keep manual for now.

Fields:

- Coding Platform;
- Problem Name;
- Problem URL;
- Difficulty;
- Topic;
- Solved;
- Notes.

Browser history may later help suggest URLs/platforms, but not in Phase 1.

### 6.7 Journal Section

| Field | Source | Required | Notes |
| --- | --- | --- | --- |
| Diet Notes | Manual/helper | Yes | Existing field. |
| Office Work Notes | Manual/helper | Yes | Existing field. |
| General Journalling | Manual | Yes | Rename UI label from General Notes. |
| Personal Goals Notes | Manual/helper | Optional initially | New field. |
| Self Productivity Score | Manual | Yes | Existing 1-5 score. |
| Office Productivity Score | Manual | Yes | Existing 1-5 score. |
| Day Quality Score | Manual | Yes | Existing 1-5 score. |

Recommended DB addition:

```sql
ALTER TABLE daily_entries
ADD COLUMN personal_goals_notes TEXT NULL;
```

### 6.8 Browser Analytics Link on Daily Entry

Add nullable FK/reference later:

```sql
ALTER TABLE daily_entries
ADD COLUMN browser_daily_analytics_id BIGINT NULL;
```

Phase 1 can store it manually or leave it NULL. Phase 2 can use helper import.

## 7. Deadline Module Changes

### 7.1 Deadline Type

Add `deadline_type` to `deadline_targets`.

Values:

- `OFFICE`
- `PERSONAL_STUDY`
- `HAPPY_EVENT`
- `OTHER`

Suggested DDL:

```sql
ALTER TABLE deadline_targets
ADD COLUMN deadline_type VARCHAR(30) NOT NULL DEFAULT 'OTHER';
```

Behavior:

| Type | Countdown | Reminder by Helper Agent |
| --- | --- | --- |
| OFFICE | Yes | Yes |
| PERSONAL_STUDY | Yes | Yes |
| HAPPY_EVENT | Yes | No |
| OTHER | Yes | Optional / later |

### 7.2 Finished / Archived Deadlines

Keep `deadline_targets` as the active/current table.

Archived/finished deadlines should be stored in a separate table only when the user explicitly archives a finished/overdue deadline with a note.

Do not archive active or cancelled deadlines automatically.

Recommended archive table:

```sql
CREATE TABLE archived_deadline_targets (
    archive_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    original_target_id BIGINT NULL,
    user_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NULL,
    target_datetime DATETIME NOT NULL,
    finished_note TEXT NOT NULL,
    created_at DATETIME NULL,
    archived_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_archived_deadline_targets_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);
```

Frontend behavior:

- Create deadline: existing behavior.
- Delete deadline: existing behavior, deletes active record only.
- Archive Finished: visible button for overdue/finished deadlines; requires finished note; writes archive row; removes active row.
- View Archived: opens dialog/fragment, not full page.

## 8. Helper Agent 1: Browser History Daily Analytics Job

### 8.1 Purpose

Automatically collect browser history data daily, process it, store raw/cleaned snapshots, and save descriptive analytics into MySQL.

### 8.2 Target Browsers

Priority:

1. Brave only for MVP.
2. Chrome later.
3. Edge later.

### 8.3 Access Method

Recommended MVP: local SQLite History file copy for Brave.

Alternative later: browser extension using browser history APIs.

MVP reasons:

- no extension required;
- good enough for local scheduled job;
- direct Python script can process the copied SQLite file;
- avoids UI/browser automation.

### 8.4 Schedule

Use Windows Task Scheduler.

Recommended daily run:

```text
00:05 or 00:15 daily
```

Analyze previous calendar day:

```text
yesterday 00:00:00 to yesterday 23:59:59
```

### 8.5 Raw Snapshot Storage

Suggested local warehouse folder:

```text
lifeledger_data_warehouse/browser_history/YYYY/MM/DD/
```

Suggested files:

- raw_history_copy.sqlite;
- cleaned_history.csv;
- domain_summary.csv;
- job_metadata.json.

### 8.6 Proposed Tables

#### browser_history_job_runs

Tracks job execution.

Fields:

- job_run_id;
- user_id;
- run_date;
- window_start;
- window_end;
- browser_name;
- profile_name;
- status;
- started_at;
- finished_at;
- error_message;
- snapshot_folder_path;
- created_at.

#### browser_daily_analytics

One analytics row per user/date, eventually consolidated across browsers.

Fields:

- analytics_id;
- user_id;
- activity_date;
- job_run_id;
- total_urls_visited;
- total_visit_count;
- distinct_domain_count;
- estimated_learning_minutes;
- estimated_entertainment_minutes;
- estimated_coding_minutes;
- estimated_social_media_minutes;
- estimated_job_search_minutes;
- top_domains_json;
- top_learning_domains_json;
- top_entertainment_domains_json;
- raw_snapshot_path;
- cleaned_snapshot_path;
- created_at.

#### browser_domain_categories

Manual lookup rules for classifying domains.

Fields:

- domain_category_id;
- domain_pattern;
- category;
- is_active;
- created_at.

Categories:

- LEARNING;
- CODING;
- ENTERTAINMENT;
- SOCIAL;
- JOB_SEARCH;
- OFFICE;
- OTHER.

## 9. Helper Agent 2: Daily Note Maker and Reminder Agent

### 9.1 Purpose

Assist the user throughout the day by prompting for small inputs and reminders, so the final LifeLedger journal can be filled faster later.

This is a helper/staging utility, not the final committed journal.

### 9.2 Phase 1 Scope

The Daily Note Maker should:

1. Prompt for wake-up time.
2. Prompt for brush time.
3. Prompt for breakfast/lunch/dinner times.
4. Prompt for gym done / not done.
5. Prompt for productivity notes during the day.
6. Remind about office and personal study deadlines.
7. Ignore happy-event deadlines for nagging/reminder logic.
8. Read or store the browser analytics ID once Browser History Daily Analytics Job finishes.
9. Store values in `daily_helper_notes`.
10. Present a simple daily summary that the user manually uses while filling LifeLedger.

### 9.3 Out of Scope for Phase 1

Do not build:

- auto-fill into UI5 daily form;
- Chrome extension form filler;
- automatic LifeLedger daily entry creation;
- native iOS app;
- custom mobile app;
- LLM-based conversation.

### 9.4 Notification / Prompting Requirement

A plain Windows notification is not enough because the user may be away from the laptop during the early part of the day. The Daily Note Maker should send prompts to both:

1. Windows laptop; and
2. iPhone.

### 9.5 Notification Options Considered

#### Option A: iOS Alarm / Reminder App

Very low effort. Reliable as a reminder. No integration with LifeLedger data.

Use for backup only.

#### Option B: Pushover

Recommended Phase 1 notification channel.

Why:

- works on iPhone;
- simple REST API;
- easy to call from Python/PowerShell;
- no WhatsApp Business setup;
- no OAuth complexity;
- supports high/emergency priority notifications that repeat until acknowledged, useful for serious prompts.

Limitation:

- not a real chatbot;
- limited structured input collection;
- best for reminders and links.

Recommended use:

- Windows toast + Pushover iPhone push.
- Pushover notification text includes the exact prompt.
- Notification can include URL to local helper page if reachable.
- Use normal priority for routine prompts; emergency/retry only for critical deadline reminders.

#### Option C: Telegram Bot

Best lightweight chatbot option if the user is willing to install Telegram on iPhone.

Why:

- official HTTP Bot API;
- bot can send messages;
- bot can receive replies using polling or webhook;
- far less setup friction than WhatsApp Business API.

Limitation:

- requires using Telegram.

Recommended Phase 1.5 if input collection inside chat becomes important.

#### Option D: WhatsApp Business Cloud API

Possible but not the least-effort path.

Why it is heavier:

- needs Meta developer/business setup;
- may need templates for proactive messages;
- pricing is per delivered business message by category/market;
- webhook setup needed for replies;
- more operational overhead.

Use only if WhatsApp is mandatory.

#### Option E: Two WhatsApp Accounts Self-Messaging via WhatsApp Web Automation

Not recommended as the primary design.

Reason:

- fragile;
- can break when WhatsApp Web changes;
- dependent on browser session;
- not clean/reliable for a discipline system.

### 9.6 Recommended Notification Design

Phase 1:

```text
Windows Task Scheduler triggers Daily Note Maker
        ↓
Windows toast notification shown locally
        ↓
Pushover notification sent to iPhone
        ↓
User records value either in helper local page / note / later manual entry
```

Phase 1.5:

```text
Add Telegram bot for reply-based capture:
/wakeup 07:30
/brush 07:45
/breakfast 09:10
/study revised ABAP CDS for 40 mins
```

Phase 2:

```text
LifeLedger Daily Entry Form can import helper-note values by date.
```

### 9.7 Proposed Table: daily_helper_notes

Fields:

- helper_note_id;
- user_id;
- note_date;
- wake_up_time;
- brush_time;
- breakfast_time;
- lunch_time;
- dinner_time;
- gym_done;
- morning_note;
- afternoon_note;
- night_note;
- study_note;
- office_note;
- deadline_prompt_summary;
- browser_daily_analytics_id;
- status;
- created_at;
- updated_at.

Status values:

- IN_PROCESS;
- READY_FOR_MANUAL_ENTRY;
- USED_IN_ENTRY;
- ABANDONED.

## 10. Helper Agent 3: Weekly Lecture-Browser Reconciliation Report Job

### 10.1 Purpose

Weekly scheduled job that compares manual lecture activity with browser activity and sends a report.

This is a reconciliation job, not a live automation.

### 10.2 Schedule

Run every Sunday night.

Recommended window:

```text
Monday 00:00:00 to Sunday 23:59:59
```

### 10.3 Inputs

Read:

- daily_entries;
- daily_lecture_logs;
- study_lectures;
- browser_daily_analytics;
- coding_problems;
- deadlines, optionally.

### 10.4 Output

Generate:

- Excel report attachment;
- email body summary;
- optional saved report file;
- DB report run row.

### 10.5 Browser Support Score

Define:

```text
browser_support_score = browser_learning_evidence_minutes / manual_lecture_minutes
```

Interpretation:

- >= 0.80 = strongly supported;
- 0.50 to 0.79 = partially supported;
- 0.20 to 0.49 = weakly supported;
- < 0.20 = suspicious / not supported by browser history.

Caveat:

This is not absolute truth. It only indicates whether browser data supports manual lecture logs. It can be wrong if lectures were watched on phone, office laptop, downloaded videos, or offline.

### 10.6 Email

Use SMTP with `.env` credentials. Do not hardcode real Gmail credentials.

Suggested config:

```text
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email
SMTP_APP_PASSWORD=xxxx
REPORT_TO_EMAIL=your_email
```

### 10.7 Proposed Table: weekly_productivity_reports

Fields:

- weekly_report_id;
- user_id;
- week_start_date;
- week_end_date;
- generated_at;
- status;
- excel_file_path;
- email_sent;
- email_sent_at;
- summary_text;
- error_message;
- created_at.

## 11. Phase 2 AI / ML / LLM Trailer

Phase 2 can introduce intelligence only after the data pipelines are stable.

Possible ideas:

- LLM summary of daily helper notes into draft journal text.
- LLM weekly summary from lecture logs, coding logs, browser analytics, and deadlines.
- Browser-domain classifier using rules first, then ML later.
- Productivity anomaly detection: unusually high entertainment, low sleep discipline, repeated missed meals.
- Smart deadline nagging based on urgency, category, and past procrastination pattern.
- Lecture-topic extraction from URLs/titles and mapping to study subjects.
- “Suggested Daily Entry Draft” generated from helper notes + analytics, but user must approve before commit.

Do not build this now. First build the deterministic data foundation.

## 12. Data Model Changes Summary

### daily_entries additions

- `brush_time TIME NULL`
- `breakfast_time TIME NULL`
- `lunch_time TIME NULL`
- `dinner_time TIME NULL`
- `personal_goals_notes TEXT NULL`
- `browser_daily_analytics_id BIGINT NULL`

### deadline_targets addition

- `deadline_type VARCHAR(30) NOT NULL DEFAULT 'OTHER'`

### new tables

- `archived_deadline_targets`
- `browser_history_job_runs`
- `browser_daily_analytics`
- `browser_domain_categories`
- `daily_helper_notes`
- `weekly_productivity_reports`

## 13. Implementation Phases

### Phase 1: LifeLedger Core Changes

1. Add brush, breakfast, lunch, dinner fields.
2. Add personal goals notes.
3. Rename frontend labels for mobile-only screen time and general journalling.
4. Add deadline type.
5. Update backend models, schemas, create/list/detail APIs.
6. Update UI5 Daily Entry Form, Preview, List, Detail, and Deadlines page.
7. Do not add auto-fill from helper agent yet.

### Phase 1A: Notification Proof of Concept

1. Add local Windows notification from helper script.
2. Add Pushover notification to iPhone.
3. Store prompt-send events in DB or log file.
4. Use iOS alarm/reminder as backup if needed.

### Phase 1.5: Chat-Based Input Capture

Optional.

1. Add Telegram bot if reply-based capture is needed.
2. Parse simple commands.
3. Write command responses to `daily_helper_notes`.

### Phase 2: Helper Import / Assisted Daily Entry

1. Add LifeLedger API to fetch helper note by date.
2. Add Daily Entry Form button: Import Helper Note.
3. Prefill fields only after user action.
4. User reviews and submits.
5. Optional browser extension only if still needed.

### Phase 3: Browser Analytics MVP

1. Brave-only extraction.
2. Daily scheduled job.
3. Raw snapshot + cleaned CSV.
4. Analytics DB row.
5. Domain category rules.

### Phase 4: Weekly Reconciliation Report

1. Read daily entries and lecture logs.
2. Read browser analytics.
3. Calculate browser support score.
4. Generate Excel.
5. Send email.
6. Store report metadata.

### Phase 5: Google Calendar Integration

1. Configure OAuth.
2. Add calendar_event_id if needed.
3. Create event on deadline creation.
4. Use Calendar reminders selectively.

## 14. Non-Functional Requirements

- Local-first.
- Privacy-sensitive.
- No cloud upload of browser history unless explicitly chosen.
- No hardcoded secrets in git.
- Jobs must have status/error logging.
- Jobs must be rerunnable for a date.
- Data correction should be possible manually during early MVP.
- Avoid overengineering with Kafka, Kubernetes, Redis, cloud queues, or microservices until needed.

## 15. Feasibility Summary

Highly feasible now:

- DB field additions;
- frontend label changes;
- deadline type;
- Pushover notification;
- Windows Task Scheduler;
- Brave history extraction;
- MySQL analytics writes;
- weekly Excel/email job.

Feasible but needs care:

- Telegram bot reply capture;
- WhatsApp Cloud API;
- Google Calendar integration;
- domain classification accuracy;
- browser history access while browser is open;
- network access from iPhone to local helper page.

Not recommended now:

- native iOS app;
- Chrome extension auto-fill;
- full staging-table rewrite;
- LLM automation;
- Kubernetes/Redis/Kafka/cloud architecture.

## 16. SAP Influence vs Non-SAP Developer Thinking

The design has a clear SAP-style influence:

- master data vs transaction data;
- committed final tables;
- background jobs;
- SM37-style scheduling;
- auditability;
- reconciliation;
- correction workflows;
- source-of-truth thinking;
- status fields and job logs.

A typical non-SAP Java/Python/MERN developer may start with UI, routes, services, React screens, cron jobs, task queues, and dashboards. They may use words like Celery, Redis, Vite, Docker, Postgres, OAuth, and observability. The vocabulary differs, but the good engineering core is the same: collect data cleanly, store it consistently, process it on schedule, report it, and keep correction paths.

LifeLedger is essentially becoming a miniature personal ERP: daily transactions, master data, background jobs, reconciliations, reports, and operational discipline.

## 17. External Reference Notes

- Pushover provides a simple REST API for sending notifications to devices and does not require complex OAuth for the basic Message API.
- Pushover emergency-priority notifications can repeat until acknowledgement when retry and expire parameters are supplied.
- Telegram Bot API is an HTTP-based interface and supports sending messages through `sendMessage`; replies can be captured by polling or webhooks.
- WhatsApp Business Platform / Cloud API is feasible but requires Meta setup and is charged on a per-message basis depending on category and market.
