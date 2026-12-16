-- Reset cafe/bar cover image on existing trips so they re-resolve to iconic scenic/landmark photos
UPDATE public.trips
SET cover_image_url = NULL
WHERE cover_image_url LIKE '%v-f85eeabb%';
