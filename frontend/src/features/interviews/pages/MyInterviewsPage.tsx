'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Dumbbell, Loader2 } from 'lucide-react';
import { useAuth } from '../../auth/context';
import { ApiError, interviewService } from '../services/interview.service';
import { difficultyLabel, languageLabel } from '../languages';
import { STATUS_LABEL } from '../status';
import type { InterviewSummary } from '../types/interview.types';

export const MyInterviewsPage: React.FC = () => {
  const { token, logout } = useAuth();
  const [interviews, setInterviews] = useState<InterviewSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    // AbortController: si el componente se desmonta antes de que llegue la respuesta,
    // cancelamos el fetch para no actualizar el estado de un componente que ya no existe.
    const controller = new AbortController();

    interviewService
      .getMine(token, controller.signal)
      .then(setInterviews)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) logout();
        setError(err instanceof Error ? err.message : 'No se pudieron cargar las entrevistas.');
      });

    // La función que devuelve useEffect es el "cleanup": corre al desmontar.
    return () => controller.abort();
  }, [token, logout]);

  if (error) {
    return <p className="text-sm text-danger">{error}</p>;
  }

  if (!interviews) {
    return <Loader2 className="h-6 w-6 animate-spin text-brand mx-auto" />;
  }

  // Las asignadas van primero, agrupadas por búsqueda (Map conserva el orden en que aparece cada una);
  // las prácticas, más recientes arriba.
  const assignedByOpening = new Map<string, InterviewSummary[]>();
  for (const interview of interviews) {
    if (interview.jobOpeningTitle === null) continue;
    const group = assignedByOpening.get(interview.jobOpeningTitle) ?? [];
    assignedByOpening.set(interview.jobOpeningTitle, [...group, interview]);
  }
  const practice = interviews
    .filter((i) => i.jobOpeningTitle === null)
    .sort((a, b) => (b.completedAtUtc ?? '9999').localeCompare(a.completedAtUtc ?? '9999'));

  return (
    <div className="w-full max-w-3xl mx-auto space-y-8 text-left">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Mis entrevistas</h2>
          <p className="text-sm text-muted-foreground">Elegí un reto para entrar a la sala de código.</p>
        </div>
        <Link
          href="/practice"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface/50 px-3 py-1.5 text-sm text-soft transition-colors hover:border-indigo-500/40 hover:text-foreground"
        >
          <Dumbbell className="h-4 w-4" />
          Practicar
        </Link>
      </div>

      {interviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center space-y-3">
          <p className="font-medium text-foreground">Todavía no tenés entrevistas asignadas.</p>
          <p className="text-sm text-muted-foreground">
            Cuando una empresa te invite a una búsqueda, la vas a ver acá. Mientras tanto, practicá con la biblioteca.
          </p>
          <Link
            href="/practice"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            <Dumbbell className="h-4 w-4" />
            Ver retos de práctica
          </Link>
        </div>
      ) : (
        <>
          {[...assignedByOpening].map(([opening, group]) => (
            <InterviewSection key={opening} title={`Búsqueda: ${opening}`} interviews={group} />
          ))}
          {practice.length > 0 && <InterviewSection title="Historial de práctica" interviews={practice} />}
        </>
      )}
    </div>
  );
};

const InterviewSection: React.FC<{ title: string; interviews: InterviewSummary[] }> = ({ title, interviews }) => (
  <section className="space-y-3">
    <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
    <ul className="space-y-3">
      {interviews.map((interview) => {
        const status = STATUS_LABEL[interview.status];
        return (
          <li key={interview.id}>
            <Link
              href={`/interviews/${interview.id}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface/40 hover:border-indigo-500/40 hover:bg-surface/80 transition-colors px-5 py-4"
            >
              <div className="min-w-0 space-y-1 text-left">
                <p className="font-semibold text-foreground">{interview.challengeTitle}</p>
                <p className="text-xs text-subtle font-mono">
                  {languageLabel(interview.language)} · {difficultyLabel(interview.difficulty)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {interview.overallScore !== null && (
                  <span className="font-mono text-sm text-foreground">{interview.overallScore}/100</span>
                )}
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${status.className}`}>
                  {status.text}
                </span>
                <ChevronRight className="h-4 w-4 text-subtle" />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  </section>
);
