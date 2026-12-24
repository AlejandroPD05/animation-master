import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

const JOBS = ['Cambio trasero, Orbea roja', 'Radio roto, BH gris', 'Frenos, Conor azul', 'Cubierta, plegable de Nuria'];

const list = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, x: -40 },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 120, transition: { duration: 0.4 } },
};

export function Repairs() {
  const [jobs, setJobs] = useState(JOBS);
  return (
    <main>
      <h1>En el taller hoy</h1>
      <motion.ul variants={list} initial="hidden" animate="visible">
        <AnimatePresence>
          {jobs.map((job, i) => (
            <motion.li key={i} variants={item} exit="exit" layout>
              <span>{job}</span>
              <button onClick={() => setJobs(jobs.filter((_, j) => j !== i))}>Entregada</button>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </main>
  );
}
