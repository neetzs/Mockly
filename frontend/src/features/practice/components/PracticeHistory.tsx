'use client';

import React from 'react';
import Link from 'next/link';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useTheme } from '@/features/theme';
import { languageLabel } from '@/features/interviews/languages';
import type { InterviewSummary } from '@/features/interviews/types/interview.types';

// Igual que en CandidateRadarChart: Recharts recibe los colores como atributos SVG, así que van en JS según el tema.
const PALETTE = {
  dark: { grid: '#334155', label: '#94a3b8', stroke: '#818cf8', tooltipBg: '#0f172a', tooltipBorder: '#1e293b', tooltipText: '#e2e8f0' },
  light: { grid: '#e2e8f0', label: '#64748b', stroke: '#4f46e5', tooltipBg: '#ffffff', tooltipBorder: '#e2e8f0', tooltipText: '#0f172a' },
};

const dateFormat = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit' });

interface Props {
  /** Prácticas completadas (con nota y fecha), de la más vieja a la más nueva. */
  attempts: InterviewSummary[];
}

/** Evolución de las notas del candidato en modo práctica y acceso a cada devolución. */
export const PracticeHistory: React.FC<Props> = ({ attempts }) => {
  const colors = PALETTE[useTheme().resolvedTheme];

  if (attempts.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-border px-5 py-4 text-sm text-muted-foreground">
        Cuando completes tu primera práctica, acá vas a ver cómo evolucionan tus notas.
      </section>
    );
  }

  const scores = attempts.map((a) => a.overallScore!);
  const average = Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
  const best = Math.max(...scores);
  // Tendencia: último intento contra el primero (con un solo intento no hay contra qué comparar).
  const trend = scores.length > 1 ? scores[scores.length - 1] - scores[0] : null;

  const data = attempts.map((a, index) => ({
    n: index + 1,
    score: a.overallScore,
    title: a.challengeTitle,
    date: dateFormat.format(new Date(a.completedAtUtc!)),
  }));

  return (
    <section className="rounded-xl border border-border bg-surface/40 p-5 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h3 className="text-sm font-semibold text-foreground">Tu progreso</h3>
        <dl className="flex gap-6 text-xs">
          <Stat label="Prácticas" value={attempts.length} />
          <Stat label="Promedio" value={`${average}/100`} />
          <Stat label="Mejor" value={`${best}/100`} />
          {trend !== null && (
            <Stat
              label="Tendencia"
              value={
                <span className={`inline-flex items-center gap-1 ${trend >= 0 ? 'text-success' : 'text-danger'}`}>
                  {trend >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  {trend > 0 ? `+${trend}` : trend}
                </span>
              }
            />
          )}
        </dl>
      </div>

      <div className="h-56" role="img" aria-label={`Gráfico de notas de ${attempts.length} prácticas, promedio ${average} sobre 100`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
            <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="n" tick={{ fill: colors.label, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: colors.label, fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: colors.tooltipText }}
              labelFormatter={(_, payload) => {
                const point = payload?.[0]?.payload as (typeof data)[number] | undefined;
                return point ? `${point.title} · ${point.date}` : '';
              }}
              formatter={(value) => [`${value}/100`, 'Nota']}
            />
            <Line type="monotone" dataKey="score" stroke={colors.stroke} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-medium text-subtle">Últimas prácticas</h4>
        <ul className="divide-y divide-border">
          {/* Las más recientes primero; con 5 alcanza para retomar la devolución sin hacer la lista eterna. */}
          {[...attempts].reverse().slice(0, 5).map((a) => (
            <li key={a.id}>
              <Link
                href={`/interviews/${a.id}`}
                className="flex items-center justify-between gap-4 py-2 text-sm hover:text-brand transition-colors"
              >
                <span className="min-w-0 truncate">
                  {a.challengeTitle}
                  <span className="ml-2 text-xs text-subtle font-mono">
                    {languageLabel(a.language)} · {dateFormat.format(new Date(a.completedAtUtc!))}
                  </span>
                </span>
                <span className="font-mono text-foreground">{a.overallScore}/100</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div>
    <dt className="text-subtle">{label}</dt>
    <dd className="font-mono text-foreground">{value}</dd>
  </div>
);
