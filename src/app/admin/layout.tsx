'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FaBars, FaShieldAlt, FaTimes } from 'react-icons/fa';
import AdminSidebar from '@/components/AdminSidebar';
import { useAuth } from '@/components/AuthProvider';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4" />
          <p className="text-gray-600">Verificando acceso de administrador...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md border border-gray-100">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaShieldAlt className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            Acceso Restringido
          </h1>
          <p className="text-gray-600 mb-6">
            Esta sección es exclusiva para administradores de PEM Tours.
          </p>
          <Link
            href="/"
            className="inline-block bg-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 rounded-2xl">
      {/* Header Admin */}
      <div className="bg-white shadow-sm border-b rounded-t-2xl">
        <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Abrir menú de administración"
              className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
            >
              {mobileMenuOpen ? (
                <FaTimes className="w-5 h-5" />
              ) : (
                <FaBars className="w-5 h-5" />
              )}
            </button>
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <FaShieldAlt className="w-5 h-5 text-green-700" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-gray-800 leading-tight">
                Panel de Administración
              </h1>
              <p className="text-xs sm:text-sm text-gray-500">
                {user.name} · Administrador
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="text-sm font-medium text-green-700 hover:text-green-800 bg-green-50 hover:bg-green-100 px-3.5 py-2 rounded-lg transition-colors"
          >
            Ver sitio
          </Link>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-6">
        <div className="flex flex-col md:flex-row items-start">
          {/* Sidebar escritorio */}
          <div className="hidden md:block">
            <AdminSidebar onLogout={logout} />
          </div>

          {/* Sidebar móvil desplegable */}
          {mobileMenuOpen && (
            <div className="w-full md:hidden mb-4">
              <AdminSidebar
                onLogout={logout}
                mobileClose={() => setMobileMenuOpen(false)}
              />
            </div>
          )}

          {/* Contenido */}
          <div className="flex-1 w-full min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
