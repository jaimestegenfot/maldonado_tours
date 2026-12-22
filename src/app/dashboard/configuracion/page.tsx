'use client';

import { useEffect, useState } from 'react';
import {
  FaCog,
  FaShieldAlt,
  FaBell,
  FaKey,
  FaSave,
  FaEye,
  FaEyeSlash,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import { createClient } from '@/lib/supabase/client';

const LOCAL_PREFS_KEY = 'pem_tours_prefs_locales';

export default function ConfiguracionPage() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Preferencias locales (idioma, moneda, tema → localStorage según esquema SQL)
  const [localPrefs, setLocalPrefs] = useState({
    language: 'es',
    currency: 'USD',
    theme: 'light',
  });

  // Preferencias server-side (public.preferencias_usuario)
  const [dbPrefs, setDbPrefs] = useState({
    perfil_publico: true,
    mostrar_contacto: false,
    mostrar_ubicacion: true,
    notif_correo: true,
    notif_push: true,
    notif_sistema: true,
    notif_marketing: false,
  });

  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(LOCAL_PREFS_KEY);
        if (raw) setLocalPrefs((prev) => ({ ...prev, ...JSON.parse(raw) }));
      } catch {
        // Ignorar JSON inválido
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    const supabase = createClient();
    supabase
      .from('preferencias_usuario')
      .select('*')
      .eq('usuario_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setDbPrefs({
            perfil_publico: data.perfil_publico,
            mostrar_contacto: data.mostrar_contacto,
            mostrar_ubicacion: data.mostrar_ubicacion,
            notif_correo: data.notif_correo,
            notif_push: data.notif_push,
            notif_sistema: data.notif_sistema,
            notif_marketing: data.notif_marketing,
          });
        }
      });
  }, [authLoading, user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      // 1. Preferencias locales en localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(localPrefs));
      }

      // 2. Preferencias server-side en public.preferencias_usuario
      const supabase = createClient();
      const { error: prefsError } = await supabase
        .from('preferencias_usuario')
        .update(dbPrefs)
        .eq('usuario_id', user.id);

      if (prefsError) throw prefsError;

      // 3. Cambio de contraseña si se ingresó en la pestaña Seguridad
      if (passwords.newPassword || passwords.confirmPassword) {
        if (passwords.newPassword.length < 6) {
          setError('La nueva contraseña debe tener al menos 6 caracteres.');
          setSaving(false);
          return;
        }
        if (passwords.newPassword !== passwords.confirmPassword) {
          setError('Las contraseñas nuevas no coinciden.');
          setSaving(false);
          return;
        }

        const { error: pwdError } = await supabase.auth.updateUser({
          password: passwords.newPassword,
        });
        if (pwdError) throw pwdError;
        setPasswords({ newPassword: '', confirmPassword: '' });
      }

      setFeedback('Configuración guardada correctamente.');
    } catch (err) {
      console.error('Error al guardar configuración:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la configuración.'
      );
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: FaCog },
    { id: 'privacy', label: 'Privacidad', icon: FaShieldAlt },
    { id: 'notifications', label: 'Notificaciones', icon: FaBell },
    { id: 'security', label: 'Seguridad', icon: FaKey },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Configuración</h1>
              <p className="text-gray-600 mt-1">
                Personaliza tu experiencia en la plataforma
              </p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <FaSave className="w-4 h-4" />
              <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          <div className="w-full lg:w-64 flex-shrink-0 mb-4 lg:mb-0">
            <DashboardSidebar />
          </div>

          <div className="flex-1 space-y-6">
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

            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6">
              <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center space-x-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === tab.id
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
              {/* General (localStorage) */}
              {activeTab === 'general' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">
                      Configuración General
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Idioma, moneda y tema se guardan localmente en tu navegador.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Idioma
                      </label>
                      <select
                        value={localPrefs.language}
                        onChange={(e) =>
                          setLocalPrefs((p) => ({ ...p, language: e.target.value }))
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                      >
                        <option value="es">Español</option>
                        <option value="en">English</option>
                        <option value="pt">Português</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Moneda
                      </label>
                      <select
                        value={localPrefs.currency}
                        onChange={(e) =>
                          setLocalPrefs((p) => ({ ...p, currency: e.target.value }))
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                      >
                        <option value="USD">USD - Dólar</option>
                        <option value="PEN">PEN - Sol Peruano</option>
                        <option value="EUR">EUR - Euro</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tema
                      </label>
                      <select
                        value={localPrefs.theme}
                        onChange={(e) =>
                          setLocalPrefs((p) => ({ ...p, theme: e.target.value }))
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                      >
                        <option value="light">Claro</option>
                        <option value="dark">Oscuro</option>
                        <option value="auto">Automático</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Privacidad (public.preferencias_usuario) */}
              {activeTab === 'privacy' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    Configuración de Privacidad
                  </h2>
                  {(
                    [
                      {
                        key: 'perfil_publico',
                        title: 'Perfil Público',
                        desc: 'Permitir que tu perfil sea visible públicamente',
                      },
                      {
                        key: 'mostrar_contacto',
                        title: 'Mostrar Contacto',
                        desc: 'Mostrar teléfono y correo de contacto en tu perfil',
                      },
                      {
                        key: 'mostrar_ubicacion',
                        title: 'Mostrar Ubicación',
                        desc: 'Permitir que otros usuarios vean tu ubicación',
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
                          checked={dbPrefs[item.key]}
                          onChange={(e) =>
                            setDbPrefs((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600" />
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Notificaciones (public.preferencias_usuario) */}
              {activeTab === 'notifications' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    Configuración de Notificaciones
                  </h2>
                  {(
                    [
                      {
                        key: 'notif_correo',
                        title: 'Notificaciones por Email',
                        desc: 'Recibe notificaciones importantes por correo electrónico',
                      },
                      {
                        key: 'notif_push',
                        title: 'Notificaciones Push',
                        desc: 'Alertas sobre vistas, favoritos y clics de WhatsApp',
                      },
                      {
                        key: 'notif_sistema',
                        title: 'Notificaciones del Sistema',
                        desc: 'Actualizaciones de estado y aprobaciones de destinos',
                      },
                      {
                        key: 'notif_marketing',
                        title: 'Novedades y Marketing',
                        desc: 'Consejos, campañas y anuncios de PEM Tours',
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
                          checked={dbPrefs[item.key]}
                          onChange={(e) =>
                            setDbPrefs((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600" />
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Seguridad (Supabase Auth updateUser) */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-gray-800">Seguridad</h2>
                  <div className="bg-gray-50 rounded-lg p-6 space-y-4">
                    <h3 className="font-medium text-gray-800">
                      Cambiar Contraseña
                    </h3>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nueva Contraseña
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={passwords.newPassword}
                          onChange={(e) =>
                            setPasswords((p) => ({
                              ...p,
                              newPassword: e.target.value,
                            }))
                          }
                          className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg"
                          placeholder="Mínimo 6 caracteres"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPassword ? (
                            <FaEyeSlash className="w-4 h-4" />
                          ) : (
                            <FaEye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Confirmar Nueva Contraseña
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={passwords.confirmPassword}
                        onChange={(e) =>
                          setPasswords((p) => ({
                            ...p,
                            confirmPassword: e.target.value,
                          }))
                        }
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                        placeholder="Repite la nueva contraseña"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
