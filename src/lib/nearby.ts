/** Villa location (Mihiripenna, Galle) and nearby places. Distances are straight-line estimates. */
export const VILLA_COORDS = { lat: 6.0008464, lng: 80.2697653 };

export interface NearbyPlace {
  name: string;
  category: 'Beaches' | 'Sights' | 'Hotels & beach clubs' | 'Food & takeaway';
  note: string;
  lat: number;
  lng: number;
  maps: string;
}

export const NEARBY: NearbyPlace[] = [
  { name: 'Dalawella Beach', category: 'Beaches', note: 'Palm rope swing, natural rock pool and sea turtles', lat: 5.9995953, lng: 80.2636684, maps: 'https://maps.google.com/maps?cid=6901995126480101747' },
  { name: 'Unawatuna Beach', category: 'Beaches', note: 'Calm golden bay for swimming and snorkelling', lat: 6.0096861, lng: 80.248424, maps: 'https://maps.google.com/maps?cid=2003997860082611478' },
  { name: 'Jungle Beach', category: 'Beaches', note: 'Secluded cove below Rumassala, clear water', lat: 6.0186943, lng: 80.2394104, maps: 'https://maps.google.com/maps?cid=18315804243453491783' },
  { name: 'Dewata Beach', category: 'Beaches', note: 'Gentle waves, good for beginner surfing', lat: 6.0317825, lng: 80.2389956, maps: 'https://maps.google.com/maps?cid=3984779426841727095' },
  { name: 'Japanese Peace Pagoda', category: 'Sights', note: 'Hilltop views over the ocean and Galle harbour', lat: 6.016035, lng: 80.2381783, maps: 'https://maps.google.com/maps?cid=17466916246250584019' },
  { name: 'Galle Fort (UNESCO)', category: 'Sights', note: 'Dutch ramparts, lighthouse, cafés and boutiques', lat: 6.0262, lng: 80.2172, maps: 'https://maps.google.com/?q=Galle+Fort' },
  { name: 'Angel Beach Unawatuna', category: 'Hotels & beach clubs', note: 'Beach club and dining on Dalawella', lat: 6.003407, lng: 80.257743, maps: 'https://maps.google.com/maps?cid=9167222736801760314' },
  { name: 'Jayaa Beach', category: 'Hotels & beach clubs', note: 'Beachfront hotel in Thalpe', lat: 5.9998859, lng: 80.265092, maps: 'https://maps.google.com/maps?cid=8721354061781720389' },
  { name: 'Blue Sky Beach Resort', category: 'Hotels & beach clubs', note: 'Beach resort with pool, Thalpe', lat: 5.9996674, lng: 80.2658635, maps: 'https://maps.google.com/maps?cid=16373293158755522281' },
  { name: 'Mass Eco Cabana', category: 'Hotels & beach clubs', note: 'Garden resort with Ayurveda, Mihiripenna', lat: 6.0041855, lng: 80.2721772, maps: 'https://maps.google.com/maps?cid=9349552768542947500' },
  { name: "Domino's Pizza Unawatuna", category: 'Food & takeaway', note: 'Dine-in, takeaway and delivery', lat: 6.0213588, lng: 80.2477834, maps: 'https://maps.google.com/maps?cid=7274162741887431730' },
  { name: 'Pizza Hut Megalle', category: 'Food & takeaway', note: 'Matara Road, Galle', lat: 6.0341554, lng: 80.2347593, maps: 'https://maps.google.com/maps?cid=10381481231748198240' },
  { name: 'KFC Thanipolgaha', category: 'Food & takeaway', note: 'Galle (new branch)', lat: 6.0457593, lng: 80.2241142, maps: 'https://maps.google.com/maps?cid=11204230729171844537' },
  { name: 'KFC Galle', category: 'Food & takeaway', note: 'Wakwella Road, Galle town', lat: 6.0351714, lng: 80.2171281, maps: 'https://maps.google.com/maps?cid=12624652109476155217' },
];

export function distanceKm(lat: number, lng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat - VILLA_COORDS.lat);
  const dLng = toRad(lng - VILLA_COORDS.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(VILLA_COORDS.lat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Rough road distance (~1.3× straight line) and drive time at ~25 km/h coastal traffic. */
export function roadEstimate(p: { lat: number; lng: number }) {
  const km = Math.max(0.3, distanceKm(p.lat, p.lng) * 1.3);
  return { km: Math.round(km * 10) / 10, minutes: Math.max(2, Math.round((km / 25) * 60)) };
}

export const FACILITIES = [
  { label: 'Bedrooms', value: '02', icon: 'bed' },
  { label: 'Bathrooms', value: '02', icon: 'bath' },
  { label: 'Private swimming pool', icon: 'pool' },
  { label: 'Maximum guests', value: '04', icon: 'users' },
  { label: 'Tropical garden', icon: 'leaf' },
  { label: 'Honeymoon experience', icon: 'heart' },
  { label: 'Romantic dinner', icon: 'wine' },
  { label: 'Breakfast', icon: 'coffee' },
  { label: 'Airport pickup', icon: 'plane' },
  { label: 'Tours & experiences', icon: 'map' },
] as const;
