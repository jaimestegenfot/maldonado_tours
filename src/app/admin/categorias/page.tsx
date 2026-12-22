'use client';

import { useEffect, useState } from 'react';
import { FaEdit, FaLayerGroup, FaPlus, FaSave, FaTimes, FaTrash } from 'react-icons/fa';
import { createClient } from '@/lib/supabase/client';
import { fetchCategorias } from '@/lib/supabase/destinos';
import type { Categoria } from '@/lib/supabase/types';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function AdminCategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [conteos, setConteos] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [form, setForm] = useState({ nombre: '', slug: '', posicion: '0' });
  const [slugTouched, setSlugTouched] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    nombre: '',
    slug: '',
    posicion: '0',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const supabase = createClient();

      const [cats, destinosRes] = await Promise.all([
        fetchCategorias(),
        supabase.from('destinos').select('categoria_id').is('eliminado_en', null),
      ]);

      if (destinosRes.error) throw destinosRes.error;

      setCategorias(cats);
      const counts: Record<number, number> = {};
      for (const row of destinosRes.data || []) {
        const cid = row.categoria_id as number;
        counts[cid] = (counts[cid] || 0) + 1;
      }
      setConteos(counts);

      const nextPos =
        cats.length > 0 ? Math.max(...cats.map((c) => c.posicion || 0)) + 1 : 1;
      setForm((prev) => ({ ...prev, posicion: String(nextPos) }));
    } catch (err) {
      console.error('Error al cargar categorías:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las categorías.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const nombre = form.nombre.trim();
    const slug = slugify(form.slug || nombre);

    if (!nombre || !slug) {
      setError('El nombre y el slug son obligatorios.');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: insertErr } = await supabase.from('categorias').insert({
        nombre,
        slug,
        posicion: Number(form.posicion) || 0,
      });

      if (insertErr) throw insertErr;

      setForm({ nombre: '', slug: '', posicion: String(categorias.length + 2) });
      setSlugTouched(false);
      setFeedback(`Categoría "${nombre}" creada.`);
      await loadData();
    } catch (err) {
      console.error('Error al crear categoría:', err);
      setError(
        err instanceof Error ? err.message : 'No se pudo crear la categoría.'
      );
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat: Categoria) => {
    setEditingId(cat.id);
    setEditForm({
      nombre: cat.nombre,
      slug: cat.slug,
      posicion: String(cat.posicion || 0),
    });
    setError('');
    setFeedback('');
  };

  const handleSaveEdit = async (id: number) => {
    const nombre = editForm.nombre.trim();
    const slug = slugify(editForm.slug || nombre);
    if (!nombre || !slug) {
      setError('El nombre y el slug son obligatorios.');
      return;
    }

    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from('categorias')
        .update({
          nombre,
          slug,
          posicion: Number(editForm.posicion) || 0,
        })
        .eq('id', id);

      if (updateErr) throw updateErr;

      setEditingId(null);
      setFeedback('Categoría actualizada.');
      await loadData();
    } catch (err) {
      console.error('Error al actualizar categoría:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar la categoría.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Categoria) => {
    const total = conteos[cat.id] || 0;
    if (total > 0) {
      setError(
        `No puedes eliminar "${cat.nombre}" porque tiene ${total} destino(s) asociado(s).`
      );
      return;
    }
    if (!confirm(`¿Eliminar la categoría "${cat.nombre}"?`)) return;

    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const supabase = createClient();
      const { error: delErr } = await supabase
        .from('categorias')
        .delete()
        .eq('id', cat.id);

      if (delErr) throw delErr;

      setFeedback(`Categoría "${cat.nombre}" eliminada.`);
      await loadData();
    } catch (err) {
      console.error('Error al eliminar categoría:', err);
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar la categoría.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Formulario de nueva categoría */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-6">
        <h2 className="text-2xl font-bold text-gray-800">
          Gestión de Categorías
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Agrega, edita o reordena las categorías disponibles en la plataforma.
        </p>

        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-5"
        >
          <input
            type="text"
            value={form.nombre}
            onChange={(e) => {
              const nombre = e.target.value;
              setForm((prev) => ({
                ...prev,
                nombre,
                slug: slugTouched ? prev.slug : slugify(nombre),
              }));
            }}
            placeholder="Nombre (Ej: Fichos)"
            required
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
          />
          <input
            type="text"
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setForm((prev) => ({ ...prev, slug: e.target.value }));
            }}
            placeholder="Slug (Ej: fichos)"
            required
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 font-mono text-sm"
          />
          <input
            type="number"
            min="0"
            value={form.posicion}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, posicion: e.target.value }))
            }
            placeholder="Posición"
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
          />
          <button
            type="submit"
            disabled={saving}
            className="bg-green-600 text-white font-semibold px-4 py-2.5 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <FaPlus className="w-4 h-4" />
            <span>Agregar</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}
      {feedback && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
          {feedback}
        </div>
      )}

      {/* Listado */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
            <p className="text-gray-500">Cargando categorías...</p>
          </div>
        ) : categorias.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No hay categorías registradas.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {categorias.map((cat) => {
              const isEditing = editingId === cat.id;
              const numDestinos = conteos[cat.id] || 0;

              return (
                <div
                  key={cat.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={editForm.nombre}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            nombre: e.target.value,
                          }))
                        }
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        value={editForm.slug}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            slug: e.target.value,
                          }))
                        }
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                      />
                      <input
                        type="number"
                        min="0"
                        value={editForm.posicion}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            posicion: e.target.value,
                          }))
                        }
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center flex-shrink-0">
                        <FaLayerGroup className="w-5 h-5 text-yellow-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{cat.nombre}</h3>
                        <p className="text-xs text-gray-500">
                          slug: <span className="font-mono">{cat.slug}</span> ·
                          posición: {cat.posicion} · {numDestinos} destino(s)
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveEdit(cat.id)}
                          className="px-3 py-2 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700 inline-flex items-center space-x-1"
                        >
                          <FaSave className="w-3.5 h-3.5" />
                          <span>Guardar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-200 inline-flex items-center space-x-1"
                        >
                          <FaTimes className="w-3.5 h-3.5" />
                          <span>Cancelar</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg"
                          title="Editar categoría"
                        >
                          <FaEdit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          disabled={saving}
                          className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg disabled:opacity-50"
                          title="Eliminar categoría"
                        >
                          <FaTrash className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
