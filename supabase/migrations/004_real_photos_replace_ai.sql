-- Replace AI-generated imagery with the owner's real photographs (idempotent)
UPDATE website_content SET
  hero_desktop_image = '/images/villa/pool-pavilion.webp',
  hero_mobile_image  = '/images/villa/pool-arch-daybed.webp',
  hero_video_url     = '/video/alami-curtains.mp4'
WHERE id = 1;

UPDATE experiences SET image_url = '/images/villa/pool-arch-daybed.webp' WHERE image_url = '/images/editorial/candlelight-dinner.webp';
UPDATE experiences SET image_url = '/images/villa/pool-fruit-welcome.webp' WHERE image_url = '/images/editorial/morning-breakfast.webp';
UPDATE experiences SET image_url = '/images/villa/entrance-signage.webp',
  title = 'Arrive in Mihiripenna',
  description = 'A private arched gateway on Dahmruwan Mawatha, a short way from Sri Lanka''s southern coast and the old city of Galle.'
  WHERE image_url = '/images/editorial/mihiripenna-coast.webp';

DELETE FROM gallery_assets WHERE image_url IN (
  '/images/editorial/hero-desktop.webp', '/images/editorial/hero-mobile.webp',
  '/images/editorial/mihiripenna-coast.webp', '/images/editorial/candlelight-dinner.webp',
  '/images/editorial/morning-breakfast.webp', '/images/editorial/hospitality-detail.webp'
);
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Arched Pool Daybed', 'Cushioned daybed set into a stone-backed arch beside the pool.', 'Arched daybed alcove beside the ALAMI Villas pool', 'Pool & Courtyard', '/images/villa/pool-arch-daybed.webp', true, true, 11
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-arch-daybed.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Daybed & Teak Steps', 'Teak deck steps rising to the arched daybed and pool edge.', 'Teak steps and daybed beside the pool at ALAMI Villas', 'Pool & Courtyard', '/images/villa/daybed-arch-pool.webp', true, true, 12
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/daybed-arch-pool.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Pool Terrace Bar', 'Microcement bar and rattan stool at the corner of the pool terrace.', 'Pool terrace bar with stone wall at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-corner-bar.webp', true, true, 13
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-corner-bar.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Palms Above the Pool', 'Coconut palms and banana leaves above the stone-walled pool.', 'Floating in the pool beneath coconut palms at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-float-palms.webp', true, true, 14
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-float-palms.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Garden Shower & Pool', 'The brass garden shower at the far end of the pool.', 'Pool float with the garden shower behind at ALAMI Villas', 'Pool & Courtyard', '/images/villa/pool-float-shower.webp', true, true, 15
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/pool-float-shower.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'En-suite Bathroom', 'Walk-in glass shower, stone-filled basin and teak floor.', 'Bathroom with glass shower and microcement vanity at ALAMI Villas', 'Bathrooms', '/images/villa/bathroom-shower-vanity.webp', true, true, 16
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/bathroom-shower-vanity.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'Vanity Beneath Rattan Pendants', 'Backlit mirror, rattan pendants and volcanic stone.', 'Bathroom vanity with rattan pendants and stone wall at ALAMI Villas', 'Bathrooms', '/images/villa/powder-room-vanity.webp', true, true, 17
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/powder-room-vanity.webp');
INSERT INTO gallery_assets (title, caption, alt_text, category, image_url, is_featured, is_factual_property_photo, sort_order)
SELECT 'The ALAMI Entrance', 'Teak sign and arched gateway on Dahmruwan Mawatha.', 'ALAMI Villas sign at the arched entrance gate', 'Arrival', '/images/villa/entrance-signage.webp', true, true, 18
WHERE NOT EXISTS (SELECT 1 FROM gallery_assets WHERE image_url = '/images/villa/entrance-signage.webp');
