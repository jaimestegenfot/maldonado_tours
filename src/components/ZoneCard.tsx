'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { FaMapMarkerAlt, FaStar, FaEye, FaHeart } from 'react-icons/fa';
import { formatPrecio, getRutaPublicaPorCategoria } from '@/lib/supabase/destinos';
import type { DestinoConRelaciones } from '@/lib/supabase/types';

interface ZoneCardProps {
  zone: DestinoConRelaciones;
}

const FALLBACK_IMAGE =
  'https://www.lorenzoexpeditions.com/wp-content/uploads/2022/12/RESERVA-TAMBOPATA-1-2-scaled.jpg';

export default function ZoneCard({ zone }: ZoneCardProps) {
  const pathname = usePathname();
  const isFromViajes = pathname === '/viajes';
  const isFromRestaurantes = pathname === '/restaurantes';
  const isFromHospedajes = pathname === '/hospedajes';

  const mainImage = zone.imagenes_destino?.[0]?.url || FALLBACK_IMAGE;
  const idOrSlug = zone.slug || zone.id;

  let detailRoute = getRutaPublicaPorCategoria(zone.categorias?.slug, idOrSlug);
  if (isFromViajes) detailRoute = `/viajes/${idOrSlug}`;
  if (isFromRestaurantes) detailRoute = `/restaurantes/${idOrSlug}`;
  if (isFromHospedajes) detailRoute = `/hospedajes/${idOrSlug}`;

  const precioTexto = formatPrecio(zone);
  const categoriaNombre = zone.categorias?.nombre || '';

  let badgeColor = 'from-blue-500 to-blue-600';
  if (zone.categorias?.slug === 'viajes' || isFromViajes) {
    badgeColor = 'from-green-500 to-green-600';
  } else if (zone.categorias?.slug === 'restaurantes' || isFromRestaurantes) {
    badgeColor = 'from-orange-500 to-orange-600';
  } else if (zone.categorias?.slug === 'hospedajes' || isFromHospedajes) {
    badgeColor = 'from-purple-500 to-purple-600';
  }

  return (
    <div className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 border border-gray-100 flex flex-col">
      {/* Imagen con overlay */}
      <div className="relative h-56 overflow-hidden flex-shrink-0">
        <Image
          src={mainImage}
          alt={zone.nombre}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover group-hover:scale-110 transition-transform duration-700"
        />

        {/* Overlay gradiente */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Badge categoría */}
        {categoriaNombre && (
          <div className="absolute top-4 left-4">
            <span
              className={`bg-gradient-to-r ${badgeColor} text-white px-4 py-1.5 rounded-full text-sm font-semibold shadow-lg backdrop-blur-sm`}
            >
              {categoriaNombre}
            </span>
          </div>
        )}

        {precioTexto && (
          <div className="absolute top-4 right-4">
            <span className="bg-gradient-to-r from-green-500 to-green-600 text-white px-3.5 py-1.5 rounded-full text-sm font-bold shadow-lg">
              {precioTexto}
            </span>
          </div>
        )}

        {/* Rating + métricas */}
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-sm drop-shadow">
          <div className="flex items-center space-x-1">
            <FaStar className="w-4 h-4 text-yellow-400 fill-current" />
            <span className="font-semibold">
              {Number(zone.calificacion_prom || 0).toFixed(1)}
            </span>
          </div>
          <div className="flex items-center space-x-3 text-xs">
            <span className="flex items-center space-x-1">
              <FaEye className="w-3.5 h-3.5" />
              <span>{zone.vistas_total}</span>
            </span>
            <span className="flex items-center space-x-1">
              <FaHeart className="w-3.5 h-3.5 text-red-300" />
              <span>{zone.favoritos_total}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div className="p-6 flex flex-col flex-1">
        <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-green-600 transition-colors duration-300">
          {zone.nombre}
        </h3>

        <p className="text-gray-600 mb-4 line-clamp-3 leading-relaxed flex-1">
          {zone.descripcion || 'Sin descripción disponible.'}
        </p>

        {/* Ubicación */}
        {zone.ubicacion && (
          <div className="flex items-center text-gray-500 text-sm mb-4 p-3 bg-gray-50 rounded-lg">
            <FaMapMarkerAlt className="w-4 h-4 mr-2 text-green-500 flex-shrink-0" />
            <span className="font-medium truncate">{zone.ubicacion}</span>
          </div>
        )}

        {/* Botón */}
        <Link
          href={detailRoute}
          className="group/btn inline-flex items-center justify-center w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl mt-auto"
        >
          <FaEye className="w-4 h-4 mr-2 group-hover/btn:animate-pulse" />
          Ver Detalles
        </Link>
      </div>
    </div>
  );
}
