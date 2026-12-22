'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FaPlus,
  FaEye,
  FaHeart,
  FaStar,
  FaMapMarkerAlt,
  FaChartLine,
  FaBell,
  FaWhatsapp,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import ZoneCard from '@/components/ZoneCard';
import { fetchCategorias, fetchDestinosUsuario } from '@/lib/supabase/destinos';
import { createClient } from '@/lib/supabase/client';
import type {
  Categoria,
  DestinoConRelaciones,
  Notificacion,
} from '@/lib/supabase/types';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        const supabase = createClient();

        const [cats, userDestinos, notifRes] = await Promise.all([
          fetchCategorias(),
          fetchDestinosUsuario(user.id),
          supabase
            .from('notificaciones')
            .select('*')
            .eq('usuario_id', user.id)
            .order('creado_en', { ascending: false })
            .limit(5),
        ]);

        if (!active) return;
        setCategorias(cats);
        setDestinos(userDestinos);
        setNotificaciones((notifRes.data as Notificacion[]) || []);
      } catch (error) {
        console.error('Error al cargar el dashboard:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const grouped = categorias.map((cat) => ({
    ...cat,
    destinos: destinos.filter((d) => d.categoria_id === cat.id),
  }));

  const totalVistas = destinos.reduce((sum, d) => sum + (d.vistas_total || 0), 0);
  const totalFavoritos = destinos.reduce((sum, d) => sum + (d.favoritos_total || 0), 0);
  const totalWhatsApp = destinos.reduce(
    (sum, d) => sum + (d.clics_whatsapp_total || 0),
    0
  );
  const destinosConRating = destinos.filter((d) => Number(d.calificacion_prom) > 0);
  const calificacionPromedio =
    destinosConRating.length > 0
      ? destinosConRating.reduce((sum, d) => sum + Number(d.calificacion_prom), 0) /
        destinosConRating.length
      : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header del Dashboard */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
              <p className="text-gray-600 mt-1">
                Bienvenido de vuelta{user?.name ? `, ${user.name}` : ''}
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
            {/* Estadísticas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Destinos</p>
                    <p className="text-3xl font-bold text-gray-800">{destinos.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <FaMapMarkerAlt className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Vistas</p>
                    <p className="text-3xl font-bold text-gray-800">
                      {totalVistas.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <FaEye className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Favoritos</p>
                    <p className="text-3xl font-bold text-gray-800">
                      {totalFavoritos.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                    <FaHeart className="w-6 h-6 text-red-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Calificación</p>
                    <p className="text-3xl font-bold text-gray-800">
                      {calificacionPromedio.toFixed(1)}
                    </p>
                    <p className="text-xs text-green-700 mt-1 flex items-center">
                      <FaWhatsapp className="w-3 h-3 mr-1" />
                      {totalWhatsApp} clics WA
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <FaStar className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Sección de Destinos */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-2">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800">
                  Mis Destinos
                </h2>
                <div className="flex items-center space-x-2 text-gray-600">
                  <FaChartLine className="w-4 h-4" />
                  <span className="text-sm">Gestiona tus destinos turísticos</span>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
                  <p className="text-gray-500">Cargando tus destinos...</p>
                </div>
              ) : destinos.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FaMapMarkerAlt className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    No tienes destinos publicados
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Comienza agregando tu primer destino turístico
                  </p>
                  <Link
                    href="/dashboard/new"
                    className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors inline-flex items-center space-x-2"
                  >
                    <FaPlus className="w-4 h-4" />
                    <span>Agregar Primer Destino</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-8">
                  {grouped.map(
                    (group) =>
                      group.destinos.length > 0 && (
                        <div key={group.id}>
                          <div className="flex items-center space-x-3 mb-4">
                            <h3 className="text-xl font-semibold text-gray-800">
                              {group.nombre}
                            </h3>
                            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                              {group.destinos.length} destinos
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {group.destinos.map((destino) => (
                              <ZoneCard key={destino.id} zone={destino} />
                            ))}
                          </div>
                        </div>
                      )
                  )}
                </div>
              )}
            </div>

            {/* Actividad Reciente */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800">
                  Actividad Reciente
                </h2>
                <Link
                  href="/dashboard/notificaciones"
                  className="text-sm text-green-600 hover:text-green-700 font-medium"
                >
                  Ver todas →
                </Link>
              </div>
              {notificaciones.length === 0 ? (
                <p className="text-gray-500 text-sm py-4">
                  Aún no tienes notificaciones recientes.
                </p>
              ) : (
                <div className="space-y-3">
                  {notificaciones.map((notif) => (
                    <div
                      key={notif.id}
                      className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <FaBell className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 truncate">
                          {notif.titulo}
                        </p>
                        {notif.mensaje && (
                          <p className="text-sm text-gray-600 truncate">
                            {notif.mensaje}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        {new Date(notif.creado_en).toLocaleDateString('es-PE')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
