import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import { Pass } from './Pass';
import { ServiceTape } from './ServiceTape';
import './styles.css';

function App() {
  const [served, setServed] = useState(0);
  return (
    // Motion no respeta prefers-reduced-motion por defecto. "user" deja opacidad y color, y quita transform y layout.
    <MotionConfig reducedMotion="user">
      <ServiceTape served={served} />
      <Pass onServed={() => setServed((n) => n + 1)} />
    </MotionConfig>
  );
}

// StrictMode monta dos veces en desarrollo: si una animación no limpia bien, aquí se nota.
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
