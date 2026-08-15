# LifeLedger Helper Agent 1 - Browser History Daily Analytics MVP 1

This MVP proves that LifeLedger can safely read recent Brave browser history rows without touching the active Brave `History` file.

## Scope

This version only:

1. Verifies the Brave History file exists.
2. Copies the Brave History SQLite file into the local `temp` folder.
3. Opens the copied database with Python `sqlite3`.
4. Prints the 100 most recent URL rows to the console.
5. Deletes only the copied temporary database file after completion.

## Out of Scope

This MVP does not:

- write to MySQL;
- create MySQL tables;
- create warehouse folders;
- export CSV files;
- calculate analytics;
- classify domains;
- support Chrome or Edge;
- schedule jobs;
- touch the LifeLedger backend or frontend.

## Paths

Brave History source:

```text
C:\Users\Administrator\AppData\Local\BraveSoftware\Brave-Browser\User Data\Default\History
```

Temporary copy folder:

```text
C:\Users\Administrator\Documents\myworks\newcodeprojects\lifeledger\helper_agents_apps\helper_agent_1___browser_history_daily_analytics_app\temp
```

The original Brave History file is never deleted or modified.

## Run

From this folder:

```powershell
cd C:\Users\Administrator\Documents\myworks\newcodeprojects\lifeledger\helper_agents_apps\helper_agent_1___browser_history_daily_analytics_app
python run_browser_analytics.py
```

If your shell uses the Python launcher instead:

```powershell
py run_browser_analytics.py
```

## Expected output

The console should print up to 100 recent Brave history rows with:

- last visited timestamp;
- visit count;
- page title;
- URL.

If Brave is open and the active database is locked, the copy step may still work because the script reads only from the copied file.
