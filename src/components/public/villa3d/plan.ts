/**
 * ALAMI Villas layout, transcribed from the owner's two-bedroom floor plan.
 * Coordinates are in plan pixels (1536×1024 drawing) and converted to metres.
 * The plan carries no dimensions, so proportions are faithful but not to scale.
 */

export const PX = 1 / 67; // ≈ metres per plan pixel
export const ORIGIN = { x: 30, y: 78 };
export const SITE_W = (1505 - 30) * PX;
export const SITE_D = (980 - 78) * PX;

export const mx = (px: number) => (px - ORIGIN.x) * PX - SITE_W / 2;
export const mz = (py: number) => (py - ORIGIN.y) * PX - SITE_D / 2;

export type Rect = [number, number, number, number]; // x0, y0, x1, y1 in plan px

export interface Room {
  id: string;
  name: string;
  rect: Rect;
  floor: 'cement' | 'teak' | 'grass' | 'paver' | 'deck';
  blurb: string;
  photos: { src: string; alt: string }[];
  view: { pos: [number, number, number]; target: [number, number, number] };
}

export const ROOMS: Room[] = [
  {
    id: 'pool',
    name: 'Concrete Pool & Deck',
    rect: [30, 78, 445, 495],
    floor: 'paver',
    blurb: 'A private concrete pool enclosed by volcanic stone walls and tropical planting, with a teak sun deck and daybed.',
    photos: [
      { src: '/images/villa/pool-float.webp', alt: 'Floating on the private pool' },
      { src: '/images/villa/pool-arch-daybed.webp', alt: 'Arched daybed beside the pool' },
      { src: '/images/villa/pool-arch-daybed-front.webp', alt: 'Volcanic stone arch and daybed' },
      { src: '/images/villa/pool-daybed-shower.webp', alt: 'Daybed and garden shower' },
      { src: '/images/villa/pool-float-shower.webp', alt: 'Pool with the garden shower behind' },
    ],
    view: { pos: [-15, 8.5, 6], target: [-7, 0, -3] },
  },
  {
    id: 'terrace',
    name: 'Bar & Pool Terrace',
    rect: [445, 78, 600, 495],
    floor: 'cement',
    blurb: 'Covered terrace between pool and bedroom, with a bar counter, stools and lounge chairs.',
    photos: [
      { src: '/images/villa/veranda-wide-pool.webp', alt: 'Veranda lounge facing the pool' },
      { src: '/images/villa/veranda-lounge-bar.webp', alt: 'Veranda lounge and stone bar' },
      { src: '/images/villa/terrace-pool-view.webp', alt: 'View from the terrace to the pool' },
      { src: '/images/villa/pool-bar.webp', alt: 'Poolside lounge and bar' },
      { src: '/images/villa/pool-corner-bar.webp', alt: 'Terrace bar beside the stone wall' },
      { src: '/images/villa/veranda-bar-stools.webp', alt: 'Rattan bar stools at the veranda bar' },
      { src: '/images/villa/pool-pavilion.webp', alt: 'Pool pavilion seating' },
    ],
    view: { pos: [-9, 7, 5], target: [-3.2, 0, -3.2] },
  },
  {
    id: 'shower',
    name: 'Open Shower',
    rect: [55, 420, 140, 490],
    floor: 'deck',
    blurb: 'A brass rain shower in the garden beside the pool deck.',
    photos: [{ src: '/images/villa/outdoor-rain-shower.webp', alt: 'Brass rain shower in the garden' }],
    view: { pos: [-15, 5, 3], target: [-10, 0.5, -0.6] },
  },
  {
    id: 'master',
    name: 'Master Bedroom',
    rect: [600, 78, 860, 495],
    floor: 'cement',
    blurb: 'Opens through glass sliding doors directly onto the pool terrace, with an en-suite bathroom.',
    photos: [
      { src: '/images/villa/bedroom-suite.webp', alt: 'Bedroom with arched niche' },
      { src: '/images/villa/bed-platform-front.webp', alt: 'Sculpted microcement platform bed' },
      { src: '/images/villa/bed-pool-view-wide.webp', alt: 'Bedroom opening to the private pool' },
      { src: '/images/villa/bedroom-teak-ceiling.webp', alt: 'Teak ceiling and microcement walls' },
    ],
    view: { pos: [0.5, 9, 4], target: [1.2, 0, -3.5] },
  },
  {
    id: 'bath1',
    name: 'Master Bathroom',
    rect: [860, 78, 1015, 495],
    floor: 'teak',
    blurb: 'En-suite bathroom with walk-in glass shower, microcement vanity and WC.',
    photos: [
      { src: '/images/villa/bathroom-shower-vanity.webp', alt: 'Bathroom with glass shower and stone-filled basin' },
      { src: '/images/villa/master-bath-pebble-basin.webp', alt: 'Pebble basin beside the walk-in shower' },
      { src: '/images/villa/master-bath-stone-wc.webp', alt: 'Volcanic stone wall and floating vanity' },
      { src: '/images/villa/master-bath-rain-shower.webp', alt: 'Brass rain shower' },
    ],
    view: { pos: [3.5, 8.5, 3], target: [3.9, 0, -3.5] },
  },
  {
    id: 'dressing',
    name: 'Dressing Area',
    rect: [1015, 78, 1180, 495],
    floor: 'cement',
    blurb: 'Hallway with hanging space and storage between the two suites.',
    photos: [],
    view: { pos: [6, 8.5, 3], target: [6.3, 0, -3.5] },
  },
  {
    id: 'bath2',
    name: 'Garden Room Bathroom',
    rect: [1180, 78, 1505, 440],
    floor: 'teak',
    blurb: 'Second bathroom with shower, vanity and WC.',
    photos: [
      { src: '/images/villa/garden-bath-wide.webp', alt: 'Garden Room bathroom with vanity and glass shower' },
      { src: '/images/villa/garden-bath-vanity-glow.webp', alt: 'Backlit mirror above the pebble basin' },
      { src: '/images/villa/garden-bath-shower.webp', alt: 'Walk-in rain shower' },
    ],
    view: { pos: [9.5, 8.5, 3], target: [9.3, 0, -3.8] },
  },
  {
    id: 'garden-room',
    name: 'Garden Room',
    rect: [1180, 440, 1505, 820],
    floor: 'cement',
    blurb: 'Second bedroom, opening through full-height sliding glass onto the garden.',
    photos: [
      { src: '/images/villa/garden-room-evening.webp', alt: 'Garden Room in evening light' },
      { src: '/images/villa/garden-room-bed-window.webp', alt: 'Bed facing the tropical garden' },
      { src: '/images/villa/garden-room-headboard.webp', alt: 'Curved headboard with rattan pendants' },
      { src: '/images/villa/garden-room-teak-doors.webp', alt: 'Garden Room through teak doors' },
    ],
    view: { pos: [11, 8, 10], target: [9.3, 0, 2.2] },
  },
  {
    id: 'living',
    name: 'Living & Dining',
    rect: [600, 495, 1180, 820],
    floor: 'cement',
    blurb: 'The heart of the villa — lounge beneath illuminated arched niches and a dining table, opening to the garden.',
    photos: [
      { src: '/images/villa/living-niches-lounge.webp', alt: 'Lounge beneath illuminated arches' },
      { src: '/images/villa/living-dining-wide.webp', alt: 'Open-plan living and dining' },
      { src: '/images/villa/dining-courtyard.webp', alt: 'Dining table opening to the garden' },
      { src: '/images/villa/living-open-doors.webp', alt: 'Living room opening onto the courtyard' },
    ],
    view: { pos: [3, 9, 11.5], target: [3, 0, 2] },
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    rect: [600, 495, 700, 695],
    floor: 'cement',
    blurb: 'Fully fitted private kitchen with hob, sink and refrigerator.',
    photos: [
      { src: '/images/villa/kitchen-full.webp', alt: 'Fully equipped kitchen' },
      { src: '/images/villa/kitchen-window.webp', alt: 'Cooker and worktop beneath the window' },
      { src: '/images/villa/kitchen.webp', alt: 'Villa kitchen' },
    ],
    view: { pos: [-1.5, 6.5, 6.5], target: [-0.2, 0, 1] },
  },
  {
    id: 'entrance',
    name: 'Private Entrance',
    rect: [505, 495, 600, 880],
    floor: 'cement',
    blurb: 'Private entrance from the parking court into the villa.',
    photos: [{ src: '/images/villa/teak-entrance.webp', alt: 'Teak entrance and dining' }],
    view: { pos: [-4, 6.5, 10], target: [-2.6, 0, 3] },
  },
  {
    id: 'parking',
    name: 'Private Parking',
    rect: [30, 495, 505, 980],
    floor: 'grass',
    blurb: 'Secure parking behind a remote-controlled roller door, with a separate side entrance.',
    photos: [
      { src: '/images/villa/parking-car-shutter.webp', alt: 'Car parked in the private courtyard' },
      { src: '/images/villa/parking-courtyard-palms.webp', alt: 'Stone-paved parking courtyard' },
      { src: '/images/villa/street-arched-gate.webp', alt: 'Arched teak door and vehicle gate' },
      { src: '/images/villa/entrance-signage.webp', alt: 'ALAMI Villas sign and arched gateway' },
    ],
    view: { pos: [-14, 9, 14], target: [-7.5, 0, 3.5] },
  },
  {
    id: 'garden',
    name: 'Garden',
    rect: [600, 820, 1505, 935],
    floor: 'grass',
    blurb: 'A planted garden strip running along the living room and garden room.',
    photos: [],
    view: { pos: [6, 6, 15], target: [6, 0, 5] },
  },
];

/** Interior walls & façade: [x0, y0, x1, y1, kind] */
export type WallKind = 'wall' | 'glass' | 'stone' | 'low';
export const WALLS: [number, number, number, number, WallKind][] = [
  // Building envelope
  [600, 78, 1505, 78, 'wall'],
  [1505, 78, 1505, 820, 'wall'],
  [750, 820, 1180, 820, 'glass'],
  [1180, 820, 1505, 820, 'glass'],
  [505, 495, 505, 800, 'wall'],
  [505, 880, 750, 880, 'wall'],
  [750, 820, 750, 880, 'wall'],
  [600, 78, 600, 495, 'glass'],
  [505, 495, 600, 495, 'glass'],
  // Internal
  [600, 495, 785, 495, 'wall'],
  [860, 495, 1180, 495, 'wall'],
  [860, 78, 860, 410, 'wall'],
  [1015, 78, 1015, 495, 'wall'],
  [1180, 78, 1180, 410, 'wall'],
  [1180, 470, 1180, 820, 'wall'],
  [1260, 440, 1505, 440, 'wall'],
  [690, 560, 690, 800, 'wall'],
  // Courtyard & site boundary
  [30, 78, 600, 78, 'stone'],
  [30, 78, 30, 495, 'stone'],
  [30, 540, 30, 975, 'low'],
  [30, 975, 520, 975, 'low'],
  [790, 935, 1505, 935, 'low'],
  [1505, 820, 1505, 935, 'low'],
];

export const ROOF_FOOTPRINTS: Rect[] = [
  [590, 70, 1515, 830],
  [440, 70, 600, 500],
];

export const TOUR = [
  { title: 'The villa', text: 'One private two-bedroom villa, wrapped around its own courtyard pool.', view: { pos: [15, 17, 19], target: [0, 0, 0.3] }, roof: 1 },
  { title: 'Lift the roof', text: 'Two suites, a living pavilion and a pool terrace — all on one level.', view: { pos: [4, 23, 15], target: [0, 0, -0.3] }, roof: 0 },
  { title: 'Living & dining', text: 'Arrive through the private entrance into the living room and kitchen.', view: { pos: [4.5, 11, 12], target: [1.8, 0, 1.6] }, roof: 0 },
  { title: 'Two suites', text: 'The master bedroom and garden room, each with its own bathroom.', view: { pos: [6.5, 13.5, 4.5], target: [4.6, 0, -3.2] }, roof: 0 },
  { title: 'Pool & terrace', text: 'Glass doors open onto the bar terrace, pool deck and garden shower.', view: { pos: [-7, 13, 6.5], target: [-7.2, 0, -3.4] }, roof: 0 },
] as const;
