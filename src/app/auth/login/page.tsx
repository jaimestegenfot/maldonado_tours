'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaCheckCircle,
  FaExclamationCircle,
} from 'react-icons/fa';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/components/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const remembered = localStorage.getItem('rememberedEmail');
      if (remembered) setEmail(remembered);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [authLoading, user, router]);

  const mapAuthError = (message: string): string => {
    const lower = message.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos. Verifica tus credenciales.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada.';
    }
    if (lower.includes('too many requests')) {
      return 'Demasiados intentos. Espera un momento antes de volver a intentar.';
    }
    return message;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !password) {
      setError('Por favor, completa tu correo electrónico y contraseña.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

      if (signInError) {
        setError(mapAuthError(signInError.message));
        setSubmitting(false);
        return;
      }

      if (typeof window !== 'undefined') {
        if (rememberMe) {
          localStorage.setItem('rememberedEmail', trimmedEmail);
        } else {
          localStorage.removeItem('rememberedEmail');
        }
      }

      let targetRoute = '/dashboard';
      if (signInData.user) {
        const { data: perfil } = await supabase
          .from('perfiles')
          .select('rol')
          .eq('id', signInData.user.id)
          .maybeSingle();

        if (perfil?.rol === 'admin') {
          targetRoute = '/admin';
        }
      }

      setSuccess('¡Inicio de sesión exitoso! Redirigiendo a tu panel...');
      router.push(targetRoute);
      router.refresh();
    } catch (err) {
      console.error('Error al iniciar sesión:', err);
      setError('Ocurrió un error al iniciar sesión. Intenta nuevamente.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center py-6 px-2 sm:px-4">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 border border-gray-100">
        {/* Panel lateral visual */}
        <div className="relative hidden lg:flex flex-col justify-between p-10 text-white min-h-[560px]">
          <img
            src="https://www.lorenzoexpeditions.com/wp-content/uploads/2022/12/RESERVA-TAMBOPATA-1-2-scaled.jpg"
            alt="Reserva Nacional Tambopata"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-green-950/85 via-green-900/75 to-green-700/65" />

          <div className="relative z-10 flex items-center space-x-3">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-lg p-1">
              <Image
                src="/logo/logo.png"
                alt="Logo PEM Tours"
                width={40}
                height={40}
                className="object-contain"
              />
            </div>
            <span className="text-2xl font-extrabold tracking-tight">PEM Tours</span>
          </div>

          <div className="relative z-10 space-y-4">
            <h2 className="text-3xl font-extrabold leading-tight drop-shadow">
              Bienvenido de vuelta a la Amazonía
            </h2>
            <p className="text-green-100 text-base leading-relaxed">
              Accede a tu panel de operador turístico para gestionar tus destinos,
              revisar estadísticas y conectar con más viajeros.
            </p>
          </div>

          <div className="relative z-10 text-xs text-green-200">
            Madre de Dios, Perú · Plataforma Turística
          </div>
        </div>

        {/* Formulario de inicio de sesión */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center space-x-2 text-sm text-gray-500 hover:text-green-700 transition-colors mb-5"
            >
              <FaArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al inicio</span>
            </Link>

            <div className="flex items-center space-x-3 lg:hidden mb-4">
              <Image
                src="/logo/logo.png"
                alt="Logo PEM Tours"
                width={40}
                height={40}
                className="object-contain"
              />
              <span className="text-xl font-extrabold text-green-800">PEM Tours</span>
            </div>

            <h1 className="text-3xl font-extrabold text-gray-900">Iniciar Sesión</h1>
            <p className="text-gray-600 mt-2">
              Ingresa tus credenciales para acceder a tu cuenta.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start space-x-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
              <FaExclamationCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-start space-x-3 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
              <FaCheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Correo Electrónico
              </label>
              <div className="relative">
                <FaEnvelope className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Contraseña
              </label>
              <div className="relative">
                <FaLock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  required
                  className="w-full pl-11 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <FaEyeSlash className="w-4 h-4" /> : <FaEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center space-x-2 text-gray-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-green-600 rounded"
                />
                <span>Recordarme</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <span>Iniciar Sesión</span>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-600">
            ¿Aún no tienes una cuenta?{' '}
            <Link
              href="/auth/register"
              className="text-green-700 font-bold hover:text-green-800 hover:underline transition-colors"
            >
              Regístrate gratis
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
