'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FaSave, FaUpload, FaTimes, FaPlus } from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import DashboardSidebar from '@/components/DashboardSidebar';
import {
  crearDestinoRPC,
  fetchCategorias,
  uploadDestinoImages,
} from '@/lib/supabase/destinos';
import type { Categoria, EstadoDestino, MonedaCodigo } from '@/lib/supabase/types';

interface ImagePreview {
  file: File;
  previewUrl: string;
}

interface SeccionDraft {
  titulo: string;
  contenido: string;
}

export default function NewDestinoPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    categoria_id: '',
    ubicacion: '',
    precio_desde: '',
    moneda: 'USD' as MonedaCodigo,
    prefijo_precio: 'Desde',
    unidad_precio: '',
    duracion_texto: '',
    duracion_dias: '',
    duracion_noches: '',
    estado: 'pendiente' as EstadoDestino,
    telefono_contacto: '',
    email_contacto: '',
    whatsapp: '',
    sitio_web: '',
    servicios: [] as string[],
    destacados: [] as string[],
    requisitos: '',
    incluye: '',
    no_incluye: '',
    info_adicional: '',
  });

  const [images, setImages] = useState<ImagePreview[]>([]);
  const [secciones, setSecciones] = useState<SeccionDraft[]>([]);
  const [newService, setNewService] = useState('');
  const [newHighlight, setNewHighlight] = useState('');
  const [newSeccionTitulo, setNewSeccionTitulo] = useState('');
  const [newSeccionContenido, setNewSeccionContenido] = useState('');

  useEffect(() => {
    fetchCategorias()
      .then(setCategories)
      .catch((err) => console.error('Error al cargar categorías:', err));
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((f) => f.size <= 5 * 1024 * 1024);
    if (validFiles.length < files.length) {
      setError('Algunas imágenes superan el límite de 5 MB y fueron omitidas.');
    }
    const nextPreviews = validFiles.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...nextPreviews]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const addService = () => {
    if (!newService.trim()) return;
    setFormData((prev) => ({
      ...prev,
      servicios: [...prev.servicios, newService.trim()],
    }));
    setNewService('');
  };

  const removeService = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      servicios: prev.servicios.filter((_, i) => i !== index),
    }));
  };

  const addHighlight = () => {
    if (!newHighlight.trim()) return;
    setFormData((prev) => ({
      ...prev,
      destacados: [...prev.destacados, newHighlight.trim()],
    }));
    setNewHighlight('');
  };

  const removeHighlight = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      destacados: prev.destacados.filter((_, i) => i !== index),
    }));
  };

  const addSeccion = () => {
    if (!newSeccionTitulo.trim() || !newSeccionContenido.trim()) return;
    setSecciones((prev) => [
      ...prev,
      { titulo: newSeccionTitulo.trim(), contenido: newSeccionContenido.trim() },
    ]);
    setNewSeccionTitulo('');
    setNewSeccionContenido('');
  };

  const removeSeccion = (index: number) => {
    setSecciones((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');

    if (!formData.nombre.trim() || !formData.categoria_id) {
      setError('El nombre y la categoría son obligatorios.');
      return;
    }

    setLoading(true);
    try {
      let uploadedUrls: string[] = [];
      if (images.length > 0) {
        uploadedUrls = await uploadDestinoImages(
          user.id,
          images.map((img) => img.file)
        );
      }

      await crearDestinoRPC({
        categoria_id: Number(formData.categoria_id),
        nombre: formData.nombre.trim(),
        descripcion: formData.descripcion.trim() || null,
        ubicacion: formData.ubicacion.trim() || null,
        precio_desde:
          formData.precio_desde.trim() !== ''
            ? Number(formData.precio_desde)
            : null,
        moneda: formData.moneda,
        prefijo_precio: formData.prefijo_precio.trim() || 'Desde',
        unidad_precio: formData.unidad_precio.trim() || null,
        duracion_texto: formData.duracion_texto.trim() || null,
        duracion_dias:
          formData.duracion_dias.trim() !== ''
            ? Number(formData.duracion_dias)
            : null,
        duracion_noches:
          formData.duracion_noches.trim() !== ''
            ? Number(formData.duracion_noches)
            : null,
        estado: formData.estado,
        requisitos: formData.requisitos.trim() || null,
        incluye: formData.incluye.trim() || null,
        no_incluye: formData.no_incluye.trim() || null,
        info_adicional: formData.info_adicional.trim() || null,
        telefono_contacto: formData.telefono_contacto.trim() || null,
        email_contacto: formData.email_contacto.trim() || null,
        sitio_web: formData.sitio_web.trim() || null,
        whatsapp: formData.whatsapp.trim() || null,
        servicios: formData.servicios,
        destacados: formData.destacados,
        imagenes: uploadedUrls.map((url, idx) => ({
          url,
          es_principal: idx === 0,
          posicion: idx,
        })),
        secciones: secciones.map((sec, idx) => ({
          titulo: sec.titulo,
          contenido: sec.contenido,
          posicion: idx,
        })),
      });

      router.push('/dashboard/destinos');
      router.refresh();
    } catch (err) {
      console.error('Error al crear destino:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el destino. Intenta nuevamente.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-800">Crear Nuevo Destino</h1>
          <p className="text-gray-600 mt-1">
            Agrega un nuevo destino turístico a tu portafolio
          </p>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          <div className="w-full lg:w-64 flex-shrink-0 mb-4 lg:mb-0">
            <DashboardSidebar />
          </div>

          <div className="flex-1">
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
              {/* Información básica */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Información Básica
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre del Destino *
                    </label>
                    <input
                      type="text"
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: Reserva Nacional Tambopata"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Categoría *
                    </label>
                    <select
                      name="categoria_id"
                      value={formData.categoria_id}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="">Seleccionar categoría</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Descripción *
                    </label>
                    <textarea
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleInputChange}
                      required
                      rows={4}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                      placeholder="Describe tu destino turístico..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ubicación *
                    </label>
                    <input
                      type="text"
                      name="ubicacion"
                      value={formData.ubicacion}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: Puerto Maldonado, Madre de Dios"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Estado
                    </label>
                    <select
                      name="estado"
                      value={formData.estado}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="borrador">Borrador</option>
                      <option value="pendiente">Enviar a revisión</option>
                      {user?.role === 'admin' && (
                        <option value="activo">Publicado (Activo)</option>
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
                        onChange={handleInputChange}
                        className="w-24 px-2 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      >
                        <option value="USD">USD</option>
                        <option value="PEN">PEN</option>
                        <option value="EUR">EUR</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="precio_desde"
                        value={formData.precio_desde}
                        onChange={handleInputChange}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        placeholder="50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unidad de precio
                    </label>
                    <input
                      type="text"
                      name="unidad_precio"
                      value={formData.unidad_precio}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: / persona, / noche"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Duración (texto)
                    </label>
                    <input
                      type="text"
                      name="duracion_texto"
                      value={formData.duracion_texto}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: 3 días / 2 noches"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Días
                      </label>
                      <input
                        type="number"
                        min="0"
                        name="duracion_dias"
                        value={formData.duracion_dias}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        placeholder="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Noches
                      </label>
                      <input
                        type="number"
                        min="0"
                        name="duracion_noches"
                        value={formData.duracion_noches}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Imágenes */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Imágenes (máx. 5 MB por archivo)
                </h2>
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <FaUpload className="w-8 h-8 text-gray-400 mx-auto mb-4" />
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="image-upload"
                    />
                    <label htmlFor="image-upload" className="cursor-pointer">
                      <span className="text-green-600 hover:text-green-700 font-medium">
                        Subir imágenes
                      </span>
                      <span className="text-gray-500 text-sm block mt-1">
                        La primera imagen será la portada principal
                      </span>
                    </label>
                  </div>

                  {images.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {images.map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={image.previewUrl}
                            alt={`Imagen ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          {index === 0 && (
                            <span className="absolute bottom-2 left-2 bg-green-600 text-white text-xs px-2 py-0.5 rounded">
                              Principal
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
                          >
                            <FaTimes className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Servicios */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Servicios Incluidos
                </h2>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newService}
                      onChange={(e) => setNewService(e.target.value)}
                      placeholder="Agregar servicio..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      onKeyDown={(e) =>
                        e.key === 'Enter' && (e.preventDefault(), addService())
                      }
                    />
                    <button
                      type="button"
                      onClick={addService}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Agregar
                    </button>
                  </div>
                  {formData.servicios.length > 0 && (
                    <div className="space-y-2">
                      {formData.servicios.map((service, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <span>{service}</span>
                          <button
                            type="button"
                            onClick={() => removeService(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <FaTimes className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Puntos destacados */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Puntos Destacados
                </h2>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      placeholder="Agregar punto destacado..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      onKeyDown={(e) =>
                        e.key === 'Enter' && (e.preventDefault(), addHighlight())
                      }
                    />
                    <button
                      type="button"
                      onClick={addHighlight}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Agregar
                    </button>
                  </div>
                  {formData.destacados.length > 0 && (
                    <div className="space-y-2">
                      {formData.destacados.map((highlight, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-blue-50 rounded-lg"
                        >
                          <span>{highlight}</span>
                          <button
                            type="button"
                            onClick={() => removeHighlight(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <FaTimes className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Secciones adicionales (Historia, Tips, Recomendaciones...) */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Secciones Adicionales (Historia, Tips, etc.)
                </h2>
                <div className="space-y-4">
                  <input
                    type="text"
                    value={newSeccionTitulo}
                    onChange={(e) => setNewSeccionTitulo(e.target.value)}
                    placeholder="Título (Ej: Historia, Tips de viaje)"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                  <textarea
                    value={newSeccionContenido}
                    onChange={(e) => setNewSeccionContenido(e.target.value)}
                    rows={3}
                    placeholder="Contenido de la sección..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 resize-none"
                  />
                  <button
                    type="button"
                    onClick={addSeccion}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 inline-flex items-center space-x-2"
                  >
                    <FaPlus className="w-3.5 h-3.5" />
                    <span>Agregar Sección</span>
                  </button>

                  {secciones.length > 0 && (
                    <div className="space-y-3 pt-2">
                      {secciones.map((sec, idx) => (
                        <div
                          key={idx}
                          className="p-4 bg-gray-50 rounded-lg flex items-start justify-between gap-4"
                        >
                          <div>
                            <h4 className="font-bold text-green-700">{sec.titulo}</h4>
                            <p className="text-sm text-gray-700 mt-1">{sec.contenido}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSeccion(idx)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <FaTimes className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Información adicional */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Detalles Adicionales
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Requisitos
                    </label>
                    <textarea
                      name="requisitos"
                      value={formData.requisitos}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 resize-none"
                      placeholder="Requisitos para participar..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Incluido
                    </label>
                    <textarea
                      name="incluye"
                      value={formData.incluye}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 resize-none"
                      placeholder="Qué está incluido..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      No Incluido
                    </label>
                    <textarea
                      name="no_incluye"
                      value={formData.no_incluye}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 resize-none"
                      placeholder="Qué no está incluido..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Información Adicional
                    </label>
                    <textarea
                      name="info_adicional"
                      value={formData.info_adicional}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 resize-none"
                      placeholder="Información adicional..."
                    />
                  </div>
                </div>
              </div>

              {/* Contacto */}
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
                <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-6">
                  Información de Contacto
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      name="telefono_contacto"
                      value={formData.telefono_contacto}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="+51 999 123 456"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      WhatsApp (con código de país)
                    </label>
                    <input
                      type="tel"
                      name="whatsapp"
                      value={formData.whatsapp}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="+51999123456"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      name="email_contacto"
                      value={formData.email_contacto}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="contacto@ejemplo.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sitio Web
                    </label>
                    <input
                      type="url"
                      name="sitio_web"
                      value={formData.sitio_web}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="https://www.ejemplo.com"
                    />
                  </div>
                </div>
              </div>

              {/* Acciones */}
              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
                >
                  <FaSave className="w-4 h-4" />
                  <span>{loading ? 'Guardando...' : 'Guardar Destino'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
