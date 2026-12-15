-- Community Categories, Post Metadata (category, visibility, share_count),
-- Saved Posts, and Followed Categories.

CREATE TABLE IF NOT EXISTS community_categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug varchar(64) NOT NULL UNIQUE,
    name varchar(100) NOT NULL,
    icon_key varchar(40) NOT NULL,
    description text,
    sort_order int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO community_categories (slug, name, icon_key, description, sort_order)
VALUES
    ('khoanh-khac', 'Khoảnh khắc', 'camera', 'Khoảnh khắc đáng nhớ trên mọi cung đường', 1),
    ('review', 'Review', 'star', 'Đánh giá chân thực về điểm đến, dịch vụ và lưu trú', 2),
    ('kinh-nghiem', 'Kinh nghiệm', 'lightbulb', 'Mẹo hay, lịch trình và cẩm nang du lịch thực tế', 3),
    ('am-thuc', 'Ẩm thực', 'utensils', 'Đặc sản địa phương, quán ngon và trải nghiệm ẩm thực', 4),
    ('thien-nhien', 'Thiên nhiên', 'mountain', 'Cảnh quan núi rừng, biển đảo và thiên nhiên hùng vĩ', 5),
    ('van-hoa', 'Văn hóa', 'landmark', 'Lễ hội, di tích lịch sử và bản sắc văn hóa vùng miền', 6),
    ('du-lich-tu-tuc', 'Du lịch tự túc', 'compass', 'Hành trình phượt, tự túc tiết kiệm và linh hoạt', 7),
    ('check-in', 'Check-in & khám phá', 'map-pin', 'Góc sống ảo đẹp và tọa độ check-in nổi bật', 8)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE posts ADD COLUMN IF NOT EXISTS category_slug varchar(64) REFERENCES community_categories(slug);
ALTER TABLE posts ADD COLUMN IF NOT EXISTS visibility varchar(20) NOT NULL DEFAULT 'PUBLIC';
ALTER TABLE posts ADD COLUMN IF NOT EXISTS share_count bigint NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_posts_visibility'
    ) THEN
        ALTER TABLE posts ADD CONSTRAINT ck_posts_visibility CHECK (visibility IN ('PUBLIC', 'PRIVATE'));
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_posts_category_visible
    ON posts(category_slug, created_at DESC, id DESC)
    WHERE status = 'VISIBLE' AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS saved_posts (
    post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_posts_user
    ON saved_posts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_followed_categories (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_slug varchar(64) NOT NULL REFERENCES community_categories(slug) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, category_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_followed_categories_slug
    ON user_followed_categories(category_slug);
