# LifeLedger Helper Agent 1 - Browser Analytics MVP

## Objective

Build the first minimal working version of the Brave browser history analytics helper.

This MVP should only prove that we can safely read Brave browser history data and print useful rows in the console.

## Scope

Implement only this:

1. Copy the History file into a temporary local file.
2. Read the copied SQLite database.
3. Extract recent browsing history rows.
4. Print the extracted rows in the console.

## Fixed Brave History Source Path

Use this exact source folder:
"C:\Users\Administrator\AppData\Local\BraveSoftware\Brave-Browser\User Data\Default"

The actual History File is:
"C:\Users\Administrator\AppData\Local\BraveSoftware\Brave-Browser\User Data\Default\History"


## Short Note

- Do not search Chrome or Edge.
- Do not auto-discover browser paths in this MVP.

## Out of Scope

Do not implement the following yet:

- MySQL tables
- MySQL inserts
- Data warehouse folders
- CSV exports
- Job metadata
- Bucket text file
- Windows Task Scheduler
- Chrome browser
- Edge browser
- Analytics calculations
- Domain classification
- LifeLedger UI changes
- FastAPI backend changes

## Reason for Copying the DB

The active Brave History file may be locked by the browser. The program must not query or modify the active browser History file directly.

The program should:

1. Copy the Brave History file.
2. Query only the copied file.
3. Leave the original Brave browser file untouched.

## Expected Files for This MVP

Create only these files:

```text
helper_agents/browser_analytics/README.md
helper_agents/browser_analytics/run_browser_analytics.py