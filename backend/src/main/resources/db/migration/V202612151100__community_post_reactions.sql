-- Upgrade post_likes to support 6 Facebook-style reactions (LIKE, LOVE, HAHA, WOW, SAD, ANGRY).
ALTER TABLE post_likes ADD COLUMN IF NOT EXISTS reaction_type varchar(16) NOT NULL DEFAULT 'LIKE';
ALTER TABLE post_likes ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_post_likes_reaction_type'
    ) THEN
        ALTER TABLE post_likes ADD CONSTRAINT ck_post_likes_reaction_type
            CHECK (reaction_type IN ('LIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY'));
    END IF;
END $$;
