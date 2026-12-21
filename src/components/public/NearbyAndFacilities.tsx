import { BedDouble, Bath, Waves, Users, Leaf, Heart, Wine, Coffee, Plane, Map, MapPin } from 'lucide-react';
import { FACILITIES, NEARBY, roadEstimate } from '@/lib/nearby';

const ICONS = { bed: BedDouble, bath: Bath, pool: Waves, users: Users, leaf: Leaf, heart: Heart, wine: Wine, coffee: Coffee, plane: Plane, map: Map };

export function VillaFacilities() {
  return (
    <section className="py-20 sm:py-24 bg-ivory" aria-labelledby="facilities-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="text-[11px] uppercase tracking-[0.34em] text-champagne font-semibold">At a glance</p>
        <h2 id="facilities-title" className="font-editorial text-4xl sm:text-5xl text-espresso mt-2 mb-10">Villa Facilities &amp; Experiences</h2>
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-sand/70 border border-sand/70">
          {FACILITIES.map((f) => {
            const Icon = ICONS[f.icon];
            return (
              <li key={f.label} className="bg-ivory p-6 flex flex-col gap-3">
                <Icon className="h-6 w-6 text-champagne" aria-hidden />
                <span className="text-sm text-espresso">
                  {'value' in f && <span className="font-editorial text-2xl mr-1.5">{f.value}</span>}
                  {f.label}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-espresso/60 mt-4">Dinners, breakfast, airport pickup and tours are arranged on request — ask us for current prices.</p>
      </div>
    </section>
  );
}

export function NearbyAttractions() {
  const groups = Array.from(new Set(NEARBY.map((p) => p.category)));
  return (
    <section className="py-20 sm:py-24 bg-ivory-dark/40 border-t border-sand/70" aria-labelledby="nearby-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="text-[11px] uppercase tracking-[0.34em] text-champagne font-semibold">Around Mihiripenna</p>
        <h2 id="nearby-title" className="font-editorial text-4xl sm:text-5xl text-espresso mt-2 mb-10">Nearby Attractions</h2>
        <div className="grid gap-10 lg:grid-cols-2">
          {groups.map((g) => (
            <div key={g}>
              <h3 className="text-[11px] uppercase tracking-[0.26em] text-espresso/70 mb-3">{g}</h3>
              <ul className="divide-y divide-sand/70 border-y border-sand/70">
                {NEARBY.filter((p) => p.category === g)
                  .map((p) => ({ ...p, est: roadEstimate(p) }))
                  .sort((a, b) => a.est.km - b.est.km)
                  .map((p) => (
                    <li key={p.name}>
                      <a href={p.maps} target="_blank" rel="noopener noreferrer" className="flex items-start justify-between gap-4 py-3.5 group">
                        <span>
                          <span className="flex items-center gap-1.5 text-espresso group-hover:text-champagne transition"><MapPin className="h-3.5 w-3.5" aria-hidden />{p.name}</span>
                          <span className="block text-xs text-espresso/60 mt-0.5">{p.note}</span>
                        </span>
                        <span className="text-right shrink-0">
                          <span className="block text-sm font-medium text-espresso">≈ {p.est.km} km</span>
                          <span className="block text-[11px] text-espresso/55">~{p.est.minutes} min drive</span>
                        </span>
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="text-xs text-espresso/55 mt-6">Distances and times are approximate from the villa in Mihiripenna and vary with traffic. Tap a place to open Google Maps.</p>
      </div>
    </section>
  );
}
