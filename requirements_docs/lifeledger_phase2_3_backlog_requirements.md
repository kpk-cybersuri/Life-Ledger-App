# LifeLedger Phase 2 and Phase 3 Backlog Requirements

**Project:** LifeLedger Suite  
**Document:** Deferred helper agents, reporting, notifications, and AI/ML backlog  
**Status:** Not for immediate implementation  
**Current active implementation:** Browser Analytics Lite only

## 1. Purpose

This document preserves the larger LifeLedger expansion vision that is deliberately deferred for later phases.

Current Phase/Lite scope is only:

```text
Helper Agent 1: Browser History Daily Analytics App
```

Everything in this document is **Phase 2 or Phase 3** and should not be implemented during the Browser Analytics Lite build.

## 2. Phase 2 Overview

Phase 2 should add practical helper-agent capabilities around the stable data foundation.

Primary Phase 2 ideas:

1. Daily Note Maker and Reminder Agent.
2. Better phone notification strategy.
3. Optional chat-based input capture.
4. Helper note storage.
5. Optional import/prefill into LifeLedger after manual user action.
6. Weekly Lecture-Browser Reconciliation Report.
7. Optional scheduler for Browser Analytics.
8. Optional Chrome/Edge browser analytics support.
9. Optional Google Calendar integration for deadlines.

## 3. Helper Agent 2: Daily Note Maker and Reminder Agent

### 3.1 Purpose

The Daily Note Maker and Reminder Agent should help the user collect small daily facts and notes throughout the day, so the final LifeLedger daily journal becomes easier to fill.

It is a helper/staging utility, not the final daily journal.

### 3.2 Inputs to Collect

The agent may collect:

- wake-up time;
- brush time;
- breakfast time;
- lunch time;
- dinner time;
- gym done / not done;
- short productivity check-ins;
- office work notes;
- study notes;
- personal goals notes;
- deadline reminder acknowledgement;
- browser analytics row ID once Helper Agent 1 completes.

### 3.3 Table: `daily_helper_notes`

Suggested fields:

```text
helper_note_id
user_id
note_date
wake_up_time
brush_time
breakfast_time
lunch_time
dinner_time
gym_done
morning_note
afternoon_note
night_note
study_note
office_note
personal_goals_note
deadline_prompt_summary
browser_daily_analytics_id
status
created_at
updated_at
```

Suggested statuses:

```text
IN_PROCESS
READY_FOR_MANUAL_ENTRY
USED_IN_ENTRY
ABANDONED
```

### 3.4 Phase 2 Manual-Import Rule

If LifeLedger form integration is built, it should be user-controlled.

Allowed:

```text
User clicks Import Helper Note
↓
Fields are prefilled
↓
User reviews and submits manually
```

Not allowed initially:

- automatic daily entry creation;
- automatic final submit;
- hidden browser injection;
- uncontrolled UI5 field mutation.

## 4. Notification Strategy

### 4.1 Problem

A plain Windows notification is not enough because the user may be away from the laptop during early hours.

The agent should eventually prompt on:

```text
Windows laptop + iPhone
```

### 4.2 Recommended Phase 2 Stack

Recommended first implementation:

```text
Windows Task Scheduler
↓
Daily Helper Agent Python script
↓
Windows toast notification
↓
Pushover push notification to iPhone
```

Reason:

- low effort;
- iPhone support;
- simple REST API;
- no WhatsApp Business complexity;
- no native iOS app.

### 4.3 Fallback

Use iPhone Alarm/Reminders app for critical time reminders.

This is not integrated, but reliable.

### 4.4 Later Chat Option

If reply-based input capture becomes important, use Telegram Bot before WhatsApp.

Telegram command examples:

```text
/wakeup 07:30
/brush 07:45
/breakfast 09:10
/study revised ABAP CDS for 40 mins
/gym yes
```

### 4.5 WhatsApp Option

WhatsApp Business Cloud API can be considered later only if WhatsApp becomes mandatory.

Reason it is deferred:

- Meta developer/business setup;
- templates/proactive messaging rules;
- webhook handling;
- message pricing;
- more setup overhead.

Avoid WhatsApp Web automation as a core design because it is fragile.

## 5. Deadline Reminder Enhancements

### 5.1 Deadline Type

LifeLedger deadlines already support/should support:

```text
OFFICE
PERSONAL_STUDY
HAPPY_EVENT
OTHER
```

### 5.2 Reminder Rules

The reminder agent should nag only for serious deadlines:

```text
OFFICE
PERSONAL_STUDY
```

It should not nag for:

```text
HAPPY_EVENT
```

Happy events can stay visible as countdowns in UI without pressure reminders.

### 5.3 No Serious Deadlines Case

If no active OFFICE or PERSONAL_STUDY deadlines exist, the helper can prompt:

```text
No serious deadlines found. Create one?
```

## 6. Helper Agent 3: Weekly Lecture-Browser Reconciliation Report

### 6.1 Purpose

This weekly job should compare manual lecture logs in LifeLedger with browser analytics evidence from Helper Agent 1.

The purpose is not to prove absolute truth. It is to detect whether browser activity supports the manually entered lecture logs.

### 6.2 Schedule

Recommended:

```text
Sunday night
```

Window:

```text
Monday 00:00:00 to Sunday 23:59:59
```

### 6.3 Inputs

Read from:

- `daily_entries`;
- `daily_lecture_logs`;
- `study_lectures`;
- `coding_problems`;
- `browser_daily_analytics`;
- browser cleaned snapshots if needed;
- deadline tables optionally.

### 6.4 Output

Generate:

- Excel report attachment;
- local report file;
- email body summary;
- DB report run row.

### 6.5 Suggested Excel Sheets

```text
Weekly Summary
Daily Lecture Logs
Browser Analytics
Reconciliation
Coding Activity
Raw Inputs / Audit
```

### 6.6 Browser Support Score

Suggested calculation:

```text
browser_support_score = browser_learning_evidence_minutes / manual_lecture_minutes
```

Since the Browser Analytics Lite phase may only calculate visit counts initially, Phase 2 must first improve analytics before using minutes-based scoring.

Possible interpretation:

```text
>= 0.80 = strongly supported
0.50 to 0.79 = partially supported
0.20 to 0.49 = weakly supported
< 0.20 = suspicious / not supported by browser history
```

Caveat:

Browser support score is not absolute truth. Lectures can be watched on phone, office laptop, downloaded files, apps, or offline.

### 6.7 Table: `weekly_productivity_reports`

Suggested fields:

```text
weekly_report_id
user_id
week_start_date
week_end_date
generated_at
status
excel_file_path
email_sent
email_sent_at
summary_text
error_message
created_at
```

## 7. Email Reporting

If email reporting is used, use SMTP configuration from `.env` or local ignored config.

Do not hardcode credentials.

Suggested config:

```text
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email
SMTP_APP_PASSWORD=xxxx
REPORT_TO_EMAIL=your_email
```

## 8. Browser Analytics Phase 2 Improvements

After the lite Brave-only app works, consider:

1. Windows Task Scheduler.
2. Chrome support.
3. Edge support.
4. Better per-visit analysis using the `visits` table.
5. More accurate time estimation.
6. Better classification using URL/title keywords.
7. Consolidated daily analytics across browsers.
8. Rerun policy with `--replace-existing`.
9. Unique constraints for user/date/browser/profile.
10. UI inside LifeLedger to view browser analytics rows.

## 9. Google Calendar Integration

### 9.1 Purpose

Integrate LifeLedger deadlines with Google Calendar so deadlines can appear in calendar and use calendar reminders.

### 9.2 Deferred Scope

Do not implement during the lite Browser Analytics app.

### 9.3 Later Requirements

Potential fields:

```text
calendar_event_id
calendar_sync_status
calendar_synced_at
```

Potential behavior:

```text
Create deadline in LifeLedger
↓
Optionally create Google Calendar event
↓
Store calendar_event_id
↓
Delete/archive behavior decides what happens to calendar event
```

OAuth setup is required, so this belongs later.

## 10. Phase 3 AI / ML / LLM Ideas

Only after deterministic pipelines are stable.

Possible Phase 3 features:

- LLM-generated daily journal draft from helper notes and browser analytics.
- LLM weekly productivity summary.
- LLM explanation of why a week went badly/well.
- ML/domain classifier for browser history.
- Anomaly detection for high entertainment usage, missed meals, poor sleep/wake patterns.
- Smart deadline nagging based on urgency and procrastination pattern.
- Lecture-topic extraction from URLs and titles.
- Suggested coding/study plans based on past behavior.
- Personal dashboard insights.

Rule:

```text
No AI until the DB tables and manual workflows are stable.
```

## 11. Deferred Implementation Phases

### Phase 2A: Notifications and Daily Helper Notes

1. Build daily helper notes table.
2. Add Windows toast.
3. Add Pushover iPhone notifications.
4. Store prompt logs.
5. Manual summary for LifeLedger filling.

### Phase 2B: Manual Import into LifeLedger

1. API: get helper note by date.
2. UI button: Import Helper Note.
3. Controlled prefill.
4. User manually reviews and submits.

### Phase 2C: Weekly Report

1. Generate weekly report Excel.
2. Add SMTP email.
3. Store weekly report metadata.

### Phase 2D: Browser Analytics Improvements

1. Add scheduler.
2. Add Chrome/Edge.
3. Better domain/title classification.
4. Build LifeLedger UI report page.

### Phase 3: Intelligence Layer

1. LLM summary.
2. ML categorization.
3. Anomaly detection.
4. Smart recommendations.
5. Agentic planning only after enough clean data exists.

## 12. Explicit Current Non-Goals

Do not implement now:

- Daily Note Maker Agent.
- Reminder notifications.
- Pushover/Telegram/WhatsApp.
- Weekly report.
- Google Calendar.
- AI/ML/LLM.
- Auto-fill into LifeLedger.
- Mobile app.
- Native iOS app.
- Chrome extension.
