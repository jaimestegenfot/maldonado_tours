'use client';

import { useEffect, useState } from 'react';
import {
  FaBell,
  FaEye,
  FaHeart,
  FaStar,
  FaCheck,
  FaTrash,
  FaWhatsapp,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import { createClient } from '@/lib/supabase/client';
import type { Notificacion, PreferenciasUsuario } from '@/lib/supabase/types';

export default function NotificacionesPage() {
  const { user, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState<Notificacion[]>([]);
  const [prefs, setPrefs] = useState<PreferenciasUsuario | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const supabase = createClient();
        const [notifRes, prefsRes] = await Promise.all([
          supabase
            .from('notificaciones')
            .select('*')
            .eq('usuario_id', user.id)
            .order('creado_en', { ascending: false }),
          supabase
            .from('preferencias_usuario')
            .select('*')
            .eq('usuario_id', user.id)
            .maybeSingle(),
        ]);

        if (!active) return;
        setNotifications((notifRes.data as Notificacion[]) || []);
        setPrefs((prefsRes.data as PreferenciasUsuario) || null);
      } catch (error) {
        console.error('Error al cargar notificaciones:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const markAsRead = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('id', id);

    if (!error) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, leida: true } : n))
      );
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    const supabase = createClient();
    const { error } = await supabase
      .from('notificaciones')
      .update({ leida: true })
      .eq('usuario_id', user.id)
      .eq('leida', false);

    if (!error) {
      setNotifications((prev) => prev.map((n) => ({ ...n, leida: true })));
    }
  };

  const deleteNotification = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('notificaciones')
      .delete()
      .eq('id', id);

    if (!error) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const updatePref = async (
    key: 'notif_correo' | 'notif_push' | 'notif_sistema' | 'notif_marketing',
    value: boolean
  ) => {
    if (!user) return;
    const supabase = createClient();
    const { error } = await supabase
      .from('preferencias_usuario')
      .update({ [key]: value })
      .eq('usuario_id', user.id);

    if (!error) {
      setPrefs((prev) => (prev ? { ...prev, [key]: value } : prev));
    }
  };

  const filteredNotifications = notifications.filter((notif) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notif.leida;
    return notif.tipo === filter;
  });

  const unreadCount = notifications.filter((n) => !n.leida).length;

  const getIconComponent = (tipo: Notificacion['tipo']) => {
    switch (tipo) {
      case 'vista':
        return FaEye;
      case 'favorito':
        return FaHeart;
      case 'calificacion':
        return FaStar;
      case 'aprobacion':
        return FaCheck;
      case 'whatsapp':
        return FaWhatsapp;
      case 'sistema':
      default:
        return FaBell;
    }
  };

  const getColorClasses = (color: string | null) => {
    switch (color) {
      case 'green':
        return { bg: 'bg-green-100', text: 'text-green-600' };
      case 'red':
        return { bg: 'bg-red-100', text: 'text-red-600' };
      case 'yellow':
        return { bg: 'bg-yellow-100', text: 'text-yellow-600' };
      default:
        return { bg: 'bg-blue-100', text: 'text-blue-600' };
    }
  };

  const filterButtons = [
    { id: 'all', label: `Todas (${notifications.length})` },
    { id: 'unread', label: `Sin leer (${unreadCount})` },
    { id: 'vista', label: 'Vistas' },
    { id: 'favorito', label: 'Favoritos' },
    { id: 'whatsapp', label: 'WhatsApp' },
    { id: 'aprobacion', label: 'Aprobaciones' },
    { id: 'sistema', label: 'Sistema' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Notificaciones</h1>
              <p className="text-gray-600 mt-1">
                Mantente al día con las actividades de tus destinos
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">{unreadCount} sin leer</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  Marcar todas como leídas
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          <div className="w-full lg:w-64 flex-shrink-0 mb-4 lg:mb-0">
            <DashboardSidebar />
          </div>

          <div className="flex-1 space-y-6 sm:space-y-8">
            {/* Filtros */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6">
              <div className="flex flex-wrap gap-2">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setFilter(btn.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      filter === btn.id
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista de notificaciones */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
              <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                Notificaciones ({filteredNotifications.length})
              </h2>

              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
                  <p className="text-gray-500">Cargando notificaciones...</p>
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FaBell className="w-12 h-12 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    No hay notificaciones
                  </h3>
                  <p className="text-gray-600">
                    {filter === 'all'
                      ? 'No tienes notificaciones aún'
                      : 'No hay notificaciones con este filtro'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredNotifications.map((notification) => {
                    const Icon = getIconComponent(notification.tipo);
                    const colors = getColorClasses(notification.color);
                    return (
                      <div
                        key={notification.id}
                        className={`p-5 rounded-xl border transition-all duration-200 ${
                          notification.leida
                            ? 'bg-gray-50 border-gray-200'
                            : 'bg-white border-green-200 shadow-md'
                        }`}
                      >
                        <div className="flex items-start space-x-4">
                          <div
                            className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${colors.bg}`}
                          >
                            <Icon className={`w-5 h-5 ${colors.text}`} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h3
                                  className={`font-semibold text-lg ${
                                    notification.leida
                                      ? 'text-gray-700'
                                      : 'text-gray-900'
                                  }`}
                                >
                                  {notification.titulo}
                                </h3>
                                {notification.mensaje && (
                                  <p className="text-gray-600 mt-1">
                                    {notification.mensaje}
                                  </p>
                                )}
                                <p className="text-xs text-gray-500 mt-2">
                                  {new Date(notification.creado_en).toLocaleString(
                                    'es-PE'
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center space-x-1 flex-shrink-0">
                                {!notification.leida && (
                                  <button
                                    type="button"
                                    onClick={() => markAsRead(notification.id)}
                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                    title="Marcar como leída"
                                  >
                                    <FaCheck className="w-4 h-4" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => deleteNotification(notification.id)}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Eliminar notificación"
                                >
                                  <FaTrash className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Preferencias rápidas */}
            {prefs && (
              <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">
                  Preferencias de Notificaciones
                </h2>
                <div className="space-y-4">
                  {(
                    [
                      {
                        key: 'notif_correo',
                        title: 'Notificaciones por email',
                        desc: 'Recibe notificaciones importantes por correo electrónico',
                      },
                      {
                        key: 'notif_push',
                        title: 'Notificaciones push',
                        desc: 'Alertas en tiempo real sobre vistas, favoritos y WhatsApp',
                      },
                      {
                        key: 'notif_sistema',
                        title: 'Notificaciones del sistema',
                        desc: 'Actualizaciones de estado y aprobaciones de destinos',
                      },
                      {
                        key: 'notif_marketing',
                        title: 'Novedades y consejos',
                        desc: 'Consejos para destacar tus destinos turísticos',
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <h3 className="font-medium text-gray-800">{item.title}</h3>
                        <p className="text-sm text-gray-600">{item.desc}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={prefs[item.key]}
                          onChange={(e) => updatePref(item.key, e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600" />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
