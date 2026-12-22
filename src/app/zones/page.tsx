'use client';

import { useCallback, useEffect, useState } from 'react';
import ZoneCard from '@/components/ZoneCard';
import {
  fetchCategorias,
  fetchDestinosPublicos,
} from '@/lib/supabase/destinos';
import type { Categoria, DestinoConRelaciones } from '@/lib/supabase/types';

export default function ZonesPage() {
  const [destinos, setDestinos] = useState<DestinoConRelaciones[]>([]);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [filters, setFilters] = useState({
    category: '',
    location: '',
    search: '',
  });
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async (nextFilters = filters) => {
    setLoading(true);
    try {
      const [cats, list] = await Promise.all([
        fetchCategorias(),
        fetchDestinosPublicos({
          categoriaSlug: nextFilters.category || undefined,
          ubicacion: nextFilters.location || undefined,
          busqueda: nextFilters.search || undefined,
        }),
      ]);
      setCategories(cats);
      setDestinos(list);
    } catch (error) {
      console.error('Error al cargar destinos:', error);
      setDestinos([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const next = { ...filters, [name]: value };
    setFilters(next);
    loadData(next);
  };

  const grouped = categories.map((cat) => ({
    ...cat,
    destinos: destinos.filter((d) => d.categoria_id === cat.id),
  }));

  return (
    <div className="text-black">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">Destinos Turísticos</h1>
      <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <select
          name="category"
          value={filters.category}
          onChange={handleFilterChange}
          className="border border-gray-300 rounded-md px-4 py-2"
        >
          <option value="">Todas las categorías</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.nombre}
            </option>
          ))}
        </select>
        <input
          type="text"
          name="location"
          value={filters.location}
          onChange={handleFilterChange}
          placeholder="Buscar por ubicación"
          className="border border-gray-300 rounded-md px-4 py-2"
        />
        <input
          type="text"
          name="search"
          value={filters.search}
          onChange={handleFilterChange}
          placeholder="Buscar por nombre o descripción"
          className="border border-gray-300 rounded-md px-4 py-2"
        />
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Cargando destinos...</div>
      ) : grouped.every((g) => g.destinos.length === 0) ? (
        <div className="text-center py-12 text-gray-500">
          No se encontraron destinos turísticos publicados aún.
        </div>
      ) : (
        <div className="space-y-12">
          {grouped.map(
            (group) =>
              group.destinos.length > 0 && (
                <div key={group.id}>
                  <h2 className="text-2xl font-semibold mb-4 text-green-800">
                    {group.nombre}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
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
  );
}
