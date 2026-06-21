-- Add 'title' column to 'stories' table only if it doesn't already exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'stories' AND column_name = 'title'
    ) THEN
        ALTER TABLE stories ADD COLUMN title text NOT NULL DEFAULT '';
    END IF;
END $$; 