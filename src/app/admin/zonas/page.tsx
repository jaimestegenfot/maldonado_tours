'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  FaArchive,
  FaCheck,
  FaExternalLinkAlt,
  FaEye,
  FaHeart,
  FaMapMarkerAlt,
  FaSearch,
  FaTimes,
  FaTrash,
  FaWhatsapp,
} from 'react-icons/fa';
import { createClient } from '@/lib/supabase/client';
import {
  eliminarDestino,
  fetchCategorias,
  formatPrecio,
  getEstadoMeta,
  getRutaPublicaPorCategoria,
} from '@/lib/supabase/destinos';
import type {
  Categoria,
  DestinoConRelaciones,
  EstadoDestino,
  Perfil,
} from '@/lib/supabase/types';

function AdminZonasContent() {
  const searchParams = useSearchParams();
  const initialEstado = searchParams.get('estado') || 'todos';

  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [perfilMap, setPerfilMap] = useState<Map<string, Perfil>>(new Map());
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<string>(initialEstado);
  const [categoriaFilter, setCategoriaFilter] = useState<string>('todas');
  const [previewDestino, setPreviewDestino] =
    useState<DestinoConRelaciones | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const supabase = createClient();

        const [cats, destinosRes, perfilesRes] = await Promise.all([
          fetchCategorias(),
          supabase
            .from('destinos')
            .select(
              `
                *,
                categorias ( id, nombre, slug, posicion ),
                imagenes_destino ( id, destino_id, url, descripcion, es_principal, posicion, creado_en ),
                secciones_destino ( id, destino_id, titulo, contenido, posicion, creado_en )
              `
            )
            .is('eliminado_en', null)
            .order('creado_en', { ascending: false }),
          supabase.from('perfiles').select('*'),
        ]);

        if (destinosRes.error) throw destinosRes.error;
        if (perfilesRes.error) throw perfilesRes.error;

        setCategorias(cats);
        setDestinos(
          ((destinosRes.data || []) as DestinoConRelaciones[]).map((d) => ({
            ...d,
            servicios: Array.isArray(d.servicios) ? d.servicios : [],
            destacados: Array.isArray(d.destacados) ? d.destacados : [],
            imagenes_destino: [...(d.imagenes_destino || [])].sort(
              (a, b) => a.posicion - b.posicion
            ),
            secciones_destino: [...(d.secciones_destino || [])].sort(
              (a, b) => a.posicion - b.posicion
            ),
          }))
        );
        setPerfilMap(
          new Map(((perfilesRes.data as Perfil[]) || []).map((p) => [p.id, p]))
        );
      } catch (err) {
        console.error('Error al cargar destinos:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los destinos.'
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleChangeEstado = async (
    destinoId: string,
    nuevoEstado: EstadoDestino
  ) => {
    setActionId(destinoId);
    setError('');
    setFeedback('');
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from('destinos')
        .update({ estado: nuevoEstado })
        .eq('id', destinoId);

      if (updateErr) throw updateErr;

      setDestinos((prev) =>
        prev.map((d) => (d.id === destinoId ? { ...d, estado: nuevoEstado } : d))
      );
      setPreviewDestino((prev) =>
        prev && prev.id === destinoId ? { ...prev, estado: nuevoEstado } : prev
      );
      setFeedback(`Estado actualizado a "${getEstadoMeta(nuevoEstado).label}".`);
    } catch (err) {
      console.error('Error al cambiar estado:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el estado del destino.'
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (destinoId: string, nombre: string) => {
    if (!confirm(`¿Eliminar definitivamente "${nombre}"?`)) return;
    setActionId(destinoId);
    setError('');
    setFeedback('');
    try {
      await eliminarDestino(destinoId);
      setDestinos((prev) => prev.filter((d) => d.id !== destinoId));
      setPreviewDestino((prev) => (prev?.id === destinoId ? null : prev));
      setFeedback(`Destino "${nombre}" eliminado.`);
    } catch (err) {
      console.error('Error al eliminar destino:', err);
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar el destino.'
      );
    } finally {
      setActionId(null);
    }
  };

  const filtered = destinos.filter((d) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      d.nombre.toLowerCase().includes(term) ||
      (d.ubicacion || '').toLowerCase().includes(term) ||
      (d.descripcion || '').toLowerCase().includes(term);
    const matchesEstado =
      estadoFilter === 'todos' || d.estado === estadoFilter;
    const matchesCategoria =
      categoriaFilter === 'todas' || String(d.categoria_id) === categoriaFilter;
    return matchesSearch && matchesEstado && matchesCategoria;
  });

  const estadoTabs = [
    { key: 'todos', label: `Todos (${destinos.length})` },
    {
      key: 'pendiente',
      label: `Pendientes (${destinos.filter((d) => d.estado === 'pendiente').length})`,
    },
    {
      key: 'activo',
      label: `Activos (${destinos.filter((d) => d.estado === 'activo').length})`,
    },
    {
      key: 'borrador',
      label: `Borradores (${destinos.filter((d) => d.estado === 'borrador').length})`,
    },
    {
      key: 'rechazado',
      label: `Rechazados (${destinos.filter((d) => d.estado === 'rechazado').length})`,
    },
    {
      key: 'archivado',
      label: `Archivados (${destinos.filter((d) => d.estado === 'archivado').length})`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-6">
        <h2 className="text-2xl font-bold text-gray-800">
          Moderación de Zonas y Destinos
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Revisa, aprueba, rechaza, archiva o elimina destinos de todos los operadores.
        </p>

        {/* Tabs de estado */}
        <div className="flex flex-wrap gap-2 mt-5">
          {estadoTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setEstadoFilter(tab.key)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                estadoFilter === tab.key
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Buscador y filtro categoría */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          <div className="sm:col-span-2 relative">
            <FaSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, ubicación o descripción..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
          <select
            value={categoriaFilter}
            onChange={(e) => setCategoriaFilter(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
          >
            <option value="todas">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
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
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-4 sm:p-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
            <p className="text-gray-500">Cargando destinos...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No se encontraron destinos con los filtros seleccionados.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((destino) => {
              const estadoMeta = getEstadoMeta(destino.estado);
              const operador = perfilMap.get(destino.usuario_id);
              const thumb = destino.imagenes_destino?.[0]?.url;
              const publicHref = getRutaPublicaPorCategoria(
                destino.categorias?.slug,
                destino.slug || destino.id
              );

              return (
                <div
                  key={destino.id}
                  className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start space-x-4 min-w-0 flex-1">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={destino.nombre}
                        className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-gray-200 flex items-center justify-center flex-shrink-0">
                        <FaMapMarkerAlt className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-bold text-gray-900 text-lg truncate">
                          {destino.nombre}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${estadoMeta.className}`}
                        >
                          {estadoMeta.label}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-green-700 mb-1">
                        {destino.categorias?.nombre || 'Sin categoría'} ·{' '}
                        {destino.ubicacion || 'Sin ubicación'}
                        {formatPrecio(destino) ? ` · ${formatPrecio(destino)}` : ''}
                      </p>
                      <p className="text-xs text-gray-500">
                        Operador:{' '}
                        <span className="font-medium text-gray-700">
                          {operador?.nombre_completo ||
                            operador?.correo ||
                            'Desconocido'}
                        </span>{' '}
                        · Creado el{' '}
                        {new Date(destino.creado_en).toLocaleDateString('es-PE')}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mt-2">
                        <span className="flex items-center space-x-1">
                          <FaEye className="w-3.5 h-3.5" />
                          <span>{destino.vistas_total}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <FaHeart className="w-3.5 h-3.5 text-red-400" />
                          <span>{destino.favoritos_total}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <FaWhatsapp className="w-3.5 h-3.5 text-green-600" />
                          <span>{destino.clics_whatsapp_total}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewDestino(destino)}
                      className="px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg inline-flex items-center space-x-1.5"
                    >
                      <FaEye className="w-3.5 h-3.5" />
                      <span>Revisar</span>
                    </button>

                    {destino.estado !== 'activo' && (
                      <button
                        type="button"
                        disabled={actionId === destino.id}
                        onClick={() => handleChangeEstado(destino.id, 'activo')}
                        className="px-3 py-2 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg inline-flex items-center space-x-1.5 disabled:opacity-50"
                      >
                        <FaCheck className="w-3.5 h-3.5" />
                        <span>Aprobar</span>
                      </button>
                    )}

                    {destino.estado !== 'rechazado' &&
                      destino.estado === 'pendiente' && (
                        <button
                          type="button"
                          disabled={actionId === destino.id}
                          onClick={() =>
                            handleChangeEstado(destino.id, 'rechazado')
                          }
                          className="px-3 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg inline-flex items-center space-x-1.5 disabled:opacity-50"
                        >
                          <FaTimes className="w-3.5 h-3.5" />
                          <span>Rechazar</span>
                        </button>
                      )}

                    {destino.estado !== 'archivado' && (
                      <button
                        type="button"
                        disabled={actionId === destino.id}
                        onClick={() =>
                          handleChangeEstado(destino.id, 'archivado')
                        }
                        title="Archivar"
                        className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
                      >
                        <FaArchive className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {destino.estado === 'activo' && (
                      <Link
                        href={publicHref}
                        target="_blank"
                        title="Ver página pública"
                        className="p-2 text-green-700 bg-green-50 hover:bg-green-100 rounded-lg"
                      >
                        <FaExternalLinkAlt className="w-3.5 h-3.5" />
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={actionId === destino.id}
                      onClick={() => handleDelete(destino.id, destino.nombre)}
                      title="Eliminar"
                      className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg disabled:opacity-50"
                    >
                      <FaTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de previsualización completa */}
      {previewDestino && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewDestino(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  {previewDestino.nombre}
                </h3>
                <p className="text-xs text-gray-500">
                  {previewDestino.categorias?.nombre || 'Sin categoría'} ·{' '}
                  {getEstadoMeta(previewDestino.estado).label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDestino(null)}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-lg"
              >
                <FaTimes className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {previewDestino.imagenes_destino.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {previewDestino.imagenes_destino.map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.descripcion || previewDestino.nombre}
                      className="w-full h-36 object-cover rounded-xl"
                    />
                  ))}
                </div>
              )}

              <div>
                <h4 className="font-bold text-gray-800 mb-1">Descripción</h4>
                <p className="text-gray-600 text-sm whitespace-pre-line">
                  {previewDestino.descripcion || 'Sin descripción.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-gray-50 rounded-xl p-4">
                <div>
                  <span className="text-gray-500">Ubicación:</span>{' '}
                  <span className="font-medium text-gray-800">
                    {previewDestino.ubicacion || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Precio:</span>{' '}
                  <span className="font-medium text-gray-800">
                    {formatPrecio(previewDestino) || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Duración:</span>{' '}
                  <span className="font-medium text-gray-800">
                    {previewDestino.duracion_texto || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">WhatsApp:</span>{' '}
                  <span className="font-medium text-gray-800">
                    {previewDestino.whatsapp || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Teléfono:</span>{' '}
                  <span className="font-medium text-gray-800">
                    {previewDestino.telefono_contacto || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Correo:</span>{' '}
                  <span className="font-medium text-gray-800">
                    {previewDestino.email_contacto || '—'}
                  </span>
                </div>
              </div>

              {previewDestino.servicios.length > 0 && (
                <div>
                  <h4 className="font-bold text-gray-800 mb-2">Servicios</h4>
                  <div className="flex flex-wrap gap-2">
                    {previewDestino.servicios.map((s, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 bg-green-50 text-green-800 text-xs font-medium rounded-full"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {previewDestino.secciones_destino.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-bold text-gray-800">Secciones</h4>
                  {previewDestino.secciones_destino.map((sec) => (
                    <div key={sec.id} className="p-3 bg-gray-50 rounded-lg">
                      <p className="font-semibold text-green-700 text-sm">
                        {sec.titulo}
                      </p>
                      <p className="text-gray-700 text-sm mt-1 whitespace-pre-line">
                        {sec.contenido}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-4 border-t">
                <button
                  type="button"
                  disabled={actionId === previewDestino.id}
                  onClick={() =>
                    handleChangeEstado(previewDestino.id, 'rechazado')
                  }
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
                >
                  Rechazar
                </button>
                <button
                  type="button"
                  disabled={actionId === previewDestino.id}
                  onClick={() =>
                    handleChangeEstado(previewDestino.id, 'archivado')
                  }
                  className="px-4 py-2 bg-slate-600 text-white rounded-lg text-sm font-semibold hover:bg-slate-700 disabled:opacity-50"
                >
                  Archivar
                </button>
                <button
                  type="button"
                  disabled={actionId === previewDestino.id}
                  onClick={() => handleChangeEstado(previewDestino.id, 'activo')}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                >
                  Aprobar y Publicar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminZonasPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-2xl shadow p-12 text-center text-gray-500">
          Cargando moderación de destinos...
        </div>
      }
    >
      <AdminZonasContent />
    </Suspense>
  );
}
