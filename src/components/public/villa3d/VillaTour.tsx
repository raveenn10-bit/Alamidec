'use client';

import { BrandName } from "../Brand";
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, Map as MapIcon, X } from 'lucide-react';
import Photo from '../Photo';
import { ROOMS, TOUR, mx, mz, PX } from './plan';

gsap.registerPlugin(ScrollTrigger);

type V3 = [number, number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

function roomView(id: string): { pos: V3; target: V3 } {
  const r = ROOMS.find((x) => x.id === id)!;
  const tx = (mx(r.rect[0]) + mx(r.rect[2])) / 2;
  const tz = (mz(r.rect[1]) + mz(r.rect[3])) / 2;
  const span = Math.max((r.rect[2] - r.rect[0]) * PX, (r.rect[3] - r.rect[1]) * PX);
  const dist = Math.max(7, span * 1.4);
  return { pos: [tx + dist * 0.3, dist * 1.25, tz + dist * 0.8], target: [tx, 0, tz] };
}

const PICKABLE = ROOMS.filter((r) => r.id !== 'shower');

export default function VillaTour({ standalone = false }: { standalone?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stage, setStage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [showPlan, setShowPlan] = useState(false);
  const [desktop, setDesktop] = useState(false);

  // Mutable state shared with the render loop
  const live = useRef({ progress: 0, selected: null as string | null, yaw: 0, highlight: null as ((id: string | null) => void) | null, kick: () => {} });

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const set = () => setDesktop(mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);

  /* ── Lazy-initialise Three.js when the section approaches ── */
  useEffect(() => {
    const host = canvasHost.current;
    const section = sectionRef.current;
    if (!host || !section) return;
    let disposed = false;
    let cleanup: (() => void) | null = null;

    const start = async () => {
      try {
        const THREE = await import('three');
        const { buildVilla } = await import('./buildScene');
        if (disposed) return;

        const test = document.createElement('canvas');
        if (!(test.getContext('webgl2') || test.getContext('webgl'))) throw new Error('no webgl');

        const isDesktop = window.innerWidth >= 1024;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, isDesktop ? 1.75 : 1.5));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.style.touchAction = isDesktop ? 'auto' : 'pan-y';
        renderer.domElement.setAttribute('aria-label', 'Interactive 3D model of the ALAMI Villas floor plan');
        renderer.domElement.setAttribute('role', 'img');
        host.appendChild(renderer.domElement);

        const villa = buildVilla(isDesktop ? 'high' : 'low');
        const camera = new THREE.PerspectiveCamera(isDesktop ? 34 : 42, 1, 0.1, 200);
        const curPos = new THREE.Vector3(...TOUR[0].view.pos);
        const curTarget = new THREE.Vector3(...TOUR[0].view.target);
        const wantPos = new THREE.Vector3();
        const wantTarget = new THREE.Vector3();
        let roofT = 1;
        live.current.highlight = villa.highlight;

        const resize = () => {
          const { clientWidth: w, clientHeight: h } = host;
          renderer.setSize(w, h, false);
          renderer.domElement.style.width = '100%';
          renderer.domElement.style.height = '100%';
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);

        // Picking
        const ray = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const pick = (e: PointerEvent) => {
          const rect = renderer.domElement.getBoundingClientRect();
          ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
          ray.setFromCamera(ndc, camera);
          const hit = ray.intersectObjects(villa.roomMeshes, false).find((h) => h.object.visible);
          return hit ? (hit.object.userData.roomId as string) : null;
        };

        let dragging = false;
        let dragX = 0;
        let moved = 0;
        const onDown = (e: PointerEvent) => {
          dragging = true;
          dragX = e.clientX;
          moved = 0;
        };
        const onMove = (e: PointerEvent) => {
          if (dragging && e.pointerType === 'mouse' ? e.buttons === 1 : dragging) {
            const dx = e.clientX - dragX;
            dragX = e.clientX;
            moved += Math.abs(dx);
            if (moved > 4) live.current.yaw += dx * 0.006;
            live.current.kick();
          }
          if (e.pointerType === 'mouse') {
            const id = pick(e);
            const rect = renderer.domElement.getBoundingClientRect();
            setHover(id ? { id, x: e.clientX - rect.left, y: e.clientY - rect.top } : null);
            renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
            if (!live.current.selected) villa.highlight(id);
            live.current.kick();
          }
        };
        const onUp = (e: PointerEvent) => {
          dragging = false;
          if (moved < 6) {
            const id = pick(e);
            if (id) {
              setSelected(id === 'shower' ? 'shower' : id);
            }
          }
        };
        const onLeave = () => {
          dragging = false;
          setHover(null);
          if (!live.current.selected) villa.highlight(null);
        };
        renderer.domElement.addEventListener('pointerdown', onDown);
        renderer.domElement.addEventListener('pointermove', onMove);
        renderer.domElement.addEventListener('pointerup', onUp);
        renderer.domElement.addEventListener('pointerleave', onLeave);

        // Render loop — only while visible, and settles to idle when nothing moves
        let visible = true;
        let raf = 0;
        let idleFrames = 0;
        const clock = new THREE.Clock();
        const io = new IntersectionObserver(([en]) => {
          visible = en.isIntersecting;
          if (visible) loop();
        });
        io.observe(host);

        const loop = () => {
          cancelAnimationFrame(raf);
          if (!visible || disposed) return;
          const t = clock.getElapsedTime();
          const L = live.current;
          if (L.selected) {
            const v = roomView(L.selected);
            wantPos.set(...v.pos);
            wantTarget.set(...v.target);
          } else {
            const s = L.progress * (TOUR.length - 1);
            const i = Math.min(TOUR.length - 2, Math.floor(s));
            const f = ease(s - i);
            const a = TOUR[i], b = TOUR[i + 1];
            wantPos.set(lerp(a.view.pos[0], b.view.pos[0], f), lerp(a.view.pos[1], b.view.pos[1], f), lerp(a.view.pos[2], b.view.pos[2], f));
            wantTarget.set(lerp(a.view.target[0], b.view.target[0], f), lerp(a.view.target[1], b.view.target[1], f), lerp(a.view.target[2], b.view.target[2], f));
          }
          // Narrow (portrait) screens: pull the camera back so the villa fits
          if (camera.aspect < 1.2) {
            const f = Math.min(2.3, 1.25 / camera.aspect);
            wantPos.sub(wantTarget).multiplyScalar(f).add(wantTarget);
          }
          // Orbit offset from dragging
          if (L.yaw) {
            const off = wantPos.clone().sub(wantTarget);
            off.applyAxisAngle(new THREE.Vector3(0, 1, 0), L.yaw);
            wantPos.copy(wantTarget).add(off);
          }
          const roofWant = L.selected ? 0 : (() => {
            const s = L.progress * (TOUR.length - 1);
            return s < 1 ? 1 - ease(Math.min(1, s)) : 0;
          })();
          const k = reduced ? 1 : 0.07;
          curPos.lerp(wantPos, k);
          curTarget.lerp(wantTarget, k);
          roofT += (roofWant - roofT) * (reduced ? 1 : 0.08);
          villa.roof.position.y = (1 - roofT) * 6;
          villa.roof.children.forEach((c) => {
            const mat = (c as import('three').Mesh).material as import('three').MeshStandardMaterial;
            mat.opacity = roofT;
          });
          villa.roof.visible = roofT > 0.02;
          // Cut interior walls down to model height once the roof lifts
          const cutScale = 0.45 + 0.55 * roofT;
          villa.walls.children.forEach((o) => {
            if (o.userData.cut) {
              o.scale.y = cutScale;
              o.position.y = (o.userData.h * cutScale) / 2 + 0.12;
            } else if (o.userData.cutGroup) {
              o.scale.y = cutScale;
            }
          });
          camera.position.copy(curPos);
          camera.lookAt(curTarget);
          if (!reduced) villa.update(t);
          renderer.render(villa.scene, camera);

          const settled = curPos.distanceTo(wantPos) < 0.01 && Math.abs(roofT - roofWant) < 0.01;
          idleFrames = settled ? idleFrames + 1 : 0;
          if (idleFrames < 90 || (!reduced && isDesktop)) raf = requestAnimationFrame(loop);
        };
        live.current.kick = () => {
          idleFrames = 0;
          loop();
        };
        loop();
        setReady(true);

        cleanup = () => {
          cancelAnimationFrame(raf);
          io.disconnect();
          ro.disconnect();
          renderer.domElement.removeEventListener('pointerdown', onDown);
          renderer.domElement.removeEventListener('pointermove', onMove);
          renderer.domElement.removeEventListener('pointerup', onUp);
          renderer.domElement.removeEventListener('pointerleave', onLeave);
          villa.scene.traverse((o) => {
            const mesh = o as import('three').Mesh;
            mesh.geometry?.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
            mats.forEach((mm) => {
              (mm as import('three').MeshStandardMaterial).map?.dispose();
              mm.dispose();
            });
          });
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    };

    const near = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting) {
          near.disconnect();
          start();
        }
      },
      { rootMargin: '600px 0px' }
    );
    near.observe(section);

    return () => {
      disposed = true;
      near.disconnect();
      cleanup?.();
    };
  }, []);

  /* ── Scroll-driven tour (desktop: pinned; reversible) ── */
  useEffect(() => {
    const section = sectionRef.current;
    const stageEl = stageRef.current;
    if (!section || !stageEl || !desktop) return;
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=320%',
      pin: stageEl,
      scrub: true,
      refreshPriority: 1,
      onUpdate: (self) => {
        live.current.progress = self.progress;
        setStage(Math.round(self.progress * (TOUR.length - 1)));
        live.current.kick();
      },
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => st.kill();
  }, [desktop]);

  useEffect(() => {
    live.current.selected = selected;
    live.current.highlight?.(selected);
    if (selected) live.current.yaw = 0;
    live.current.kick();
  }, [selected]);

  const goStage = useCallback((i: number) => {
    const n = Math.max(0, Math.min(TOUR.length - 1, i));
    setSelected(null);
    setStage(n);
    live.current.progress = n / (TOUR.length - 1);
    live.current.yaw = 0;
    live.current.kick();
  }, []);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const room = selected ? ROOMS.find((r) => r.id === selected) : null;
  const tourStep = TOUR[stage];

  return (
    <section ref={sectionRef} aria-label="Explore the villa layout in 3D" className="relative bg-[#efe7da] text-espresso">
      <div ref={stageRef} className={`relative w-full overflow-hidden ${standalone ? 'h-[calc(100svh-0px)]' : 'h-[100svh]'} min-h-[560px]`}>
        <div ref={canvasHost} className="absolute inset-0" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#efe7da] via-[#efe7da]/80 to-transparent sm:inset-y-0 sm:right-auto sm:h-full sm:w-[46%] sm:bg-gradient-to-r" style={{ maskImage: 'linear-gradient(to bottom, black 0%, black 45%, transparent 75%)' }} />

        {!ready && !failed && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="eyebrow animate-pulse text-espresso/50">Building the villa…</p>
          </div>
        )}
        {failed && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="relative aspect-[3/2] w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl">
              <Photo src="/images/villa/floor-plan.webp" alt="ALAMI Villas two-bedroom floor plan" sizes="100vw" className="object-contain" />
            </div>
          </div>
        )}

        {/* Tour caption */}
        <div className="pointer-events-none absolute left-5 top-24 z-10 max-w-sm sm:left-10 lg:top-28">
          <p className="eyebrow flex items-center gap-4 text-olive">
            <span className="font-editorial text-base normal-case italic tracking-normal">0{stage + 1}</span>
            <span className="h-px w-10 bg-olive/40" />
            Walk the plan
          </p>
          <h2 key={tourStep.title} className="tour-fade mt-5 font-editorial text-5xl leading-[0.95] sm:text-6xl">
            {tourStep.title}
          </h2>
          <p key={tourStep.text} className="tour-fade mt-4 text-[15px] leading-relaxed text-espresso/70">
            {tourStep.text}
          </p>
        </div>

        {/* Progress + controls */}
        <div className="absolute bottom-5 left-5 right-5 z-10 flex flex-col gap-4 sm:bottom-8 sm:left-10 sm:right-10">
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {PICKABLE.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelected(r.id)}
                onMouseEnter={() => !selected && live.current.highlight?.(r.id)}
                onMouseLeave={() => !selected && live.current.highlight?.(null)}
                className={`shrink-0 rounded-full border px-4 py-2 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                  selected === r.id ? 'border-espresso bg-espresso text-ivory' : 'border-espresso/20 bg-ivory/80 text-espresso/80 backdrop-blur hover:border-champagne hover:text-espresso'
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {TOUR.map((t, i) => (
                <button
                  key={t.title}
                  type="button"
                  aria-label={`Tour step ${i + 1}: ${t.title}`}
                  onClick={() => (desktop ? window.scrollTo({ top: (sectionRef.current?.offsetTop || 0) + (i / (TOUR.length - 1)) * window.innerHeight * 3.2, behavior: 'smooth' }) : goStage(i))}
                  className={`h-1.5 rounded-full transition-all duration-500 ${i === stage && !selected ? 'w-10 bg-champagne' : 'w-4 bg-espresso/20 hover:bg-espresso/40'}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              {!desktop && (
                <>
                  <button type="button" aria-label="Previous view" onClick={() => goStage(stage - 1)} className="rounded-full border border-espresso/20 bg-ivory/80 p-2.5">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label="Next view" onClick={() => goStage(stage + 1)} className="rounded-full border border-espresso/20 bg-ivory/80 p-2.5">
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowPlan(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-espresso/20 bg-ivory/80 px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] backdrop-blur hover:border-champagne"
              >
                <MapIcon className="h-3.5 w-3.5" /> 2D plan
              </button>
            </div>
          </div>
          <p className="text-[10px] text-espresso/45">Illustrative layout based on the villa floor plan — not to scale. Drag to turn · select a room to look inside.</p>
        </div>

        {/* Hover label */}
        {hover && !selected && (
          <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[140%] rounded-full bg-espresso px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-ivory shadow-lg" style={{ left: hover.x, top: hover.y }}>
            {ROOMS.find((r) => r.id === hover.id)?.name}
          </div>
        )}

        {/* Room panel */}
        {room && (
          <aside
            role="dialog"
            aria-label={room.name}
            className="tour-panel absolute bottom-0 right-0 top-auto z-20 max-h-[62%] w-full overflow-y-auto rounded-t-[28px] bg-ivory p-6 shadow-2xl sm:bottom-8 sm:right-8 sm:top-28 sm:max-h-none sm:w-[380px] sm:rounded-[28px]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow text-champagne"><BrandName /></p>
                <h3 className="mt-2 font-editorial text-3xl leading-tight">{room.name}</h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close room details" className="rounded-full border border-espresso/15 p-2 hover:border-champagne">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-espresso/75">{room.blurb}</p>
            {room.photos.length > 0 && (
              <div className="mt-5 space-y-3">
                {room.photos.map((ph, i) => (
                  <div key={ph.src} className={`relative overflow-hidden ${i === 0 ? 'arch aspect-[4/3.6]' : 'aspect-[4/3] rounded-2xl'}`}>
                    <Photo src={ph.src} alt={ph.alt} sizes="380px" />
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* 2D plan */}
        {showPlan && (
          <div role="dialog" aria-modal="true" aria-label="Floor plan" className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso/90 p-4" onClick={() => setShowPlan(false)}>
            <div className="relative aspect-[3/2] w-full max-w-5xl overflow-hidden rounded-2xl bg-white">
              <Photo src="/images/villa/floor-plan.webp" alt="ALAMI Villas two-bedroom floor plan" sizes="100vw" className="object-contain" />
            </div>
            <button type="button" aria-label="Close plan" className="absolute right-4 top-4 rounded-full border border-ivory/30 p-3 text-ivory">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
