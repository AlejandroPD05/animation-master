/*
 * Por qué GSAP aquí: una secuencia de tres piezas con solapes que se relanza e interrumpe desde un evento.
 * Motion también podría; la comparación útil es ver cómo se limpia cada uno.
 */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';

gsap.registerPlugin(useGSAP);

export function ServiceTape({ served }: { served: number }) {
  const root = useRef<HTMLElement>(null);
  const tl = useRef<gsap.core.Timeline>(null);

  // scope limita los selectores a este componente; al desmontar, useGSAP revierte todo lo creado dentro.
  const { contextSafe } = useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      tl.current = gsap.timeline({ paused: true })
        .fromTo('.stub', { yPercent: 0 }, { yPercent: 34, duration: 0.12, ease: 'power2.in' })
        .fromTo('.nail', { scaleY: 1 }, { scaleY: 0.9, duration: 0.1, ease: 'power1.out' }, '<0.06')
        .to('.stub', { yPercent: 0, duration: 0.45, ease: 'back.out(2)' })
        .to('.nail', { scaleY: 1, duration: 0.3, ease: 'power2.out' }, '<');
      return () => { tl.current = null; };
    });
  }, { scope: root });

  // Lo que se crea después (en un clic, un timeout) queda fuera del contexto salvo que pase por contextSafe.
  const nudge = contextSafe(() => gsap.fromTo('.count', { y: 0 }, { y: -6, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: 'auto' }));

  // Reacciona al dato, no al botón: si dos tickets salen seguidos, la secuencia vuelve a empezar limpia.
  useGSAP(() => { if (served > 0 && tl.current) { tl.current.restart(); nudge(); } }, { dependencies: [served] });

  return (
    <header ref={root} className="tape">
      <svg viewBox="0 0 64 72" aria-hidden="true">
        <path className="nail" d="M31 4h2v58h-2z" fill="currentColor" />
        <g className="stub"><path d="M12 30h40v22l-5-3-5 3-5-3-5 3-5-3-5 3-5-3-5 3Z" fill="#fff" stroke="currentColor" strokeWidth="2" /><path d="M19 37h26M19 43h18" stroke="currentColor" strokeWidth="2" /></g>
        <path d="M14 62h36v6H14z" fill="currentColor" />
      </svg>
      <p><strong className="count">{served}</strong> {served === 1 ? 'mesa servida' : 'mesas servidas'} esta noche</p>
    </header>
  );
}
