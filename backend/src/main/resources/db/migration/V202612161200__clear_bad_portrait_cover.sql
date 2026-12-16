-- Clear portrait thumbnail mistakenly picked from Wikimedia for Phu Quoc so it re-resolves to curated Supabase beach photo
UPDATE public.trips
SET cover_image_url = NULL
WHERE cover_image_url LIKE '%TranBachDang%';
