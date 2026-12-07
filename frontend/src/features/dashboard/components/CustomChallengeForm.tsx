'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DIFFICULTY_OPTIONS, LANGUAGE_OPTIONS, difficultyLabel, languageLabel } from '@/features/interviews/languages';
import type { CustomChallengeRequest } from '../types/dashboard.types';

const inputClass =
  'w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-ring';

const EMPTY: CustomChallengeRequest = {
  title: '',
  description: '',
  initialCodeTemplate: '',
  difficulty: 'Junior',
  language: 'CSharp',
};

interface Props {
  disabled: boolean;
  onAdd: (challenge: CustomChallengeRequest) => void;
}

/** Formulario para que el reclutador escriba un reto propio. No es un <form> porque vive dentro del de la búsqueda. */
export const CustomChallengeForm: React.FC<Props> = ({ disabled, onAdd }) => {
  const [draft, setDraft] = useState<CustomChallengeRequest>(EMPTY);

  const set = <K extends keyof CustomChallengeRequest>(key: K, value: CustomChallengeRequest[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const canAdd = !disabled && draft.title.trim() !== '' && draft.description.trim() !== '';

  const handleAdd = () => {
    onAdd({ ...draft, title: draft.title.trim(), description: draft.description.trim() });
    setDraft(EMPTY);
  };

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-border p-4">
      <p className="text-sm font-medium text-foreground">Crear un reto propio</p>

      <input
        value={draft.title}
        onChange={(e) => set('title', e.target.value)}
        maxLength={200}
        placeholder="Título del reto"
        aria-label="Título del reto"
        className={inputClass}
      />

      <div className="grid grid-cols-2 gap-3">
        <select
          value={draft.language}
          onChange={(e) => set('language', e.target.value as CustomChallengeRequest['language'])}
          aria-label="Lenguaje"
          className={inputClass}
        >
          {LANGUAGE_OPTIONS.map((language) => (
            <option key={language} value={language}>
              {languageLabel(language)}
            </option>
          ))}
        </select>
        <select
          value={draft.difficulty}
          onChange={(e) => set('difficulty', e.target.value as CustomChallengeRequest['difficulty'])}
          aria-label="Nivel"
          className={inputClass}
        >
          {DIFFICULTY_OPTIONS.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {difficultyLabel(difficulty)}
            </option>
          ))}
        </select>
      </div>

      <textarea
        value={draft.description}
        onChange={(e) => set('description', e.target.value)}
        maxLength={5000}
        rows={3}
        placeholder="Consigna: qué tiene que resolver el candidato, con un ejemplo."
        aria-label="Consigna"
        className={inputClass}
      />

      <textarea
        value={draft.initialCodeTemplate}
        onChange={(e) => set('initialCodeTemplate', e.target.value)}
        maxLength={10000}
        rows={4}
        placeholder="Código inicial (opcional): la firma de la función que se carga en el editor."
        aria-label="Código inicial"
        spellCheck={false}
        className={`${inputClass} font-mono text-xs`}
      />

      <Button type="button" variant="outline" size="sm" onClick={handleAdd} disabled={!canAdd}>
        <Plus className="h-4 w-4" />
        Agregar reto
      </Button>
    </div>
  );
};
