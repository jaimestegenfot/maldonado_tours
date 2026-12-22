'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  FaMapMarkerAlt,
  FaStar,
  FaPhone,
  FaEnvelope,
  FaGlobe,
  FaClock,
  FaMoneyBillWave,
  FaArrowLeft,
  FaShare,
  FaHeart,
  FaWhatsapp,
  FaEye,
  FaCheckCircle,
  FaTimesCircle,
  FaInfoCircle,
} from 'react-icons/fa';
import {
  buildWhatsAppUrl,
  fetchDestinoPorIdOSlug,
  formatPrecio,
} from '@/lib/supabase/destinos';
import {
  isLocalFavorite,
  registrarClicWhatsApp,
  registrarVista,
  toggleFavorito,
} from '@/lib/supabase/tracking';
import type { DestinoConRelaciones } from '@/lib/supabase/types';

interface DestinoDetailViewProps {
  idOrSlug: string;
  backHref: string;
  backLabel: string;
  accent?: 'green' | 'orange' | 'blue';
}

const FALLBACK_IMAGE =
  'https://www.lorenzoexpeditions.com/wp-content/uploads/2022/12/RESERVA-TAMBOPATA-1-2-scaled.jpg';

const ACCENT_STYLES = {
  green: {
    link: 'text-green-600 hover:text-green-700',
    badge: 'bg-green-600',
    border: 'border-green-500',
    heading: 'text-green-700',
    card: 'from-green-500 to-green-600',
    buttonText: 'text-green-600 hover:bg-green-50',
    dot: 'bg-green-500',
  },
  orange: {
    link: 'text-orange-600 hover:text-orange-700',
    badge: 'bg-orange-600',
    border: 'border-orange-500',
    heading: 'text-orange-700',
    card: 'from-orange-500 to-orange-600',
    buttonText: 'text-orange-600 hover:bg-orange-50',
    dot: 'bg-orange-500',
  },
  blue: {
    link: 'text-blue-600 hover:text-blue-700',
    badge: 'bg-blue-600',
    border: 'border-blue-500',
    heading: 'text-blue-700',
    card: 'from-blue-500 to-blue-600',
    buttonText: 'text-blue-600 hover:bg-blue-50',
    dot: 'bg-blue-500',
  },
};

export default function DestinoDetailView({
  idOrSlug,
  backHref,
  backLabel,
  accent = 'green',
}: DestinoDetailViewProps) {
  const styles = ACCENT_STYLES[accent];
  const [destino, setDestino] = useState<DestinoConRelaciones | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchDestinoPorIdOSlug(idOrSlug);
        if (!active) return;

        setDestino(data);
        if (data) {
          setIsFavorite(isLocalFavorite(data.id));
          registrarVista(data.id);
        }
      } catch (err) {
        if (!active) return;
        console.error('Error al cargar destino:', err);
        setError('No se pudo cargar la información del destino.');
      } finally {
        if (active) setLoading(false);
      }
    };

    if (idOrSlug) load();

    return () => {
      active = false;
    };
  }, [idOrSlug]);

  const handleToggleFavorite = async () => {
    if (!destino || favLoading) return;
    setFavLoading(true);
    const nextState = await toggleFavorito(destino.id);
    setIsFavorite(nextState);
    setDestino((prev) =>
      prev
        ? {
            ...prev,
            favoritos_total: Math.max(
              0,
              prev.favoritos_total + (nextState ? 1 : -1)
            ),
          }
        : prev
    );
    setFavLoading(false);
  };

  const handleShare = async () => {
    if (typeof window === 'undefined' || !destino) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: destino.nombre, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Usuario canceló compartir
    }
  };

  const handleWhatsAppClick = async () => {
    if (!destino?.whatsapp) return;
    await registrarClicWhatsApp(destino.id);
    const url = buildWhatsAppUrl(destino.whatsapp, destino.nombre);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Cargando detalles...</p>
        </div>
      </div>
    );
  }

  if (error || !destino) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Destino no encontrado
          </h2>
          <p className="text-gray-600 mb-6">
            {error || 'El destino que buscas no existe o aún no ha sido publicado.'}
          </p>
          <Link
            href={backHref}
            className="inline-flex items-center bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  const images =
    destino.imagenes_destino.length > 0
      ? destino.imagenes_destino.map((img) => img.url)
      : [FALLBACK_IMAGE];
  const precioTexto = formatPrecio(destino);

  return (
    <div className="min-h-screen bg-gray-50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link
              href={backHref}
              className={`inline-flex items-center font-medium transition-colors ${styles.link}`}
            >
              <FaArrowLeft className="mr-2" />
              {backLabel}
            </Link>
            <div className="flex items-center space-x-3">
              {copied && (
                <span className="text-xs font-medium text-green-700 bg-green-50 px-3 py-1 rounded-full">
                  Enlace copiado
                </span>
              )}
              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartir destino"
                className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <FaShare className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleToggleFavorite}
                disabled={favLoading}
                aria-label={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                className={`p-2 transition-colors ${
                  isFavorite ? 'text-red-500' : 'text-gray-400 hover:text-red-500'
                }`}
              >
                <FaHeart className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Galería principal */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
          <div className="relative h-80 sm:h-96 md:h-[500px]">
            <Image
              src={images[selectedImage] || FALLBACK_IMAGE}
              alt={destino.nombre}
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent">
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  {destino.categorias?.nombre && (
                    <span
                      className={`${styles.badge} text-white px-4 py-1.5 rounded-full text-sm font-semibold`}
                    >
                      {destino.categorias.nombre}
                    </span>
                  )}
                  {precioTexto && (
                    <span className="bg-green-600 text-white px-4 py-1.5 rounded-full text-sm font-bold">
                      {precioTexto}
                    </span>
                  )}
                </div>
                <h1 className="text-3xl md:text-5xl font-bold mb-2 drop-shadow-lg">
                  {destino.nombre}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm md:text-base">
                  {destino.ubicacion && (
                    <div className="flex items-center space-x-1.5">
                      <FaMapMarkerAlt className="w-4 h-4 text-green-300" />
                      <span className="font-medium">{destino.ubicacion}</span>
                    </div>
                  )}
                  <div className="flex items-center space-x-1.5">
                    <FaStar className="w-4 h-4 text-yellow-400" />
                    <span className="font-medium">
                      {Number(destino.calificacion_prom || 0).toFixed(1)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <FaEye className="w-4 h-4 text-white/80" />
                    <span>{destino.vistas_total} vistas</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <FaHeart className="w-4 h-4 text-red-300" />
                    <span>{destino.favoritos_total} favoritos</span>
                  </div>
                </div>
              </div>
            </div>

            {images.length > 1 && (
              <div className="absolute bottom-6 right-6 flex space-x-2">
                {images.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`Ver imagen ${index + 1}`}
                    className={`w-3 h-3 rounded-full transition-colors ${
                      index === selectedImage ? 'bg-white' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="p-4 sm:p-6 border-b">
              <div className="flex space-x-3 overflow-x-auto">
                {images.map((image, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    className={`relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all ${
                      index === selectedImage ? styles.border : 'border-gray-200'
                    }`}
                  >
                    <Image
                      src={image}
                      alt={`${destino.nombre} - Imagen ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contenido principal */}
          <div className="lg:col-span-2 space-y-8">
            {/* Descripción y secciones */}
            <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Descripción</h2>
              <p className="text-gray-600 leading-relaxed text-lg mb-6 whitespace-pre-line">
                {destino.descripcion || 'Sin descripción disponible.'}
              </p>

              {destino.secciones_destino.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-gray-800">
                    Información Adicional
                  </h3>
                  {destino.secciones_destino.map((sec) => (
                    <div key={sec.id} className="p-4 bg-gray-50 rounded-xl">
                      <h4 className={`text-lg font-bold mb-1 ${styles.heading}`}>
                        {sec.titulo}
                      </h4>
                      <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                        {sec.contenido}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Servicios */}
            {destino.servicios.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-5">
                  Servicios Incluidos
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {destino.servicios.map((servicio, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
                    >
                      <span className={`w-2.5 h-2.5 ${styles.dot} rounded-full flex-shrink-0`} />
                      <span className="text-gray-700 font-medium">{servicio}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Puntos destacados */}
            {destino.destacados.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-gray-800 mb-5">
                  Puntos Destacados
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {destino.destacados.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg"
                    >
                      <FaStar className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                      <span className="text-gray-800 font-medium">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Incluye / No incluye / Requisitos / Info extra */}
            {(destino.incluye ||
              destino.no_incluye ||
              destino.requisitos ||
              destino.info_adicional) && (
              <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {destino.incluye && (
                  <div className="p-4 bg-green-50 rounded-xl">
                    <div className="flex items-center space-x-2 mb-2 text-green-800 font-bold">
                      <FaCheckCircle className="w-4 h-4" />
                      <span>Incluye</span>
                    </div>
                    <p className="text-gray-700 text-sm whitespace-pre-line">
                      {destino.incluye}
                    </p>
                  </div>
                )}
                {destino.no_incluye && (
                  <div className="p-4 bg-red-50 rounded-xl">
                    <div className="flex items-center space-x-2 mb-2 text-red-800 font-bold">
                      <FaTimesCircle className="w-4 h-4" />
                      <span>No Incluye</span>
                    </div>
                    <p className="text-gray-700 text-sm whitespace-pre-line">
                      {destino.no_incluye}
                    </p>
                  </div>
                )}
                {destino.requisitos && (
                  <div className="p-4 bg-blue-50 rounded-xl">
                    <div className="flex items-center space-x-2 mb-2 text-blue-800 font-bold">
                      <FaInfoCircle className="w-4 h-4" />
                      <span>Requisitos</span>
                    </div>
                    <p className="text-gray-700 text-sm whitespace-pre-line">
                      {destino.requisitos}
                    </p>
                  </div>
                )}
                {destino.info_adicional && (
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center space-x-2 mb-2 text-gray-800 font-bold">
                      <FaInfoCircle className="w-4 h-4" />
                      <span>Notas Adicionales</span>
                    </div>
                    <p className="text-gray-700 text-sm whitespace-pre-line">
                      {destino.info_adicional}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Información rápida */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                Información Rápida
              </h3>
              <div className="space-y-4">
                {destino.ubicacion && (
                  <div className="flex items-center space-x-3">
                    <FaMapMarkerAlt className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <div>
                      <p className="text-gray-500 text-xs">Ubicación</p>
                      <p className="font-semibold text-gray-800">{destino.ubicacion}</p>
                    </div>
                  </div>
                )}
                {destino.duracion_texto && (
                  <div className="flex items-center space-x-3">
                    <FaClock className="w-5 h-5 text-blue-500 flex-shrink-0" />
                    <div>
                      <p className="text-gray-500 text-xs">Duración</p>
                      <p className="font-semibold text-gray-800">
                        {destino.duracion_texto}
                      </p>
                    </div>
                  </div>
                )}
                {precioTexto && (
                  <div className="flex items-center space-x-3">
                    <FaMoneyBillWave className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <div>
                      <p className="text-gray-500 text-xs">Precio</p>
                      <p className="font-semibold text-green-700">{precioTexto}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Contacto / WhatsApp */}
            <div
              className={`bg-gradient-to-r ${styles.card} rounded-2xl p-6 text-white text-center shadow-lg`}
            >
              <h3 className="text-xl font-bold mb-2">¿Te interesa este destino?</h3>
              <p className="text-white/90 text-sm mb-4">
                Comunícate directamente con el operador para reservas y consultas.
              </p>
              {destino.whatsapp ? (
                <button
                  type="button"
                  onClick={handleWhatsAppClick}
                  className="w-full bg-white text-green-700 font-bold py-3 px-6 rounded-xl hover:bg-green-50 transition-colors flex items-center justify-center space-x-2"
                >
                  <FaWhatsapp className="w-5 h-5 text-green-600" />
                  <span>Contactar por WhatsApp</span>
                </button>
              ) : destino.telefono_contacto ? (
                <a
                  href={`tel:${destino.telefono_contacto}`}
                  className={`block w-full bg-white font-bold py-3 px-6 rounded-xl transition-colors ${styles.buttonText}`}
                >
                  Llamar Ahora
                </a>
              ) : (
                <p className="text-sm text-white/80">
                  Información de contacto no disponible.
                </p>
              )}
            </div>

            {/* Datos de contacto */}
            {(destino.telefono_contacto ||
              destino.email_contacto ||
              destino.sitio_web) && (
              <div className="bg-white rounded-2xl shadow-lg p-6 space-y-3">
                <h3 className="text-lg font-bold text-gray-800 mb-2">Contacto</h3>
                {destino.telefono_contacto && (
                  <a
                    href={`tel:${destino.telefono_contacto}`}
                    className="flex items-center space-x-3 text-gray-700 hover:text-green-700 transition-colors"
                  >
                    <FaPhone className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <span>{destino.telefono_contacto}</span>
                  </a>
                )}
                {destino.email_contacto && (
                  <a
                    href={`mailto:${destino.email_contacto}`}
                    className="flex items-center space-x-3 text-gray-700 hover:text-green-700 transition-colors break-all"
                  >
                    <FaEnvelope className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <span>{destino.email_contacto}</span>
                  </a>
                )}
                {destino.sitio_web && (
                  <a
                    href={destino.sitio_web}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-3 text-gray-700 hover:text-green-700 transition-colors break-all"
                  >
                    <FaGlobe className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <span>{destino.sitio_web}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
