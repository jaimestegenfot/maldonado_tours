'use client';

import { useEffect, useState } from 'react';
import ZoneCard from '@/components/ZoneCard';
import { heroImages } from '@/lib/mockData';
import { fetchDestinosPublicos } from '@/lib/supabase/destinos';
import type { DestinoConRelaciones } from '@/lib/supabase/types';

export default function RestaurantesPage() {
  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDestinosPublicos({ categoriaSlug: 'restaurantes' })
      .then(setDestinos)
      .catch((err) => console.error('Error al cargar restaurantes:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-16">
      {/* HERO */}
      <section className="relative h-[40vh] md:h-[60vh] flex items-center justify-center overflow-hidden rounded-3xl shadow-lg mb-8">
        <img
          src={heroImages.restaurantes}
          alt="Restaurantes en la Amazonía"
          className="absolute inset-0 w-full h-full object-cover object-center z-0"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-green-900/60 to-green-700/40 z-10" />
        <div className="relative z-20 text-center text-white px-4 max-w-2xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 drop-shadow-lg">
            Restaurantes Amazónicos
          </h1>
          <p className="text-lg md:text-xl text-green-100 drop-shadow">
            Descubre la mejor gastronomía local y sabores únicos de Madre de Dios.
          </p>
        </div>
      </section>

      {/* LISTADO */}
      <section className="max-w-6xl mx-auto px-4">
        <h2 className="text-2xl font-bold mb-8 text-green-900">
          Restaurantes Destacados
        </h2>
        {loading ? (
          <div className="text-center py-12 text-gray-500">
            Cargando restaurantes...
          </div>
        ) : destinos.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Aún no hay restaurantes publicados en esta categoría.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {destinos.map((zone) => (
              <ZoneCard key={zone.id} zone={zone} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
