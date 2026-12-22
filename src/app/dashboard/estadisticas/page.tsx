'use client';

import { useEffect, useState } from 'react';
import {
  FaEye,
  FaHeart,
  FaMapMarkerAlt,
  FaChartLine,
  FaUsers,
  FaStar,
  FaWhatsapp,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import { fetchDestinosUsuario } from '@/lib/supabase/destinos';
import { createClient } from '@/lib/supabase/client';
import type {
  DestinoConRelaciones,
  EstadisticaDiaria,
} from '@/lib/supabase/types';

export default function EstadisticasPage() {
  const { user, loading: authLoading } = useAuth();
  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [dailyStats, setDailyStats] = useState<EstadisticaDiaria[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const userDestinos = await fetchDestinosUsuario(user.id);
        if (!active) return;
        setDestinos(userDestinos);

        if (userDestinos.length > 0) {
          const supabase = createClient();
          const ids = userDestinos.map((d) => d.id);
          const { data } = await supabase
            .from('estadisticas_diarias')
            .select('*')
            .in('destino_id', ids)
            .order('fecha', { ascending: false })
            .limit(30);

          if (active) setDailyStats((data as EstadisticaDiaria[]) || []);
        }
      } catch (error) {
        console.error('Error al cargar estadísticas:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const totalViews = destinos.reduce((sum, d) => sum + (d.vistas_total || 0), 0);
  const totalFavorites = destinos.reduce((sum, d) => sum + (d.favoritos_total || 0), 0);
  const totalWhatsApp = destinos.reduce(
    (sum, d) => sum + (d.clics_whatsapp_total || 0),
    0
  );
  const activeDestinations = destinos.filter((d) => d.estado === 'activo').length;

  const ratedDestinos = destinos.filter((d) => Number(d.calificacion_prom) > 0);
  const averageRating =
    ratedDestinos.length > 0
      ? ratedDestinos.reduce((sum, d) => sum + Number(d.calificacion_prom), 0) /
        ratedDestinos.length
      : 0;

  const topDestination =
    destinos.length > 0
      ? destinos.reduce((prev, current) =>
          (prev.vistas_total || 0) >= (current.vistas_total || 0) ? prev : current
        )
      : null;

  // Agrupar estadísticas diarias por fecha
  const activityByDate = Object.values(
    dailyStats.reduce(
      (acc, row) => {
        if (!acc[row.fecha]) {
          acc[row.fecha] = {
            fecha: row.fecha,
            vistas: 0,
            favoritos: 0,
            clics_whatsapp: 0,
          };
        }
        acc[row.fecha].vistas += row.vistas;
        acc[row.fecha].favoritos += row.favoritos;
        acc[row.fecha].clics_whatsapp += row.clics_whatsapp;
        return acc;
      },
      {} as Record<
        string,
        { fecha: string; vistas: number; favoritos: number; clics_whatsapp: number }
      >
    )
  ).sort((a, b) => b.fecha.localeCompare(a.fecha));

  const categoryStats = destinos.reduce(
    (acc, d) => {
      const cat = d.categorias?.nombre || 'Sin categoría';
      if (!acc[cat]) {
        acc[cat] = { count: 0, views: 0, favorites: 0, whatsapp: 0 };
      }
      acc[cat].count++;
      acc[cat].views += d.vistas_total || 0;
      acc[cat].favorites += d.favoritos_total || 0;
      acc[cat].whatsapp += d.clics_whatsapp_total || 0;
      return acc;
    },
    {} as Record<
      string,
      { count: number; views: number; favorites: number; whatsapp: number }
    >
  );

  const conversionRate =
    totalViews > 0 ? ((totalFavorites / totalViews) * 100).toFixed(1) : '0.0';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-800">Estadísticas</h1>
          <p className="text-gray-600 mt-1">
            Analiza el rendimiento de tus destinos turísticos
          </p>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          <div className="w-full lg:w-64 flex-shrink-0 mb-4 lg:mb-0">
            <DashboardSidebar />
          </div>

          <div className="flex-1 space-y-6 sm:space-y-8">
            {loading ? (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
                <p className="text-gray-500">Cargando estadísticas...</p>
              </div>
            ) : (
              <>
                {/* Métricas principales */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">Total Vistas</p>
                        <p className="text-3xl font-bold text-gray-800">
                          {totalViews.toLocaleString()}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                        <FaEye className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">
                          Total Favoritos
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {totalFavorites.toLocaleString()}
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
                        <p className="text-gray-600 text-sm font-medium">
                          Clics WhatsApp
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {totalWhatsApp.toLocaleString()}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                        <FaWhatsapp className="w-6 h-6 text-green-600" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm font-medium">
                          Destinos Activos
                        </p>
                        <p className="text-3xl font-bold text-gray-800">
                          {activeDestinations}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          de {destinos.length} totales
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                        <FaStar className="w-6 h-6 text-yellow-600" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actividad diaria */}
                <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                    Actividad Diaria Consolidada
                  </h2>
                  {activityByDate.length === 0 ? (
                    <p className="text-gray-500 text-sm">
                      Aún no hay registros en <code>estadisticas_diarias</code>. Se
                      generan al consolidar la actividad diaria.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {activityByDate.map((day) => (
                        <div
                          key={day.fecha}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center space-x-4">
                            <div className="w-11 h-11 bg-green-100 rounded-lg flex items-center justify-center">
                              <FaChartLine className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-800">
                                {new Date(`${day.fecha}T00:00:00`).toLocaleDateString(
                                  'es-PE',
                                  {
                                    weekday: 'long',
                                    month: 'short',
                                    day: 'numeric',
                                  }
                                )}
                              </p>
                              <p className="text-sm text-gray-600">
                                {day.vistas} vistas • {day.favoritos} favoritos •{' '}
                                {day.clics_whatsapp} WhatsApp
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-gray-800">
                              {day.vistas}
                            </p>
                            <p className="text-xs text-gray-500">vistas</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Destino más popular */}
                {topDestination && (
                  <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                    <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                      Destino Más Popular
                    </h2>
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                          {topDestination.nombre}
                        </h3>
                        <p className="text-gray-600 mb-4">
                          {topDestination.descripcion || 'Sin descripción'}
                        </p>
                        <div className="flex flex-wrap items-center gap-6 text-sm text-gray-700">
                          <span className="flex items-center space-x-2">
                            <FaEye className="w-4 h-4 text-blue-600" />
                            <span>{topDestination.vistas_total} vistas</span>
                          </span>
                          <span className="flex items-center space-x-2">
                            <FaHeart className="w-4 h-4 text-red-600" />
                            <span>{topDestination.favoritos_total} favoritos</span>
                          </span>
                          <span className="flex items-center space-x-2">
                            <FaWhatsapp className="w-4 h-4 text-green-600" />
                            <span>{topDestination.clics_whatsapp_total} clics WA</span>
                          </span>
                        </div>
                      </div>
                      <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <FaMapMarkerAlt className="w-10 h-10 text-white" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Por categoría */}
                {Object.keys(categoryStats).length > 0 && (
                  <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                    <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                      Rendimiento por Categoría
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                      {Object.entries(categoryStats).map(([category, stats]) => (
                        <div key={category} className="bg-gray-50 rounded-xl p-6">
                          <h3 className="text-lg font-semibold text-gray-800 mb-4">
                            {category}
                          </h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Destinos:</span>
                              <span className="font-semibold">{stats.count}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Vistas:</span>
                              <span className="font-semibold">{stats.views}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Favoritos:</span>
                              <span className="font-semibold">{stats.favorites}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Clics WhatsApp:</span>
                              <span className="font-semibold">{stats.whatsapp}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resumen */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="bg-blue-50 rounded-2xl p-6 text-center">
                    <FaUsers className="w-8 h-8 text-blue-600 mx-auto mb-3" />
                    <h3 className="font-bold text-gray-800 mb-1">
                      Tasa Vistas → Favoritos
                    </h3>
                    <p className="text-2xl font-extrabold text-blue-700">
                      {conversionRate}%
                    </p>
                  </div>
                  <div className="bg-yellow-50 rounded-2xl p-6 text-center">
                    <FaStar className="w-8 h-8 text-yellow-600 mx-auto mb-3" />
                    <h3 className="font-bold text-gray-800 mb-1">
                      Calificación Promedio
                    </h3>
                    <p className="text-2xl font-extrabold text-yellow-700">
                      {averageRating.toFixed(1)}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
