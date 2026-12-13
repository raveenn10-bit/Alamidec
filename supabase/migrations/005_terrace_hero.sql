-- Desktop hero: real terrace-to-pool photograph (idempotent)
UPDATE website_content SET hero_desktop_image = '/images/villa/terrace-pool-view.webp' WHERE id = 1;
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'From the Pool Terrace', 'Teak and rattan chairs looking out to the pool, arched daybed and garden.', 'View from the covered pool terrace to the private pool at ALAMI Villas', 'Pool & Courtyard', '/images/villa/terrace-pool-view.webp', true, true, -10
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/terrace-pool-view.webp');
