-- Bathroom and veranda photographs (idempotent)
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Glowing Vanity', 'Backlit wave mirror and rope pendants above a pebble-filled microcement basin.', 'Garden Room bathroom vanity with backlit mirror at ALAMI Villas', 'Bathrooms', '/images/villa/garden-bath-vanity-glow.webp', false, true, 37
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-bath-vanity-glow.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Microcement Vanity Niche', 'Floating microcement vanity with a woven basket beneath.', 'Garden Room bathroom vanity niche at ALAMI Villas', 'Bathrooms', '/images/villa/garden-bath-vanity.webp', false, true, 38
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-bath-vanity.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Teak Floor & Brass Fittings', 'Wall-hung WC on a teak floor, with brushed-brass fittings.', 'Garden Room bathroom WC with teak floor at ALAMI Villas', 'Bathrooms', '/images/villa/garden-bath-wc.webp', false, true, 39
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-bath-wc.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Garden Room Bathroom', 'Vanity, walk-in glass shower and teak floor under a timber ceiling.', 'Garden Room bathroom with vanity and glass shower at ALAMI Villas', 'Bathrooms', '/images/villa/garden-bath-wide.webp', false, true, 40
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-bath-wide.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Walk-in Rain Shower', 'Glass walk-in shower with brass rain head and teak louvred window.', 'Walk-in glass rain shower in the Garden Room bathroom at ALAMI Villas', 'Bathrooms', '/images/villa/garden-bath-shower.webp', false, true, 41
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-bath-shower.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Brass Rain Shower', 'Brushed-brass rain shower beneath a teak ceiling in the master en-suite.', 'Master bathroom brass rain shower at ALAMI Villas', 'Bathrooms', '/images/villa/master-bath-rain-shower.webp', false, true, 42
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/master-bath-rain-shower.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Volcanic Stone En-suite', 'Volcanic stone wall, floating vanity and teak floor in the master bathroom.', 'Master bathroom with volcanic stone wall at ALAMI Villas', 'Bathrooms', '/images/villa/master-bath-stone-wc.webp', false, true, 43
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/master-bath-stone-wc.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Into the Master En-suite', 'Teak doorway framing the backlit mirror and stone-clad vanity.', 'Teak doorway into the master bathroom at ALAMI Villas', 'Bathrooms', '/images/villa/master-bath-doorway.webp', false, true, 44
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/master-bath-doorway.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Pebble Basin & Shower', 'Long microcement basin filled with river pebbles, beside the walk-in shower.', 'Master bathroom pebble basin and glass shower at ALAMI Villas', 'Bathrooms', '/images/villa/master-bath-pebble-basin.webp', false, true, 45
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/master-bath-pebble-basin.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Wave Mirror', 'Glowing wave mirror and rope pendants above the pebble basin.', 'Master bathroom backlit wave mirror at ALAMI Villas', 'Bathrooms', '/images/villa/master-bath-wave-mirror.webp', false, true, 46
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/master-bath-wave-mirror.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Veranda to the Pool', 'Teak and rattan lounge chairs under the timber veranda, facing the pool.', 'Covered veranda looking out to the private pool at ALAMI Villas', 'Pool & Courtyard', '/images/villa/veranda-pool-view.webp', false, true, 47
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/veranda-pool-view.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Veranda Lounge & Bar', 'Slab coffee table, lounge chairs and the stone-walled bar beneath the ceiling fan.', 'Veranda lounge and bar counter at ALAMI Villas', 'Pool & Courtyard', '/images/villa/veranda-lounge-bar.webp', false, true, 48
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/veranda-lounge-bar.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Across the Pool', 'The pool, daybed and lantern-lit veranda beneath the clay-tile roof.', 'View across the pool to the veranda at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-to-veranda.webp', false, true, 49
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-to-veranda.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'The Pool Daybed', 'Arched daybed with ALAMI towels beside the pool and garden shower.', 'Poolside daybed with ALAMI Villas towels', 'Pool & Courtyard', '/images/villa/pool-daybed-towels.webp', false, true, 50
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-daybed-towels.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Veranda & Bedroom Doors', 'Teak bar stools, lounge seating and the bedroom opening onto the veranda.', 'Veranda seating with bar and bedroom doors at ALAMI Villas', 'Pool & Courtyard', '/images/villa/veranda-bar-bedroom.webp', false, true, 51
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/veranda-bar-bedroom.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Afternoon on the Veranda', 'Wide view of the veranda lounge, pool and arched daybed.', 'Wide view of the veranda and pool at ALAMI Villas', 'Pool & Courtyard', '/images/villa/veranda-wide-pool.webp', false, true, 52
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/veranda-wide-pool.webp');
