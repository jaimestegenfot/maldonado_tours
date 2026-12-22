'use client';

import { useEffect, useState } from 'react';
import {
  FaBuilding,
  FaMapMarkerAlt,
  FaPhone,
  FaSearch,
  FaShieldAlt,
  FaUser,
  FaUsers,
} from 'react-icons/fa';
import { useAuth } from '@/components/AuthProvider';
import { createClient } from '@/lib/supabase/client';
import type { Perfil, RolUsuario } from '@/lib/supabase/types';

export default function AdminUsuariosPage() {
  const { user: currentAdmin } = useAuth();
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [destinosPorUsuario, setDestinosPorUsuario] = useState<
    Record<string, number>
  >({});
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [rolFilter, setRolFilter] = useState<'todos' | RolUsuario>('todos');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const supabase = createClient();

        const [perfilesRes, destinosRes] = await Promise.all([
          supabase
            .from('perfiles')
            .select('*')
            .order('creado_en', { ascending: false }),
          supabase
            .from('destinos')
            .select('usuario_id')
            .is('eliminado_en', null),
        ]);

        if (perfilesRes.error) throw perfilesRes.error;
        if (destinosRes.error) throw destinosRes.error;

        setPerfiles((perfilesRes.data as Perfil[]) || []);

        const counts: Record<string, number> = {};
        for (const row of destinosRes.data || []) {
          const uid = row.usuario_id as string;
          counts[uid] = (counts[uid] || 0) + 1;
        }
        setDestinosPorUsuario(counts);
      } catch (err) {
        console.error('Error al cargar usuarios:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los usuarios.'
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleChangeRole = async (perfilId: string, nuevoRol: RolUsuario) => {
    if (perfilId === currentAdmin?.id) {
      setError('No puedes cambiar tu propio rol desde aquí.');
      return;
    }

    setUpdatingId(perfilId);
    setError('');
    setFeedback('');

    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from('perfiles')
        .update({ rol: nuevoRol })
        .eq('id', perfilId);

      if (updateErr) throw updateErr;

      setPerfiles((prev) =>
        prev.map((p) => (p.id === perfilId ? { ...p, rol: nuevoRol } : p))
      );
      setFeedback(`Rol actualizado a "${nuevoRol}".`);
    } catch (err) {
      console.error('Error al cambiar rol:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el rol del usuario.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = perfiles.filter((p) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      (p.nombre_completo || '').toLowerCase().includes(term) ||
      (p.correo || '').toLowerCase().includes(term) ||
      (p.empresa || '').toLowerCase().includes(term);
    const matchesRol = rolFilter === 'todos' || p.rol === rolFilter;
    return matchesSearch && matchesRol;
  });

  const totalAdmins = perfiles.filter((p) => p.rol === 'admin').length;
  const totalOperadores = perfiles.filter((p) => p.rol === 'operador').length;

  return (
    <div className="space-y-6">
      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow border border-gray-100 flex items-center space-x-4">
          <div className="w-11 h-11 bg-cyan-100 rounded-xl flex items-center justify-center">
            <FaUsers className="w-5 h-5 text-cyan-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Total Usuarios</p>
            <p className="text-2xl font-bold text-gray-800">{perfiles.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow border border-gray-100 flex items-center space-x-4">
          <div className="w-11 h-11 bg-green-100 rounded-xl flex items-center justify-center">
            <FaUser className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Operadores</p>
            <p className="text-2xl font-bold text-gray-800">{totalOperadores}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow border border-gray-100 flex items-center space-x-4">
          <div className="w-11 h-11 bg-purple-100 rounded-xl flex items-center justify-center">
            <FaShieldAlt className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Administradores</p>
            <p className="text-2xl font-bold text-gray-800">{totalAdmins}</p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-6">
        <h2 className="text-2xl font-bold text-gray-800">Gestión de Usuarios</h2>
        <p className="text-sm text-gray-500 mt-1">
          Consulta operadores registrados y administra sus permisos.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          <div className="sm:col-span-2 relative">
            <FaSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, correo o empresa..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
          <select
            value={rolFilter}
            onChange={(e) =>
              setRolFilter(e.target.value as 'todos' | RolUsuario)
            }
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
          >
            <option value="todos">Todos los roles</option>
            <option value="operador">Operadores</option>
            <option value="admin">Administradores</option>
          </select>
        </div>
      </div>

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

      {/* Lista de usuarios */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
            <p className="text-gray-500">Cargando usuarios...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No se encontraron usuarios.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filtered.map((perfil) => {
              const isSelf = perfil.id === currentAdmin?.id;
              const numDestinos = destinosPorUsuario[perfil.id] || 0;

              return (
                <div
                  key={perfil.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start space-x-4 min-w-0">
                    {perfil.avatar_url ? (
                      <img
                        src={perfil.avatar_url}
                        alt={perfil.nombre_completo || 'Avatar'}
                        className="w-12 h-12 rounded-full object-cover flex-shrink-0 border border-gray-200"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                        {(perfil.nombre_completo || perfil.correo || 'U')
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900 truncate">
                          {perfil.nombre_completo || 'Sin nombre'}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            perfil.rol === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {perfil.rol === 'admin' ? 'Admin' : 'Operador'}
                        </span>
                        {isSelf && (
                          <span className="text-xs text-gray-400">(Tú)</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 break-all">
                        {perfil.correo || '—'}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mt-1.5">
                        {perfil.empresa && (
                          <span className="flex items-center space-x-1">
                            <FaBuilding className="w-3 h-3" />
                            <span>{perfil.empresa}</span>
                          </span>
                        )}
                        {perfil.telefono && (
                          <span className="flex items-center space-x-1">
                            <FaPhone className="w-3 h-3" />
                            <span>{perfil.telefono}</span>
                          </span>
                        )}
                        {perfil.ubicacion && (
                          <span className="flex items-center space-x-1">
                            <FaMapMarkerAlt className="w-3 h-3" />
                            <span>{perfil.ubicacion}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 flex-shrink-0">
                    <div className="text-left lg:text-right text-xs text-gray-500">
                      <p className="font-semibold text-gray-800 text-sm">
                        {numDestinos} destinos
                      </p>
                      <p>
                        Desde{' '}
                        {new Date(perfil.creado_en).toLocaleDateString('es-PE')}
                      </p>
                    </div>

                    <select
                      value={perfil.rol}
                      disabled={isSelf || updatingId === perfil.id}
                      onChange={(e) =>
                        handleChangeRole(perfil.id, e.target.value as RolUsuario)
                      }
                      aria-label={`Rol de ${perfil.nombre_completo || perfil.correo}`}
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium disabled:opacity-60"
                    >
                      <option value="operador">Operador</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
