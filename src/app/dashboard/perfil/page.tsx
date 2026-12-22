'use client';

import { useEffect, useState } from 'react';
import {
  FaUser,
  FaGlobe,
  FaMapMarkerAlt,
  FaEdit,
  FaSave,
  FaTimes,
  FaCamera,
  FaHeart,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import { createClient } from '@/lib/supabase/client';
import {
  fetchDestinosUsuario,
  uploadAvatarImage,
} from '@/lib/supabase/destinos';

export default function PerfilPage() {
  const { user, loading: authLoading, refreshPerfil } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [totals, setTotals] = useState({
    destinos: 0,
    vistas: 0,
    favoritos: 0,
  });

  const [formData, setFormData] = useState({
    nombre_completo: '',
    correo: '',
    telefono: '',
    empresa: '',
    sitio_web: '',
    ubicacion: '',
    biografia: '',
    avatar_url: '',
  });

  useEffect(() => {
    if (!user) return;
    setFormData({
      nombre_completo: user.perfil?.nombre_completo || user.name || '',
      correo: user.perfil?.correo || user.email || '',
      telefono: user.perfil?.telefono || '',
      empresa: user.perfil?.empresa || '',
      sitio_web: user.perfil?.sitio_web || '',
      ubicacion: user.perfil?.ubicacion || '',
      biografia: user.perfil?.biografia || '',
      avatar_url: user.perfil?.avatar_url || '',
    });
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    fetchDestinosUsuario(user.id)
      .then((list) => {
        setTotals({
          destinos: list.length,
          vistas: list.reduce((sum, d) => sum + (d.vistas_total || 0), 0),
          favoritos: list.reduce((sum, d) => sum + (d.favoritos_total || 0), 0),
        });
      })
      .catch((err) => console.error('Error al cargar resumen de perfil:', err));
  }, [authLoading, user]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingAvatar(true);
    setError('');
    try {
      const publicUrl = await uploadAvatarImage(user.id, file);
      setFormData((prev) => ({ ...prev, avatar_url: publicUrl }));

      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from('perfiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateErr) throw updateErr;
      await refreshPerfil();
      setFeedback('Foto de perfil actualizada.');
    } catch (err) {
      console.error('Error al subir avatar:', err);
      setError('No se pudo subir la imagen de perfil.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const supabase = createClient();
      // Solo se actualizan las columnas permitidas por GRANT UPDATE en public.perfiles
      const { error: updateError } = await supabase
        .from('perfiles')
        .update({
          nombre_completo: formData.nombre_completo.trim() || null,
          telefono: formData.telefono.trim() || null,
          empresa: formData.empresa.trim() || null,
          sitio_web: formData.sitio_web.trim() || null,
          ubicacion: formData.ubicacion.trim() || null,
          biografia: formData.biografia.trim() || null,
          avatar_url: formData.avatar_url.trim() || null,
        })
        .eq('id', user.id);

      if (updateError) throw updateError;
      await refreshPerfil();
      setIsEditing(false);
      setFeedback('Perfil actualizado correctamente.');
    } catch (err) {
      console.error('Error al guardar perfil:', err);
      setError('No se pudo actualizar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        nombre_completo: user.perfil?.nombre_completo || user.name || '',
        correo: user.perfil?.correo || user.email || '',
        telefono: user.perfil?.telefono || '',
        empresa: user.perfil?.empresa || '',
        sitio_web: user.perfil?.sitio_web || '',
        ubicacion: user.perfil?.ubicacion || '',
        biografia: user.perfil?.biografia || '',
        avatar_url: user.perfil?.avatar_url || '',
      });
    }
    setIsEditing(false);
  };

  const joinDate = user?.perfil?.creado_en
    ? new Date(user.perfil.creado_en).toLocaleDateString('es-PE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '—';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Mi Perfil</h1>
              <p className="text-gray-600 mt-1">
                Gestiona tu información personal y profesional
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => {
                    setFeedback('');
                    setError('');
                    setIsEditing(true);
                  }}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                >
                  <FaEdit className="w-4 h-4" />
                  <span>Editar Perfil</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2"
                  >
                    <FaTimes className="w-4 h-4" />
                    <span>Cancelar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
                  >
                    <FaSave className="w-4 h-4" />
                    <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                </>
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

            {/* Información del perfil */}
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
              <div className="flex flex-col sm:flex-row gap-6 sm:gap-8">
                <div className="w-full sm:w-1/3 text-center">
                  <div className="relative inline-block">
                    {formData.avatar_url ? (
                      <img
                        src={formData.avatar_url}
                        alt={formData.nombre_completo || 'Avatar'}
                        className="w-32 h-32 rounded-full object-cover mx-auto mb-4 border-4 border-green-100"
                      />
                    ) : (
                      <div className="w-32 h-32 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-white font-bold text-4xl">
                          {(formData.nombre_completo || 'U').charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}

                    <label
                      htmlFor="avatar-upload"
                      className="absolute bottom-3 right-1 w-9 h-9 bg-green-600 text-white rounded-full flex items-center justify-center hover:bg-green-700 transition-colors cursor-pointer shadow-lg"
                      title="Cambiar foto de perfil"
                    >
                      <FaCamera className="w-4 h-4" />
                      <input
                        id="avatar-upload"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="hidden"
                        disabled={uploadingAvatar}
                        onChange={handleAvatarChange}
                      />
                    </label>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-1">
                    {formData.nombre_completo || 'Usuario'}
                  </h2>
                  {formData.empresa && (
                    <p className="text-gray-600 mb-3">{formData.empresa}</p>
                  )}
                  {formData.ubicacion && (
                    <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
                      <FaMapMarkerAlt className="w-4 h-4" />
                      <span>{formData.ubicacion}</span>
                    </div>
                  )}
                </div>

                <div className="w-full sm:w-2/3 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nombre Completo
                      </label>
                      {isEditing ? (
                        <input
                          type="text"
                          name="nombre_completo"
                          value={formData.nombre_completo}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        />
                      ) : (
                        <p className="text-gray-800 font-medium">
                          {formData.nombre_completo || '—'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Empresa
                      </label>
                      {isEditing ? (
                        <input
                          type="text"
                          name="empresa"
                          value={formData.empresa}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        />
                      ) : (
                        <p className="text-gray-800 font-medium">
                          {formData.empresa || '—'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email (no editable aquí)
                      </label>
                      <p className="text-gray-700 font-medium break-all">
                        {formData.correo || '—'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Teléfono
                      </label>
                      {isEditing ? (
                        <input
                          type="tel"
                          name="telefono"
                          value={formData.telefono}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        />
                      ) : (
                        <p className="text-gray-800 font-medium">
                          {formData.telefono || '—'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sitio Web
                      </label>
                      {isEditing ? (
                        <input
                          type="url"
                          name="sitio_web"
                          value={formData.sitio_web}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        />
                      ) : (
                        <p className="text-gray-800 font-medium break-all">
                          {formData.sitio_web || '—'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ubicación
                      </label>
                      {isEditing ? (
                        <input
                          type="text"
                          name="ubicacion"
                          value={formData.ubicacion}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        />
                      ) : (
                        <p className="text-gray-800 font-medium">
                          {formData.ubicacion || '—'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Biografía
                    </label>
                    {isEditing ? (
                      <textarea
                        name="biografia"
                        value={formData.biografia}
                        onChange={handleInputChange}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 resize-none"
                      />
                    ) : (
                      <p className="text-gray-800">
                        {formData.biografia || 'Sin biografía aún.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Estadísticas del perfil */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">
                      Destinos Publicados
                    </p>
                    <p className="text-3xl font-bold text-gray-800">
                      {totals.destinos}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <FaUser className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Vistas</p>
                    <p className="text-3xl font-bold text-gray-800">
                      {totals.vistas.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <FaGlobe className="w-6 h-6 text-green-600" />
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
                      {totals.favoritos.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                    <FaHeart className="w-6 h-6 text-red-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Información de la cuenta */}
            <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">
                Información de la Cuenta
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-800 mb-1">
                    Fecha de Registro
                  </h3>
                  <p className="text-gray-600">{joinDate}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-medium text-gray-800 mb-1">
                    Tipo de Cuenta
                  </h3>
                  <p className="text-gray-600 capitalize">
                    {user?.role === 'admin' ? 'Administrador' : 'Operador Turístico'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
