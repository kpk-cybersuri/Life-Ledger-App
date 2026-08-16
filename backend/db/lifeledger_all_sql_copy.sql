SHOW DATABASES;

CREATE DATABASE IF NOT EXISTS lifeledger_db_1;

USE lifeledger_db_1;

SHOW TABLES;
-- =========================
-- USERS
-- =========================

CREATE TABLE users (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE locations (
    location_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    location_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =========================
-- DAILY ENTRIES
-- =========================

CREATE TABLE daily_entries (
    entry_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    entry_date DATE NOT NULL,
    wake_up_time TIME,
    gym_done BOOLEAN NOT NULL DEFAULT FALSE,
    primary_location_id BIGINT,
    prayer_rounds INT NOT NULL DEFAULT 0,
    masturbation_count INT NOT NULL DEFAULT 0,
    screen_time_minutes INT,
    short_video_minutes INT,
    short_video_count_estimate INT,
    diet_notes TEXT,
    office_work_notes TEXT,
    general_notes TEXT,
    total_expense_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_daily_entries_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_daily_entries_location
        FOREIGN KEY (primary_location_id) REFERENCES locations(location_id)
        ON DELETE SET NULL,

    CONSTRAINT uq_user_entry_date
        UNIQUE (user_id, entry_date),

    CONSTRAINT chk_prayer_rounds
        CHECK (prayer_rounds >= 0),

    CONSTRAINT chk_masturbation_count
        CHECK (masturbation_count >= 0),

    CONSTRAINT chk_screen_time_minutes
        CHECK (screen_time_minutes IS NULL OR screen_time_minutes >= 0),

    CONSTRAINT chk_short_video_minutes
        CHECK (short_video_minutes IS NULL OR short_video_minutes >= 0),

    CONSTRAINT chk_short_video_count_estimate
        CHECK (short_video_count_estimate IS NULL OR short_video_count_estimate >= 0)
);

CREATE INDEX idx_daily_entries_user_id ON daily_entries(user_id);
CREATE INDEX idx_daily_entries_entry_date ON daily_entries(entry_date);
CREATE INDEX idx_daily_entries_location ON daily_entries(primary_location_id);

-- =========================
-- EXPENSE CATEGORIES
-- =========================

CREATE TABLE expense_categories (
    expense_category_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =========================
-- DAILY EXPENSES
-- =========================

CREATE TABLE daily_expenses (
    expense_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    entry_id BIGINT NOT NULL,
    expense_category_id BIGINT,
    amount DECIMAL(10,2) NOT NULL,
    description VARCHAR(255),
    spent_at TIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_daily_expenses_entry
        FOREIGN KEY (entry_id) REFERENCES daily_entries(entry_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_daily_expenses_category
        FOREIGN KEY (expense_category_id) REFERENCES expense_categories(expense_category_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_expense_amount
        CHECK (amount >= 0)
);

CREATE INDEX idx_daily_expenses_entry_id ON daily_expenses(entry_id);
CREATE INDEX idx_daily_expenses_category_id ON daily_expenses(expense_category_id);

-- =========================
-- STUDY SUBJECTS
-- =========================

CREATE TABLE study_subjects (
    subject_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    subject_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =========================
-- STUDY LECTURES MASTER
-- =========================

CREATE TABLE study_lectures (
    lecture_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    subject_id BIGINT,
    lecture_title VARCHAR(255) NOT NULL,
    source_platform VARCHAR(100),
    lecture_url VARCHAR(500),
    total_duration_minutes INT,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_study_lectures_subject
        FOREIGN KEY (subject_id) REFERENCES study_subjects(subject_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_total_duration_minutes
        CHECK (total_duration_minutes IS NULL OR total_duration_minutes >= 0)
);

CREATE INDEX idx_study_lectures_subject_id ON study_lectures(subject_id);
CREATE INDEX idx_study_lectures_source_platform ON study_lectures(source_platform);

-- =========================
-- DAILY LECTURE LOGS
-- =========================

CREATE TABLE daily_lecture_logs (
    lecture_log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    entry_id BIGINT NOT NULL,
    lecture_id BIGINT NOT NULL,
    watched_minutes INT,
    progress_percent DECIMAL(5,2),
    completed_today BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_daily_lecture_logs_entry
        FOREIGN KEY (entry_id) REFERENCES daily_entries(entry_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_daily_lecture_logs_lecture
        FOREIGN KEY (lecture_id) REFERENCES study_lectures(lecture_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_watched_minutes
        CHECK (watched_minutes IS NULL OR watched_minutes >= 0),

    CONSTRAINT chk_progress_percent
        CHECK (progress_percent IS NULL OR progress_percent BETWEEN 0 AND 100)
);

CREATE INDEX idx_daily_lecture_logs_entry_id ON daily_lecture_logs(entry_id);
CREATE INDEX idx_daily_lecture_logs_lecture_id ON daily_lecture_logs(lecture_id);

-- =========================
-- CODING PLATFORMS
-- =========================

CREATE TABLE coding_platforms (
    platform_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    platform_name VARCHAR(100) NOT NULL UNIQUE,
    website_url VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =========================
-- CODING PROBLEMS
-- =========================

CREATE TABLE coding_problems (
    coding_problem_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    entry_id BIGINT NOT NULL,
    platform_id BIGINT,
    problem_name VARCHAR(255) NOT NULL,
    problem_url VARCHAR(500),
    difficulty ENUM('EASY', 'MEDIUM', 'HARD', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    topic VARCHAR(100),
    solved BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_coding_problems_entry
        FOREIGN KEY (entry_id) REFERENCES daily_entries(entry_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_coding_problems_platform
        FOREIGN KEY (platform_id) REFERENCES coding_platforms(platform_id)
        ON DELETE SET NULL
);

CREATE INDEX idx_coding_problems_entry_id ON coding_problems(entry_id);
CREATE INDEX idx_coding_problems_platform_id ON coding_problems(platform_id);
CREATE INDEX idx_coding_problems_topic ON coding_problems(topic);
CREATE INDEX idx_coding_problems_difficulty ON coding_problems(difficulty);

-- =========================
-- MOOD TAGS
-- =========================

CREATE TABLE mood_tags (
    mood_tag_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tag_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =========================
-- DAILY MOOD TAGS
-- =========================

CREATE TABLE daily_mood_tags (
    entry_id BIGINT NOT NULL,
    mood_tag_id BIGINT NOT NULL,

    PRIMARY KEY (entry_id, mood_tag_id),

    CONSTRAINT fk_daily_mood_tags_entry
        FOREIGN KEY (entry_id) REFERENCES daily_entries(entry_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_daily_mood_tags_tag
        FOREIGN KEY (mood_tag_id) REFERENCES mood_tags(mood_tag_id)
        ON DELETE CASCADE
);



INSERT INTO locations (location_name, description) VALUES
('HOME', 'Stayed mostly at home - Begumpet'),
('OFFICE', 'Went to office - Hafeezpet'),
('STUDY_HALL', 'Spent the day in study hall - varies'),
('NEW_PLACE', 'Travelled to New Place - Other Place');

INSERT INTO expense_categories (category_name, description) VALUES
('FOOD', 'Food - Breakfast, Lunch, snacks, dinner, etc'),
('TRAVEL', 'Transport and travel - Uber, Rapido, etc'),
('SUBSCRIPTIONS', 'Online subscriptions'),
('COURSE_FEES', 'ANY COURSE PURCHASED ONLINE/OFFLINE'),
('PERSONAL', 'Personal expense'),
('OTHER', 'Other expense');

INSERT INTO study_subjects (subject_name, description) VALUES
('ABAP_DEV', 'SAP ABAP Development in S4 HANA Rahul Mehta Videos learning and Practice'),
('DSA', 'Data Structures and Algorithms - Self Coding Hustle - Smart Interviews notes and online help and solve via own - Python and ABAP'),
('PWGATE', 'GATE 2027 - Watching Lectures, writing, Solving - from Physics Wallah Platform'),
('SAP_CLOUD', 'SAP Learning Journey Courses UI5, CAP, BPA, AI Core, Joule, etc, any other modules or extra - watching and vibe coding in BTP'),
('IIITK_BACKLOG', 'Watching and Learning from IIITK Recorded Lectures - AI ML Data Science - Watching plus vibe coding'),
('IIITK_NEXT', 'Next Work Sem 5 and 6 - IIITK AI ML Data Science Project work, etc related work'),
('GENERAL_OTHERS', 'Other Topics New Exploration or New Decisions');

INSERT INTO coding_platforms (platform_name, website_url) VALUES
('LeetCode', 'https://leetcode.com'),
('GeeksForGeeks', 'https://www.geeksforgeeks.org'),
('Codeforces', 'https://codeforces.com'),
('CodeChef', 'https://www.codechef.com'),
('HackerRank', 'https://www.hackerrank.com'),
('Other', NULL);

INSERT INTO mood_tags (tag_name, description) VALUES
('FOCUSED', 'Focused and productive day'),
('LAZY', 'Low effort day'),
('ANXIOUS', 'Anxious or restless'),
('ENERGETIC', 'High energy'),
('DISTRACTED', 'Distracted day'),
('DISCIPLINED', 'Disciplined day'),
('LOW_MOOD', 'Low mood');

SELECT * FROM study_subjects;
SELECT * FROM coding_platforms;

INSERT INTO users (username, password_hash, display_name)
VALUES ('admin', 'admin123', 'KK Pranav TEST 1');

SELECT * FROM daily_entries;

SELECT * FROM coding_problems;





ALTER TABLE study_lectures
ADD COLUMN user_id BIGINT NULL AFTER lecture_id;

UPDATE study_lectures
SET user_id = 1
WHERE user_id IS NULL;

ALTER TABLE study_lectures
MODIFY user_id BIGINT NOT NULL;

ALTER TABLE study_lectures
ADD CONSTRAINT fk_study_lectures_user
FOREIGN KEY (user_id) REFERENCES users(user_id)
ON DELETE CASCADE;

CREATE INDEX idx_study_lectures_user_id
ON study_lectures(user_id);

SELECT * FROM users;

SELECT lecture_id, user_id, lecture_title
FROM study_lectures;
-- WHERE user_id IS 1;

UPDATE study_lectures
SET user_id = 1
WHERE user_id IS NULL
  AND lecture_id > 0;
  
ALTER TABLE study_lectures
MODIFY user_id BIGINT NOT NULL;

SELECT * FROM expense_categories;

SELECT * FROM study_lectures;
SELECT * FROM daily_lecture_logs;
SELECT * FROM study_subjects;

SELECT * FROM daily_entries;

CREATE TABLE deadline_targets (
    target_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,

    title VARCHAR(150) NOT NULL,
    description TEXT NULL,

    target_datetime DATETIME NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_deadline_targets_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_deadline_targets_status
        CHECK (status IN ('ACTIVE', 'COMPLETED', 'CANCELLED'))
);

CREATE INDEX idx_deadline_targets_user_status_date
ON deadline_targets(user_id, status, target_datetime);

SELECT * FROM daily_entries
WHERE user_id = 2 AND entry_date = '2026-06-13';	

SELECT
    entry_id,
    user_id,
    entry_date,
    gym_done,
    -- body_weight_kg,
    general_notes,
    office_work_notes,
    diet_notes
FROM daily_entries
WHERE user_id = 3
  AND entry_date = '2026-06-18';
  
UPDATE daily_entries
SET gym_done = 1
WHERE user_id = 3
  AND entry_date = '2026-06-18'
  AND entry_id = 10;
  
ALTER TABLE daily_entries
ADD COLUMN self_productivity_score TINYINT NULL AFTER short_video_minutes,
ADD COLUMN office_productivity_score TINYINT NULL AFTER self_productivity_score,
ADD COLUMN day_quality_score TINYINT NULL AFTER office_productivity_score;

ALTER TABLE daily_entries
ADD CONSTRAINT chk_self_productivity_score
CHECK (self_productivity_score IS NULL OR self_productivity_score BETWEEN 1 AND 5);

ALTER TABLE daily_entries
ADD CONSTRAINT chk_office_productivity_score
CHECK (office_productivity_score IS NULL OR office_productivity_score BETWEEN 1 AND 5);

ALTER TABLE daily_entries
ADD CONSTRAINT chk_day_quality_score
CHECK (day_quality_score IS NULL OR day_quality_score BETWEEN 1 AND 5);  

DESCRIBE daily_entries;

SHOW COLUMNS FROM daily_entries LIKE '%productivity%';

SHOW COLUMNS FROM daily_entries LIKE '%quality%';

ALTER TABLE daily_entries
ADD COLUMN body_weight_kg DECIMAL(5,2) NULL AFTER gym_done;

SELECT * FROM daily_entries
WHERE user_id = 3;

UPDATE daily_entries
SET self_productivity_score = 1
WHERE user_id = 3
  AND entry_date = '2026-06-18'
  AND entry_id = 10;
  
UPDATE daily_entries
SET office_productivity_score = 2
WHERE user_id = 3
  AND entry_date = '2026-06-18'
  AND entry_id = 10;  
  
UPDATE daily_entries
SET day_quality_score = 2
WHERE user_id = 3
  AND entry_date = '2026-06-18'
  AND entry_id = 10;  
  
SELECT * FROM daily_entries
WHERE user_id = 3   
AND entry_date = '2026-06-18';

UPDATE daily_entries
SET general_notes = 'Woke up went to gym with dad left early since have to drop shooey she has TCS exam and spent rest of day upstairs, only me and dad at home, had Idli in the morning, edged to corn did not release, slept on bed upstairs geethi room, went down for lunch after standup, have the bad feeling that I have nothing to do as in not decided on something properly, no mission, unable to decide something and start something fast, need to set the deadlines, etc, slept heavy, had lunch and again sleep, calls attended, in the evening got up doom scrolled, did nothing, at night connected with Nikitha, got idea to help her on the Param Table activity, then anyway time got wasted lets help Pavan and utilise the day,  Opened BPA did the loop POC and connected with him, helped him on decision table too and sat till 4 AM from 11 PM 5 hours in call, working on his stuff.'
WHERE user_id = 3
  AND entry_date = '2026-06-18'
  AND entry_id = 10;
  
UPDATE daily_entries
SET wake_up_time = '10:15:00'
WHERE user_id = 3
  AND entry_date = '2026-06-18'
  AND entry_id = 10;  
  
SELECT
    de.entry_id,
    de.entry_date,
    dll.lecture_id,
    sl.lecture_title,
    dll.watched_minutes,
    dll.progress_percent,
    dll.completed_today
FROM daily_entries de
JOIN daily_lecture_logs dll
    ON de.entry_id = dll.entry_id
JOIN study_lectures sl
    ON dll.lecture_id = sl.lecture_id
WHERE de.user_id = 2
  AND de.entry_date = '2026-06-23';
  
  
USE lifeledger_db_1;

describe deadline_targets;  

describe daily_entries;

ALTER TABLE daily_entries
    ADD COLUMN brush_time TIME NULL,
    ADD COLUMN breakfast_time TIME NULL,
    ADD COLUMN lunch_time TIME NULL,
    ADD COLUMN dinner_time TIME NULL,
    ADD COLUMN personal_goals_notes TEXT NULL,
    ADD COLUMN browser_daily_analytics_id BIGINT NULL;

ALTER TABLE deadline_targets
    ADD COLUMN deadline_type VARCHAR(30) NOT NULL DEFAULT 'OTHER';
    
    
ALTER TABLE daily_entries
    ADD COLUMN hours_slept_during_day DECIMAL(4, 2) NULL;


