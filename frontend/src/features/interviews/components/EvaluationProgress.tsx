'use client';

import React, { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

// Los mismos criterios que puntúa la IA. Es una guía visual: la respuesta llega entera al final.
const STEPS = ['Leyendo tu solución', 'Revisando correctitud', 'Analizando calidad del código', 'Evaluando arquitectura', 'Armando la devolución'];
const STEP_MS = 1200;

/** Progreso mientras la IA evalúa (unos segundos), para que la espera no sea un botón quieto. */
export const EvaluationProgress: React.FC = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    // Avanza hasta el último paso y se queda ahí hasta que llegue la respuesta.
    const timer = setInterval(() => setCurrent((step) => Math.min(step + 1, STEPS.length - 1)), STEP_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <ol className="space-y-2 rounded-xl border border-border bg-surface/40 p-4" aria-live="polite">
      {STEPS.map((step, i) => (
        <li key={step} className={`flex items-center gap-2 text-sm ${i <= current ? 'text-foreground' : 'text-faint'}`}>
          {i < current ? (
            <Check className="h-4 w-4 text-emerald-500" />
          ) : i === current ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
          ) : (
            <span className="h-4 w-4" />
          )}
          {step}
        </li>
      ))}
    </ol>
  );
};
