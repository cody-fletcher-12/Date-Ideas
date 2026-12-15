-- Bucket list ideas need a category; add a "Getaway" one unless it already exists.
INSERT INTO "category" ("name", "emoji", "color", "sort_order")
VALUES ('Getaway', '🧳', 'teal', 4)
ON CONFLICT ("name") DO NOTHING;
