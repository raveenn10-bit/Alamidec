-- Garden Room photographs (idempotent)
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Garden Room Bed', 'White linen beneath rattan pendants, with the tropical garden through the glass.', 'Garden Room bed facing the tropical garden at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-bed-window.webp', false, true, 29
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-bed-window.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Microcement Platform Bed', 'Sculpted platform and steps leading to glass doors onto the garden.', 'Garden Room platform bed and garden doors at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-platform.webp', false, true, 30
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-platform.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Mirror, Lamp & En-suite', 'Organic teak mirror and floor lamp, with the en-suite beyond.', 'Garden Room with organic mirror and floor lamp at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-mirror-lamp.webp', false, true, 31
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-mirror-lamp.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Bedside Reading Corner', 'Rattan pendant, curved headboard and a teak armchair by the garden doors.', 'Garden Room bedside and teak armchair at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-bedside-armchair.webp', false, true, 32
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-bedside-armchair.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Curved Headboard', 'Symmetrical rattan pendants glowing over the curved microcement headboard.', 'Garden Room bed with curved headboard and rattan pendants at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-headboard.webp', false, true, 33
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-headboard.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Garden Corner', 'Teak armchair and tree-stump table beside the open garden door.', 'Teak armchair and stump side table in the Garden Room at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-armchair-corner.webp', false, true, 34
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-armchair-corner.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Garden Room at Dusk', 'Warm lamplight and the floating platform bed opening onto the garden.', 'Garden Room in evening light at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-evening.webp', false, true, 35
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-evening.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Through the Teak Doors', 'The Garden Room seen from outside through carved teak doors.', 'Garden Room viewed through teak doors at ALAMI Villas', 'Bedrooms', '/images/villa/garden-room-teak-doors.webp', false, true, 36
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/garden-room-teak-doors.webp');
