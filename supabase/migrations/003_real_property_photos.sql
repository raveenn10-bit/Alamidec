-- Adds the owner's real property photographs to the gallery (idempotent)
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Garden Rain Shower', 'Brass rain shower set against volcanic stone and tropical foliage.', 'Outdoor brass rain shower in the garden at ALAMI Villas', 'Bathrooms', '/images/villa/outdoor-rain-shower.webp', true, true, -4
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/outdoor-rain-shower.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Afternoons on the Pool', 'Floating lazily across the private pool beneath the coconut palms.', 'Guest relaxing on a pool float in the ALAMI Villas private pool', 'Pool & Courtyard', '/images/villa/pool-float.webp', true, true, -3
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-float.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Lounge Beneath the Arches', 'Warm-lit arched niches above the built-in lounge, opening onto the garden.', 'Built-in lounge sofa beneath illuminated arched niches at ALAMI Villas', 'Living Spaces', '/images/villa/living-niches-lounge.webp', true, true, -2
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/living-niches-lounge.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Tropical Fruit by the Pool', 'Fresh island fruit overlooking the private pool and stone-walled garden.', 'Basket of tropical fruit with the private pool behind at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-fruit-welcome.webp', true, true, -1
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-fruit-welcome.webp');
