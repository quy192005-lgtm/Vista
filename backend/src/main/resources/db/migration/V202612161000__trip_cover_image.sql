-- Add nullable cover_image_url to trips so each trip stores its resolved destination cover image
ALTER TABLE trips ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
