-- Parking, kitchen, living and pool photographs (idempotent)
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Private Parking Courtyard', 'Stone-paved courtyard behind the gate, walled with bamboo and coconut palms.', 'Private stone-paved parking courtyard at ALAMI Villas', 'Arrival', '/images/villa/parking-courtyard-palms.webp', false, true, 53
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/parking-courtyard-palms.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Secure Off-road Parking', 'Space for a car inside the walls, behind a roller-shutter gate.', 'Car parked in the private courtyard at ALAMI Villas', 'Arrival', '/images/villa/parking-car-shutter.webp', false, true, 54
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/parking-car-shutter.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Roller-shutter Gate', 'The vehicle gate seen from the stone courtyard inside.', 'Roller-shutter vehicle gate inside ALAMI Villas', 'Arrival', '/images/villa/parking-shutter-gate.webp', false, true, 55
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/parking-shutter-gate.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'From the Lane', 'Arched teak door and vehicle gate on Dahmruwan Mawatha.', 'ALAMI Villas street front with arched teak door', 'Arrival', '/images/villa/street-arched-gate.webp', false, true, 56
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/street-arched-gate.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'The Villa Kitchen', 'Gas cooker and oven, fridge, sink and black granite worktops.', 'Fully equipped kitchen at ALAMI Villas', 'Kitchen & Details', '/images/villa/kitchen-full.webp', false, true, 57
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/kitchen-full.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Kitchen Worktop & Window', 'Cooker, kettle, moka pot and knife block beneath a teak window.', 'Kitchen cooker and worktop at ALAMI Villas', 'Kitchen & Details', '/images/villa/kitchen-window.webp', false, true, 58
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/kitchen-window.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Living Room Opening', 'Teak doors fold open from the living and dining room onto the stone courtyard.', 'Living and dining room opening onto the courtyard at ALAMI Villas', 'Living & Dining', '/images/villa/living-open-doors.webp', false, true, 59
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/living-open-doors.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'The Arched Daybed', 'Volcanic stone arch and lounge daybed at the edge of the pool.', 'Arched stone daybed beside the pool at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-arch-daybed-front.webp', false, true, 60
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-arch-daybed-front.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Daybed & Garden Shower', 'Poolside daybed, bamboo ladder and the brass garden shower.', 'Poolside daybed and outdoor shower at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-daybed-shower.webp', false, true, 61
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-daybed-shower.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'The Veranda Bar', 'Rattan bar stools at a microcement counter against volcanic stone.', 'Veranda bar counter with rattan stools at ALAMI Villas', 'Pool & Courtyard', '/images/villa/veranda-bar-stools.webp', false, true, 62
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/veranda-bar-stools.webp');
