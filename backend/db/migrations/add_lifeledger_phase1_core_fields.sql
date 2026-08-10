ALTER TABLE daily_entries
    ADD COLUMN brush_time TIME NULL,
    ADD COLUMN breakfast_time TIME NULL,
    ADD COLUMN lunch_time TIME NULL,
    ADD COLUMN dinner_time TIME NULL,
    ADD COLUMN personal_goals_notes TEXT NULL,
    ADD COLUMN browser_daily_analytics_id BIGINT NULL;

ALTER TABLE deadline_targets
    ADD COLUMN deadline_type VARCHAR(30) NOT NULL DEFAULT 'OTHER';
