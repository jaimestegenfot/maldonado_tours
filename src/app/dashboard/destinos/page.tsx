'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaHeart,
  FaStar,
  FaMapMarkerAlt,
  FaFilter,
  FaSearch,
  FaWhatsapp,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import {
  eliminarDestino,
  fetchCategorias,
  fetchDestinosUsuario,
  getEstadoMeta,
  getRutaPublicaPorCategoria,
} from '@/lib/supabase/destinos';
import type { Categoria, DestinoConRelaciones } from '@/lib/supabase/types';

export default function DestinosPage() {
  const { user, loading: authLoading } = useAuth();
  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('nombre');

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const [cats, data] = await Promise.all([
          fetchCategorias(),
          fetchDestinosUsuario(user.id),
        ]);
        if (!active) return;
        setCategories(cats);
        setDestinos(data);
      } catch (error) {
        console.error('Error al cargar destinos:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const filteredDestinos = destinos
    .filter((d) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        d.nombre.toLowerCase().includes(term) ||
        (d.descripcion || '').toLowerCase().includes(term);
      const matchesCategory =
        selectedCategory === 'all' || String(d.categoria_id) === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'views':
          return (b.vistas_total || 0) - (a.vistas_total || 0);
        case 'favorites':
          return (b.favoritos_total || 0) - (a.favoritos_total || 0);
        case 'rating':
          return Number(b.calificacion_prom || 0) - Number(a.calificacion_prom || 0);
        case 'nombre':
        default:
          return a.nombre.localeCompare(b.nombre);
      }
    });

  const handleDelete = async (destinoId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este destino?')) return;
    try {
      await eliminarDestino(destinoId);
      setDestinos((prev) => prev.filter((d) => d.id !== destinoId));
    } catch (error) {
      console.error('Error al eliminar destino:', error);
      alert('No se pudo eliminar el destino. Intenta nuevamente.');
    }
  };

  const stats = {
    total: destinos.length,
    active: destinos.filter((d) => d.estado === 'activo').length,
    pending: destinos.filter((d) => d.estado === 'pendiente').length,
    draft: destinos.filter((d) => d.estado === 'borrador').length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Mis Destinos</h1>
              <p className="text-gray-600 mt-1">
                Gestiona todos tus destinos turísticos
              </p>
            </div>
            <Link
              href="/dashboard/new"
              className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
            >
              <FaPlus className="w-4 h-4" />
              <span>Nuevo Destino</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          {/* Sidebar */}
          <div className="w-full lg:w-64 flex-shrink-0 mb-4 lg:mb-0">
            <DashboardSidebar />
          </div>

          {/* Contenido principal */}
          <div className="flex-1 space-y-6 sm:space-y-8">
            {/* Estadísticas rápidas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Destinos</p>
                    <p className="text-3xl font-bold text-gray-800">{stats.total}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <FaMapMarkerAlt className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Activos</p>
                    <p className="text-3xl font-bold text-green-600">{stats.active}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <FaEye className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Pendientes</p>
                    <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <FaStar className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Borradores</p>
                    <p className="text-3xl font-bold text-gray-600">{stats.draft}</p>
                  </div>
                  <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                    <FaEdit className="w-6 h-6 text-gray-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Filtros */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Buscar destinos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div className="lg:w-48">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="all">Todas las categorías</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={String(cat.id)}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:w-48">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="nombre">Ordenar por nombre</option>
                    <option value="views">Ordenar por vistas</option>
                    <option value="favorites">Ordenar por favoritos</option>
                    <option value="rating">Ordenar por calificación</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Lista de destinos */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-2">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800">
                  Destinos ({filteredDestinos.length})
                </h2>
                <div className="flex items-center space-x-2 text-gray-600">
                  <FaFilter className="w-4 h-4" />
                  <span className="text-sm">Filtros aplicados</span>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
                  <p className="text-gray-500">Cargando tus destinos...</p>
                </div>
              ) : filteredDestinos.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FaMapMarkerAlt className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    No se encontraron destinos
                  </h3>
                  <p className="text-gray-600 mb-6">
                    {searchTerm || selectedCategory !== 'all'
                      ? 'Intenta ajustar los filtros de búsqueda'
                      : 'Comienza agregando tu primer destino turístico'}
                  </p>
                  {!searchTerm && selectedCategory === 'all' && (
                    <Link
                      href="/dashboard/new"
                      className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors inline-flex items-center space-x-2"
                    >
                      <FaPlus className="w-4 h-4" />
                      <span>Agregar Primer Destino</span>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDestinos.map((destino) => {
                    const estadoMeta = getEstadoMeta(destino.estado);
                    const publicHref = getRutaPublicaPorCategoria(
                      destino.categorias?.slug,
                      destino.slug || destino.id
                    );

                    return (
                      <div
                        key={destino.id}
                        className="bg-gray-50 rounded-xl p-6 border border-gray-200 flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between mb-4 gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-800 text-lg mb-1 truncate">
                              {destino.nombre}
                            </h3>
                            <p className="text-xs text-green-700 font-medium mb-2">
                              {destino.categorias?.nombre || 'Sin categoría'}
                            </p>
                            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                              {destino.descripcion || 'Sin descripción'}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                              <span className="flex items-center">
                                <FaEye className="w-3.5 h-3.5 mr-1" />
                                {destino.vistas_total}
                              </span>
                              <span className="flex items-center">
                                <FaHeart className="w-3.5 h-3.5 mr-1" />
                                {destino.favoritos_total}
                              </span>
                              <span className="flex items-center">
                                <FaWhatsapp className="w-3.5 h-3.5 mr-1 text-green-600" />
                                {destino.clics_whatsapp_total}
                              </span>
                              <span className="flex items-center">
                                <FaStar className="w-3.5 h-3.5 mr-1 text-yellow-500" />
                                {Number(destino.calificacion_prom || 0).toFixed(1)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1 flex-shrink-0">
                            <Link
                              href={`/dashboard/edit/${destino.id}`}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Editar destino"
                            >
                              <FaEdit className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDelete(destino.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Eliminar destino"
                            >
                              <FaTrash className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${estadoMeta.className}`}
                          >
                            {estadoMeta.label}
                          </span>
                          <Link
                            href={publicHref}
                            className="text-green-600 hover:text-green-700 text-sm font-medium"
                          >
                            Ver público →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
