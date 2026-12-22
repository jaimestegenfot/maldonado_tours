'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FaSave, FaTimes, FaUpload } from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import { createClient } from '@/lib/supabase/client';
import {
  fetchCategorias,
  fetchDestinoPorIdOSlug,
  uploadDestinoImages,
} from '@/lib/supabase/destinos';
import type {
  Categoria,
  EstadoDestino,
  ImagenDestino,
  MonedaCodigo,
} from '@/lib/supabase/types';

export default function EditDestinoPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const destinoId = params.id as string;

  const [categories, setCategories] = useState<Categoria[]>([]);
  const [existingImages, setExistingImages] = useState<ImagenDestino[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    categoria_id: '',
    ubicacion: '',
    precio_desde: '',
    moneda: 'USD' as MonedaCodigo,
    unidad_precio: '',
    duracion_texto: '',
    estado: 'borrador' as EstadoDestino,
    telefono_contacto: '',
    whatsapp: '',
    email_contacto: '',
    sitio_web: '',
    requisitos: '',
    incluye: '',
    no_incluye: '',
    info_adicional: '',
  });

  useEffect(() => {
    if (authLoading || !user || !destinoId) return;
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const [cats, destino] = await Promise.all([
          fetchCategorias(),
          fetchDestinoPorIdOSlug(destinoId),
        ]);
        if (!active) return;

        setCategories(cats);
        if (!destino) {
          setError('Destino no encontrado.');
          return;
        }
        if (destino.usuario_id !== user.id && user.role !== 'admin') {
          setError('No tienes permiso para editar este destino.');
          return;
        }

        setExistingImages(destino.imagenes_destino || []);
        setFormData({
          nombre: destino.nombre,
          descripcion: destino.descripcion || '',
          categoria_id: String(destino.categoria_id),
          ubicacion: destino.ubicacion || '',
          precio_desde:
            destino.precio_desde !== null && destino.precio_desde !== undefined
              ? String(destino.precio_desde)
              : '',
          moneda: destino.moneda,
          unidad_precio: destino.unidad_precio || '',
          duracion_texto: destino.duracion_texto || '',
          estado: destino.estado,
          telefono_contacto: destino.telefono_contacto || '',
          whatsapp: destino.whatsapp || '',
          email_contacto: destino.email_contacto || '',
          sitio_web: destino.sitio_web || '',
          requisitos: destino.requisitos || '',
          incluye: destino.incluye || '',
          no_incluye: destino.no_incluye || '',
          info_adicional: destino.info_adicional || '',
        });
      } catch (err) {
        console.error('Error al cargar destino:', err);
        if (active) setError('No se pudo cargar el destino.');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [authLoading, user, destinoId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRemoveExistingImage = async (imgId: string) => {
    const supabase = createClient();
    const { error: delError } = await supabase
      .from('imagenes_destino')
      .delete()
      .eq('id', imgId);

    if (delError) {
      setError('No se pudo eliminar la imagen.');
      return;
    }
    setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    setSaving(true);

    try {
      const supabase = createClient();

      const { error: updateError } = await supabase
        .from('destinos')
        .update({
          categoria_id: Number(formData.categoria_id),
          nombre: formData.nombre.trim(),
          descripcion: formData.descripcion.trim() || null,
          ubicacion: formData.ubicacion.trim() || null,
          precio_desde:
            formData.precio_desde.trim() !== ''
              ? Number(formData.precio_desde)
              : null,
          moneda: formData.moneda,
          unidad_precio: formData.unidad_precio.trim() || null,
          duracion_texto: formData.duracion_texto.trim() || null,
          estado: formData.estado,
          telefono_contacto: formData.telefono_contacto.trim() || null,
          whatsapp: formData.whatsapp.trim() || null,
          email_contacto: formData.email_contacto.trim() || null,
          sitio_web: formData.sitio_web.trim() || null,
          requisitos: formData.requisitos.trim() || null,
          incluye: formData.incluye.trim() || null,
          no_incluye: formData.no_incluye.trim() || null,
          info_adicional: formData.info_adicional.trim() || null,
        })
        .eq('id', destinoId);

      if (updateError) throw updateError;

      if (newFiles.length > 0) {
        const urls = await uploadDestinoImages(user.id, newFiles);
        const startPos = existingImages.length;
        const rows = urls.map((url, idx) => ({
          destino_id: destinoId,
          url,
          es_principal: startPos === 0 && idx === 0,
          posicion: startPos + idx,
        }));
        const { error: imgError } = await supabase
          .from('imagenes_destino')
          .insert(rows);
        if (imgError) throw imgError;
      }

      router.push('/dashboard/destinos');
      router.refresh();
    } catch (err) {
      console.error('Error al actualizar destino:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el destino.'
      );
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-800">Editar Destino</h1>
          <p className="text-gray-600 mt-1">Actualiza la información de tu destino</p>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          <div className="w-full lg:w-64 flex-shrink-0 mb-4 lg:mb-0">
            <DashboardSidebar />
          </div>

          <div className="flex-1">
            {loading ? (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
                <p className="text-gray-500">Cargando destino...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                    {error}
                  </div>
                )}

                <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre *
                    </label>
                    <input
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Categoría *
                    </label>
                    <select
                      name="categoria_id"
                      value={formData.categoria_id}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Descripción
                    </label>
                    <textarea
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleChange}
                      rows={4}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ubicación
                    </label>
                    <input
                      name="ubicacion"
                      value={formData.ubicacion}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Estado
                    </label>
                    <select
                      name="estado"
                      value={formData.estado}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    >
                      <option value="borrador">Borrador</option>
                      <option value="pendiente">Pendiente de revisión</option>
                      <option value="archivado">Archivado</option>
                      {(user?.role === 'admin' || formData.estado === 'activo') && (
                        <option value="activo">Activo</option>
                      )}
                      {user?.role === 'admin' && (
                        <option value="rechazado">Rechazado</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Precio desde
                    </label>
                    <div className="flex gap-2">
                      <select
                        name="moneda"
                        value={formData.moneda}
                        onChange={handleChange}
                        className="w-24 px-2 py-3 border border-gray-300 rounded-lg"
                      >
                        <option value="USD">USD</option>
                        <option value="PEN">PEN</option>
                        <option value="EUR">EUR</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        name="precio_desde"
                        value={formData.precio_desde}
                        onChange={handleChange}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      WhatsApp
                    </label>
                    <input
                      name="whatsapp"
                      value={formData.whatsapp}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>

                {/* Imágenes */}
                <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 space-y-4">
                  <h2 className="text-xl font-bold text-gray-800">Imágenes</h2>
                  {existingImages.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {existingImages.map((img) => (
                        <div key={img.id} className="relative">
                          <img
                            src={img.url}
                            alt={img.descripcion || 'Destino'}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveExistingImage(img.id)}
                            className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center"
                          >
                            <FaTimes className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-5 text-center">
                    <FaUpload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      id="edit-image-upload"
                      className="hidden"
                      onChange={(e) =>
                        setNewFiles(Array.from(e.target.files || []))
                      }
                    />
                    <label
                      htmlFor="edit-image-upload"
                      className="cursor-pointer text-green-600 font-medium"
                    >
                      {newFiles.length > 0
                        ? `${newFiles.length} archivo(s) seleccionado(s)`
                        : 'Agregar nuevas imágenes'}
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-2 disabled:opacity-50"
                  >
                    <FaSave className="w-4 h-4" />
                    <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
