'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Choreographs every scroll animation on a page through data attributes.
 * All triggers are reversible (toggleActions / scrub), so motion responds
 * equally to scrolling down and back up. Everything is scoped to a
 * gsap.matchMedia context and reverted on unmount (route changes).
 *
 *  data-split        – characters rise from a mask (expects <SplitText>)
 *  data-lines        – line masks (.line > .line-inner)
 *  data-reveal       – soft fade + rise
 *  data-parallax="n" – scrubbed vertical drift, n = yPercent
 *  data-arch         – arch clip-path opening, scrubbed
 *  data-clip         – panoramic inset clip expanding, scrubbed
 *  data-zoom         – child image settles from 1.18 → 1 while in view
 *  data-track        – horizontal gallery (desktop only), pinned + scrubbed
 *  data-spacing      – letter-spacing breathes as the element passes
 */
export default function MotionStage({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mm = gsap.matchMedia(root);

    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        desktop: '(min-width: 1024px)',
      },
      (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
        if (!motion) return;

        const q = gsap.utils.selector(root);

        // Hero entrance — runs once on load
        const heroTl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 });
        heroTl
          .from(q('[data-hero-mark] .char'), { yPercent: 120, duration: 1.4, stagger: 0.07 })
          .from(q('[data-hero-title] .char'), { yPercent: 115, opacity: 0, duration: 1.2, stagger: 0.025 }, '-=1.0')
          .from(q('[data-hero-fade]'), { y: 24, opacity: 0, duration: 1, stagger: 0.12 }, '-=0.8')
          .from(q('[data-hero-arch]'), { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 0 0)', duration: 1.6, ease: 'power4.inOut' }, 0.3);

        // Hero exit — scrubbed so it rewinds when scrolling back up
        const hero = q('[data-hero]')[0];
        if (hero) {
          gsap.to(q('[data-hero-media]'), {
            scale: 1.12,
            yPercent: 12,
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
          });
          gsap.to(q('[data-hero-copy]'), {
            yPercent: -30,
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: true },
          });
        }

        // Split characters (section headlines)
        q('[data-split]').forEach((el: HTMLElement) => {
          gsap.from(el.querySelectorAll('.char'), {
            yPercent: 110,
            opacity: 0,
            duration: 1.1,
            ease: 'expo.out',
            stagger: 0.018,
            scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
          });
        });

        // Line masks
        q('[data-lines]').forEach((el: HTMLElement) => {
          gsap.from(el.querySelectorAll('.line-inner'), {
            yPercent: 105,
            duration: 1.1,
            ease: 'power4.out',
            stagger: 0.1,
            scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
          });
        });

        // Soft reveals
        q('[data-reveal]').forEach((el: HTMLElement) => {
          gsap.from(el, {
            y: 36,
            opacity: 0,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' },
          });
        });

        // Parallax drift
        q('[data-parallax]').forEach((el: HTMLElement) => {
          const amount = Number(el.dataset.parallax) || -10;
          gsap.fromTo(
            el,
            { yPercent: -amount / 2 },
            {
              yPercent: amount / 2,
              ease: 'none',
              scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
            }
          );
        });

        // Arch masks opening
        q('[data-arch]').forEach((el: HTMLElement) => {
          gsap.fromTo(
            el,
            { clipPath: 'inset(35% 12% 0% 12% round 999px 999px 0px 0px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 999px 999px 0px 0px)',
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: 0.6 },
            }
          );
        });

        // Panoramic inset expanding to full bleed
        q('[data-clip]').forEach((el: HTMLElement) => {
          gsap.fromTo(
            el,
            { clipPath: desktop ? 'inset(12% 14% 12% 14% round 320px)' : 'inset(6% 6% 6% 6% round 140px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top 85%', end: 'center center', scrub: 0.6 },
            }
          );
        });

        // Cinematic image settle
        q('[data-zoom]').forEach((el: HTMLElement) => {
          const img = el.querySelector('img');
          if (!img) return;
          gsap.fromTo(
            img,
            { scale: 1.18 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
            }
          );
        });

        // Letter-spacing breathing
        q('[data-spacing]').forEach((el: HTMLElement) => {
          gsap.fromTo(
            el,
            { letterSpacing: '0.6em', opacity: 0.2 },
            {
              letterSpacing: '0.18em',
              opacity: 1,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 50%', scrub: true },
            }
          );
        });

        // Horizontal gallery — desktop only; mobile uses native swipe
        if (desktop) {
          q('[data-track]').forEach((track: HTMLElement) => {
            const section = track.closest('[data-track-section]') as HTMLElement | null;
            if (!section) return;
            const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
            gsap.to(track, {
              x: () => -distance(),
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => `+=${distance()}`,
                pin: true,
                scrub: 0.8,
                invalidateOnRefresh: true,
                anticipatePin: 1,
              },
            });
          });
        }
      }
    );

    // Recalculate after fonts and images settle
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      window.removeEventListener('load', refresh);
      mm.revert();
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}

/** Accessible split text: screen readers read the label, chars are decorative. */
export function SplitText({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ');
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {words.map((word, wi) => (
        <span key={wi} aria-hidden="true" className="inline-block overflow-hidden whitespace-nowrap pb-[0.12em] -mb-[0.12em] align-bottom">
          {Array.from(word).map((ch, ci) => (
            <span key={ci} className="char inline-block will-change-transform">
              {ch}
            </span>
          ))}
          {wi < words.length - 1 && <span className="char inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  );
}

/** Line-by-line masked text. */
export function Lines({ lines, className = '' }: { lines: string[]; className?: string }) {
  return (
    <span className={className} data-lines>
      <span className="sr-only">{lines.join(' ')}</span>
      {lines.map((l, i) => (
        <span key={i} aria-hidden="true" className="line block overflow-hidden pb-[0.1em]">
          <span className="line-inner block">{l}</span>
        </span>
      ))}
    </span>
  );
}
