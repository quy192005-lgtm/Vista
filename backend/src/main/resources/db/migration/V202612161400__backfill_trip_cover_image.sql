-- Backfill cover_image_url for existing trips that still have NULL/blank cover_image_url
UPDATE public.trips t
SET cover_image_url = (
  SELECT di.storage_path
  FROM public.destinations d
  JOIN public.provinces p ON p.id = d.province_id
  JOIN public.destination_categories c ON c.id = d.category_id
  JOIN public.destination_images di ON di.destination_id = d.id
  WHERE d.status = 'PUBLISHED'
    AND di.storage_path IS NOT NULL
    AND (di.storage_path LIKE 'http%' OR di.storage_path LIKE '/%')
    AND LOWER(di.storage_path) NOT LIKE '%default_destination%'
    AND (
      LOWER(t.destination_summary) LIKE CONCAT('%', LOWER(d.name), '%')
      OR LOWER(t.destination_summary) LIKE CONCAT('%', LOWER(p.name), '%')
      OR LOWER(p.name) LIKE CONCAT('%', LOWER(SPLIT_PART(t.destination_summary, ',', 1)), '%')
    )
  ORDER BY
    CASE WHEN LOWER(t.destination_summary) LIKE CONCAT('%', LOWER(d.name), '%') THEN 0 ELSE 1 END,
    CASE WHEN di.storage_path LIKE '%supabase.co%' THEN 0
         WHEN di.storage_path LIKE '/destinations/dest-%' THEN 1
         WHEN di.storage_path LIKE '/destinations/%' THEN 2 ELSE 3 END,
    CASE WHEN LOWER(c.name) LIKE '%check-in%' OR LOWER(c.name) LIKE '%cảnh quan%'
              OR LOWER(c.name) LIKE '%thiên nhiên%' OR LOWER(c.name) LIKE '%biển%'
              OR LOWER(c.name) LIKE '%danh lam%' THEN 0
         WHEN LOWER(c.name) LIKE '%văn hóa%' OR LOWER(c.name) LIKE '%di tích%'
              OR LOWER(c.name) LIKE '%lịch sử%' THEN 1 ELSE 2 END,
    di.sort_order ASC, d.created_at DESC
  LIMIT 1
)
WHERE (t.cover_image_url IS NULL OR TRIM(t.cover_image_url) = '')
  AND t.destination_summary IS NOT NULL
  AND TRIM(t.destination_summary) <> '';
