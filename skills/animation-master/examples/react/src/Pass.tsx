/*
 * Por qué Motion aquí: hay presencia (tickets que se van del DOM) y reordenación con estado de React.
 * Eso es justo lo que AnimatePresence y layout resuelven; con CSS habría que retener nodos a mano.
 */
import { AnimatePresence, motion, stagger, useReducedMotion, type TargetAndTransition, type Variants } from 'motion/react';
import { useRef, useState } from 'react';

type Ticket = { id: number; table: number; dishes: string[]; minutes: number };

const FIRST: Ticket[] = [
  { id: 1, table: 7, dishes: ['Croquetas de rabo', 'Tomate con ventresca'], minutes: 4 },
  { id: 2, table: 3, dishes: ['Arroz de sepia'], minutes: 11 },
  { id: 3, table: 12, dishes: ['Merluza en salsa verde', 'Puerros a la brasa'], minutes: 7 },
  { id: 4, table: 1, dishes: ['Torrija'], minutes: 2 },
];
const NEXT = [['Pisto con huevo'], ['Bacalao al pilpil', 'Ensalada de escarola'], ['Callos'], ['Queso y membrillo']];

const board: Variants = { show: { transition: { delayChildren: stagger(0.05) } } };
const ticket: Variants = {
  // Cae desde el carril del pase: recorrido corto, sin escala. El muelle asienta el papel.
  hidden: { opacity: 0, y: -18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', visualDuration: 0.32, bounce: 0.18 } },
};
// La salida es más corta que la entrada: la persona ya decidió y espera al siguiente ticket.
const GONE: TargetAndTransition = { opacity: 0, y: -28, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } };
// Con movimiento reducido, reducedMotion="user" aplicaría y: -28 de golpe y el ticket que sale quedaría encima
// del que ocupa su hueco. Ahí la salida correcta es inmediata.
const GONE_CALM: TargetAndTransition = { opacity: 0, transition: { duration: 0 } };
const REFLOW = { layout: { type: 'spring', visualDuration: 0.34, bounce: 0 } } as const;

export function Pass({ onServed }: { onServed: () => void }) {
  const [tickets, setTickets] = useState(FIRST);
  const [urgent, setUrgent] = useState(false);
  const [note, setNote] = useState('');
  const calm = useReducedMotion();
  const nextId = useRef(FIRST.length + 1);
  const heading = useRef<HTMLHeadingElement>(null);

  const list = urgent ? [...tickets].sort((a, b) => b.minutes - a.minutes) : tickets;

  const serve = (t: Ticket) => {
    setTickets((all) => all.filter((x) => x.id !== t.id));
    setNote(`Mesa ${t.table} servida.`);
    onServed();
    heading.current?.focus({ preventScroll: true }); // el botón pulsado desaparece: el foco no puede quedarse en la nada
  };
  const add = () => {
    const id = nextId.current++;
    setTickets((all) => [...all, { id, table: ((id * 5) % 14) + 1, dishes: NEXT[id % NEXT.length]!, minutes: 0 }]);
  };

  return (
    <main>
      <div className="head">
        <h1 ref={heading} tabIndex={-1}>En el pase</h1>
        <label><input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> Lo más atrasado primero</label>
        <button type="button" onClick={add}>Entra comanda</button>
      </div>
      <motion.ul className="rail" variants={board} initial="hidden" animate="show">
        {/* popLayout saca del flujo al que se va: los demás ocupan su sitio sin esperar a que termine. */}
        <AnimatePresence mode="popLayout">
          {list.map((t) => (
            // El ticket hereda "hidden" y "show" del carril. Cualquier prop de estado con una etiqueta (animate="show",
            // exit="gone"…) lo desengancha del padre y la cascada desaparece sin aviso: por eso exit es un objeto.
            <motion.li key={t.id} layout="position" className={t.minutes > 9 ? 'ticket late' : 'ticket'} variants={ticket} exit={calm ? GONE_CALM : GONE} transition={REFLOW}>
              <h2>Mesa {t.table}</h2>
              <ul>{t.dishes.map((d) => <li key={d}>{d}</li>)}</ul>
              <p>{t.minutes === 0 ? 'Ahora mismo' : `Hace ${t.minutes} min`}</p>
              <button type="button" onClick={() => serve(t)} aria-label={`Servir mesa ${t.table}`}>Servir</button>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {tickets.length === 0 && <p className="empty">Pase limpio. La siguiente comanda aparecerá aquí.</p>}
      <p role="status" className="note">{note}</p>
    </main>
  );
}
