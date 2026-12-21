-- Bedroom photographs (idempotent)
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Sculpted Platform Bed', 'Hand-trowelled microcement platform bed lit by woven rattan pendants.', 'Platform bed with rattan pendant lamps in the ALAMI Villas bedroom', 'Bedrooms', '/images/villa/bed-platform-front.webp', false, true, 19
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bed-platform-front.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Bedroom Opening to the Pool', 'Sliding glass doors frame the private pool and tropical garden from the bed.', 'Bedroom with sliding doors opening to the private pool at ALAMI Villas', 'Bedrooms', '/images/villa/bed-pool-view-wide.webp', false, true, 20
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bed-pool-view-wide.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Bedroom to En-suite', 'Teak-framed doorway leading to the stone-clad en-suite vanity.', 'Teak doorway from the bedroom to the en-suite bathroom at ALAMI Villas', 'Bedrooms', '/images/villa/bedroom-bathroom-doorway.webp', false, true, 21
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bedroom-bathroom-doorway.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Teak Ceiling & Microcement', 'Warm teak ceiling above grey microcement walls and the platform bed.', 'Bedroom with teak ceiling and microcement walls at ALAMI Villas', 'Bedrooms', '/images/villa/bedroom-teak-ceiling.webp', false, true, 22
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bedroom-teak-ceiling.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Stone & Microcement Vanity', 'Volcanic stone wall, sculpted mirror and woven pendant lights above the vanity.', 'En-suite vanity with volcanic stone and woven pendants at ALAMI Villas', 'Bathrooms', '/images/villa/bathroom-stone-vanity.webp', false, true, 23
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bathroom-stone-vanity.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Welcome by the Pool', 'Towel swans on the bed with the pool glowing beyond the glass doors.', 'Bed with towel swans looking out to the private pool at ALAMI Villas', 'Bedrooms', '/images/villa/bed-towel-swans-pool.webp', false, true, 24
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bed-towel-swans-pool.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Framed by Teak Doors', 'The bed, warm pendants and en-suite seen through carved teak doors.', 'Bedroom seen through teak doors at ALAMI Villas', 'Bedrooms', '/images/villa/bed-teak-doors-frame.webp', false, true, 25
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bed-teak-doors-frame.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Bed, Pool & Garden', 'Rattan armchairs and the pool terrace just beyond the bed.', 'Bed with view of pool terrace and garden at ALAMI Villas', 'Bedrooms', '/images/villa/bed-swans-pool-garden.webp', false, true, 26
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bed-swans-pool-garden.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Lamp, Armchair & Pool Light', 'Floor lamp, rattan armchair and sliding doors to the pool terrace.', 'Bedroom with floor lamp and rattan armchair at ALAMI Villas', 'Bedrooms', '/images/villa/bedroom-lamp-armchair.webp', false, true, 27
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bedroom-lamp-armchair.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Bedroom from the Terrace', 'Looking from the pool terrace through teak doors into the bedroom.', 'Bedroom viewed from the terrace through teak sliding doors at ALAMI Villas', 'Bedrooms', '/images/villa/bedroom-sliding-doors-entry.webp', false, true, 28
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bedroom-sliding-doors-entry.webp');
