'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FaCheck,
  FaClock,
  FaEye,
  FaHeart,
  FaLayerGroup,
  FaMapMarkerAlt,
  FaTimes,
  FaUsers,
  FaWhatsapp,
} from 'react-icons/fa';
import { createClient } from '@/lib/supabase/client';
import { fetchCategorias } from '@/lib/supabase/destinos';
import type {
  Categoria,
  DestinoConRelaciones,
  Perfil,
} from '@/lib/supabase/types';

export default function AdminHomePage() {
  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadData = async () => {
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
        supabase
          .from('perfiles')
          .select('*')
          .order('creado_en', { ascending: false }),
      ]);

      if (destinosRes.error) throw destinosRes.error;
      if (perfilesRes.error) throw perfilesRes.error;

      setCategorias(cats);
      setDestinos((destinosRes.data as DestinoConRelaciones[]) || []);
      setPerfiles((perfilesRes.data as Perfil[]) || []);
    } catch (err) {
      console.error('Error al cargar resumen admin:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el resumen de administración.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleModeracion = async (
    destinoId: string,
    nuevoEstado: 'activo' | 'rechazado'
  ) => {
    setActionId(destinoId);
    setError('');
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
    } catch (err) {
      console.error('Error al actualizar estado:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el estado del destino.'
      );
    } finally {
      setActionId(null);
    }
  };

  const pendientes = destinos.filter((d) => d.estado === 'pendiente');
  const activos = destinos.filter((d) => d.estado === 'activo');
  const operadores = perfiles.filter((p) => p.rol === 'operador');
  const totalVistas = destinos.reduce((sum, d) => sum + (d.vistas_total || 0), 0);
  const totalFavoritos = destinos.reduce((sum, d) => sum + (d.favoritos_total || 0), 0);
  const totalWhatsApp = destinos.reduce(
    (sum, d) => sum + (d.clics_whatsapp_total || 0),
    0
  );

  const perfilMap = new Map(perfiles.map((p) => [p.id, p]));

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow p-12 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
        <p className="text-gray-500">Cargando panel de administración...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* KPIs principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/admin/zonas?estado=pendiente"
          className="bg-white rounded-2xl p-6 shadow border border-yellow-200 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-700">
                Pendientes por revisar
              </p>
              <p className="text-3xl font-extrabold text-yellow-600 mt-1">
                {pendientes.length}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
              <FaClock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </Link>

        <Link
          href="/admin/zonas?estado=activo"
          className="bg-white rounded-2xl p-6 shadow border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Destinos Activos</p>
              <p className="text-3xl font-extrabold text-green-700 mt-1">
                {activos.length}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                de {destinos.length} totales
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <FaMapMarkerAlt className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Link>

        <Link
          href="/admin/usuarios"
          className="bg-white rounded-2xl p-6 shadow border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Usuarios</p>
              <p className="text-3xl font-extrabold text-cyan-700 mt-1">
                {perfiles.length}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {operadores.length} operadores
              </p>
            </div>
            <div className="w-12 h-12 bg-cyan-100 rounded-xl flex items-center justify-center">
              <FaUsers className="w-6 h-6 text-cyan-600" />
            </div>
          </div>
        </Link>

        <Link
          href="/admin/categorias"
          className="bg-white rounded-2xl p-6 shadow border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Categorías</p>
              <p className="text-3xl font-extrabold text-blue-700 mt-1">
                {categorias.length}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <FaLayerGroup className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Link>
      </div>

      {/* Métricas globales de interacción */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow border border-gray-100 flex items-center space-x-4">
          <div className="w-11 h-11 bg-blue-50 rounded-xl flex items-center justify-center">
            <FaEye className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Vistas Globales</p>
            <p className="text-2xl font-bold text-gray-800">
              {totalVistas.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow border border-gray-100 flex items-center space-x-4">
          <div className="w-11 h-11 bg-red-50 rounded-xl flex items-center justify-center">
            <FaHeart className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Favoritos Globales</p>
            <p className="text-2xl font-bold text-gray-800">
              {totalFavoritos.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow border border-gray-100 flex items-center space-x-4">
          <div className="w-11 h-11 bg-green-50 rounded-xl flex items-center justify-center">
            <FaWhatsapp className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Clics WhatsApp</p>
            <p className="text-2xl font-bold text-gray-800">
              {totalWhatsApp.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Cola de moderación rápida */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Cola de Moderación ({pendientes.length})
            </h2>
            <p className="text-sm text-gray-500">
              Destinos enviados a revisión pendientes de aprobación.
            </p>
          </div>
          <Link
            href="/admin/zonas"
            className="text-sm font-semibold text-green-700 hover:text-green-800"
          >
            Ver todos los destinos →
          </Link>
        </div>

        {pendientes.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-xl">
            <p className="text-gray-600 font-medium">
              No hay destinos pendientes por aprobar.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendientes.slice(0, 5).map((destino) => {
              const operador = perfilMap.get(destino.usuario_id);
              const thumb = destino.imagenes_destino?.[0]?.url;

              return (
                <div
                  key={destino.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200"
                >
                  <div className="flex items-center space-x-4 min-w-0">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={destino.nombre}
                        className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                        <FaMapMarkerAlt className="w-5 h-5 text-gray-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-800 truncate">
                        {destino.nombre}
                      </h3>
                      <p className="text-xs text-green-700 font-medium">
                        {destino.categorias?.nombre || 'Sin categoría'} ·{' '}
                        {destino.ubicacion || 'Sin ubicación'}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        Operador:{' '}
                        {operador?.nombre_completo ||
                          operador?.correo ||
                          'Desconocido'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      disabled={actionId === destino.id}
                      onClick={() => handleModeracion(destino.id, 'activo')}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                    >
                      <FaCheck className="w-3.5 h-3.5" />
                      <span>Aprobar</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionId === destino.id}
                      onClick={() => handleModeracion(destino.id, 'rechazado')}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
                    >
                      <FaTimes className="w-3.5 h-3.5" />
                      <span>Rechazar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Distribución por categoría */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">
          Destinos por Categoría
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {categorias.map((cat) => {
            const count = destinos.filter((d) => d.categoria_id === cat.id).length;
            const activeCount = destinos.filter(
              (d) => d.categoria_id === cat.id && d.estado === 'activo'
            ).length;
            return (
              <div
                key={cat.id}
                className="p-4 bg-gray-50 rounded-xl border border-gray-200"
              >
                <p className="text-sm font-semibold text-gray-700">{cat.nombre}</p>
                <p className="text-2xl font-extrabold text-gray-900 mt-1">{count}</p>
                <p className="text-xs text-green-700 mt-1">
                  {activeCount} activos
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
