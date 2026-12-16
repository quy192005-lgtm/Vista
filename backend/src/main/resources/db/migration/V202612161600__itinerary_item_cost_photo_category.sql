-- Preserve cost_vnd (nullable: null = unknown, 0 = free), photo_url, and category on itinerary_items
ALTER TABLE itinerary_items
  ADD COLUMN IF NOT EXISTS cost_vnd BIGINT,
  ADD COLUMN IF NOT EXISTS photo_url TEXT,
  ADD COLUMN IF NOT EXISTS category VARCHAR(120);
