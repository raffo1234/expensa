"use client";

import SubmitButton from "./SubmitButton";
import { useState } from "react";
import { useGlobalState } from "@/lib/globalState";
import { INPUT_CLASS, SECONDARY_BUTTON_CLASS } from "@/constants";
import { createStage, updateStage, deleteStage, type Stage } from "@/actions/stages";
import Field from "./Field";

export default function StageManagerModal({
  workspaceId,
  stages: initial,
  onUpdate,
}: {
  workspaceId: string;
  stages: Stage[];
  onUpdate: () => void;
}) {
  const { setModalOpen } = useGlobalState();
  const [stages, setStages] = useState<Stage[]>(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setError(null);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    setIsPending(true);
    setError(null);
    try {
      if (editingId) {
        const result = await updateStage(editingId, name);
        if (result.error) return setError(result.error);
        setStages((list) =>
          list.map((s) => (s.id === editingId ? { ...s, name: name.trim() } : s)),
        );
      } else {
        const result = await createStage(workspaceId, name);
        if (result.error) return setError(result.error);
        setStages((list) => [...list, result.stage!]);
      }
      onUpdate();
      resetForm();
    } finally {
      setIsPending(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const result = await deleteStage(id);
      if (result.error) return setError(result.error);
      setStages((list) => list.filter((s) => s.id !== id));
      onUpdate();
      if (editingId === id) resetForm();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5 p-1">
      <h2 className="text-base font-book text-navy-900">Etapas</h2>

      {stages.length > 0 ? (
        <ul className="space-y-1.5 max-h-60 overflow-y-auto">
          {stages.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-3 rounded-lg border border-gray-100 px-3 py-2 group hover:border-gray-200 transition"
            >
              <span className="flex-1 text-sm text-gray-700 truncate">{s.name}</span>
              <button
                type="button"
                onClick={() => {
                  setEditingId(s.id);
                  setName(s.name);
                  setError(null);
                }}
                className="text-xs text-gray-400 hover:text-violet-600 opacity-0 group-hover:opacity-100 transition"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => handleDelete(s.id)}
                disabled={deletingId === s.id}
                className="text-xs text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition disabled:opacity-50"
              >
                {deletingId === s.id ? "..." : "Eliminar"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-400">No hay etapas.</p>
      )}

      <div className="border-t border-gray-100 pt-4 space-y-3">
        <p className="text-xs font-medium text-gray-500">
          {editingId ? "Editar etapa" : "Nueva etapa"}
        </p>
        <Field label="Nombre *">
          <input
            type="text"
            placeholder="Ej: Acabados"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSave();
              }
            }}
            className={INPUT_CLASS}
          />
        </Field>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          {editingId && (
            <button type="button" onClick={resetForm} className={SECONDARY_BUTTON_CLASS}>
              Cancelar
            </button>
          )}
          <SubmitButton type="button" onClick={handleSave} pending={isPending}>
            {editingId ? "Actualizar" : "Agregar"}
          </SubmitButton>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setModalOpen(false)}
          className={SECONDARY_BUTTON_CLASS}
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
