# LifeLedger App 

A personal application for recording daily life as structured data and using that history to understand progress over time.

LifeLedger is built around a simple problem: it is difficult to evaluate whether life is actually improving when days are remembered only through impressions.

The application creates a daily record of what happened so progress can be reviewed from data rather than memory alone.

NOTE:
> Built this App with ChatGpt Codex Agentic IDE Setup.
> Latest Code is not present in the main or master branch and is inside the feature branches

## Purpose

LifeLedger acts as a personal ledger for everyday activity.

Instead of maintaining separate notes, expense records, study trackers and coding logs, it brings them into a single daily record.

The current application tracks areas such as:

- Basic day information
- Lifestyle activity
- Expenses
- Study and lectures
- Coding practice
- Journal notes

The goal is not simply to collect data.

The longer-term idea is to build a history that makes it easier to answer questions such as:

- What have I actually been working on?
- Where is my time going?
- Am I making measurable progress?
- Which habits are consistent?
- What changed during productive or unproductive periods?
- How does one part of life affect another?

LifeLedger is also designed as a base for smaller helper applications that can use this accumulated data for planning, review and decision support.

## Application Flow

A day is treated as a structured record rather than a single large form.

```text
Login
  |
  v
Select / Open Day
  |
  v
Basic Day Information
  |
  v
Lifestyle
  |
  v
Expenses
  |
  v
Study
  |
  v
Coding
  |
  v
Journal
  |
  v
Review and Finalise
````

Individual sections can be completed progressively instead of requiring the complete day's information at once.

This makes the application closer to a daily working system than a conventional CRUD form.

## Architecture

```text
+--------------------------+
|        SAPUI5 UI         |
|                          |
| Forms / Reports / Views  |
+------------+-------------+
             |
             | REST / JSON
             |
+------------v-------------+
|        FastAPI API       |
|                          |
| Authentication           |
| Validation               |
| Business Rules           |
| Daily Entry Services     |
+------------+-------------+
             |
             | SQLAlchemy
             |
+------------v-------------+
|           MySQL          |
|                          |
| Users                    |
| Daily Entries            |
| Expenses                 |
| Study Records            |
| Coding Records           |
| Lookup Data              |
+--------------------------+
```

The frontend and backend are intentionally separated.

SAPUI5 handles the application workflow and user interaction, while FastAPI exposes the application logic through REST endpoints.

MySQL stores the structured history.

## Backend

The backend is implemented using Python and FastAPI.

Its responsibilities include:

* Authentication
* JWT token handling
* Request validation
* Daily-entry business rules
* Duplicate-entry prevention
* Relational data management
* Lookup APIs
* Expense, study and coding records
* Error handling

SQLAlchemy is used as the persistence layer between the API and MySQL.

## Frontend

The frontend is built using SAPUI5.

The UI is designed around staged daily data entry rather than independent CRUD screens.

Sections are progressively completed and validated so that the user can build a daily record without losing the context of the overall day.

## Data Model

LifeLedger uses a relational model because many parts of a day naturally contain one-to-many relationships.

For example:

```text
User
 |
 +---- Daily Entry
          |
          +---- Expenses
          |
          +---- Lecture / Study Records
          |
          +---- Coding Problems
```

Reference information such as locations, coding platforms and study subjects is maintained separately rather than duplicated across daily records.

This keeps the data suitable for later reporting and analysis.

## Authentication

Users authenticate through the FastAPI backend and receive a JWT access token.

Protected APIs use the authenticated user context so daily records remain associated with the correct account.

Although LifeLedger began as a personal application, the architecture supports multiple users without mixing their daily data.

## Why SAPUI5 + FastAPI?

The stack was chosen deliberately.

SAPUI5 provides experience with structured enterprise-style frontend development while still being suitable for a personal application.

FastAPI keeps the backend explicit and lightweight while providing:

* Typed request models
* Validation
* REST APIs
* Python ecosystem access
* A clean path toward future analytics and ML functionality

The application therefore also serves as a practical environment for combining SAP-oriented frontend development with Python-based backend and data work.

## Technology

### Frontend

* SAPUI5
* JavaScript
* XML Views

### Backend

* Python
* FastAPI
* SQLAlchemy
* JWT authentication
* REST APIs

### Database

* MySQL

## Direction

The current focus is building a reliable daily ledger first.

Once enough structured history exists, the same data can support additional capabilities such as:

* Progress summaries
* Trend analysis
* Habit and consistency analysis
* Personal dashboards
* Search across historical activity
* Helper utilities
* ML-assisted pattern identification

The principle is to build these capabilities on top of actual recorded history rather than adding intelligence before there is useful data to analyse.
