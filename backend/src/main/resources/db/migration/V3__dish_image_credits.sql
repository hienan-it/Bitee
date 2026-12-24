-- Where each dish image comes from (ROADMAP P2-1, ADR 011). All four columns stay NULL while a
-- dish still uses a placeholder image; a real image must name its licence and source page.
ALTER TABLE dish
    ADD COLUMN image_author      VARCHAR(300),
    ADD COLUMN image_license     VARCHAR(50),
    ADD COLUMN image_license_url VARCHAR(500),
    ADD COLUMN image_source_url  VARCHAR(500);

ALTER TABLE dish
    ADD CONSTRAINT dish_image_credit_complete
    CHECK ((image_license IS NULL) = (image_source_url IS NULL));
