'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  FaUser,
  FaEnvelope,
  FaBuilding,
  FaPhone,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaCheckCircle,
  FaExclamationCircle,
} from 'react-icons/fa';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/components/AuthProvider';

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshPerfil } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace('/dashboard');
    }
  }, [authLoading, user, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const mapSignUpError = (message: string): string => {
    const lower = message.toLowerCase();
    if (lower.includes('already registered') || lower.includes('already exists')) {
      return 'Este correo electrónico ya está registrado. Intenta iniciar sesión.';
    }
    if (lower.includes('password should be at least')) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    return message;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim().toLowerCase();
    const trimmedCompany = formData.company.trim();
    const trimmedPhone = formData.phone.trim();

    if (!trimmedName || !trimmedEmail || !formData.password || !formData.confirmPassword) {
      setError('Por favor, completa todos los campos obligatorios.');
      return;
    }

    if (trimmedName.length < 3) {
      setError('El nombre completo debe tener al menos 3 caracteres.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    if (formData.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    if (!formData.acceptTerms) {
      setError('Debes aceptar los términos de servicio y la política de privacidad.');
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: formData.password,
        options: {
          // El trigger public.crear_perfil_usuario() lee raw_user_meta_data->>'nombre_completo'
          data: {
            nombre_completo: trimmedName,
          },
        },
      });

      if (signUpError) {
        setError(mapSignUpError(signUpError.message));
        setSubmitting(false);
        return;
      }

      // Si hay sesión activa inmediata, completamos empresa y teléfono en public.perfiles
      if (data.session && data.user && (trimmedCompany || trimmedPhone)) {
        const { error: perfilError } = await supabase
          .from('perfiles')
          .update({
            empresa: trimmedCompany || null,
            telefono: trimmedPhone || null,
          })
          .eq('id', data.user.id);

        if (perfilError) {
          console.error('Error al actualizar datos extra del perfil:', perfilError);
        }
      }

      if (data.session) {
        await refreshPerfil();
        setSuccess('¡Cuenta creada con éxito! Redirigiendo a tu panel...');
        router.push('/dashboard');
        router.refresh();
      } else {
        setSuccess(
          '¡Cuenta creada! Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
        );
        setSubmitting(false);
      }
    } catch (err) {
      console.error('Error al registrar usuario:', err);
      setError('Ocurrió un error al crear la cuenta. Intenta nuevamente.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center py-6 px-2 sm:px-4">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 border border-gray-100">
        {/* Panel lateral visual */}
        <div className="relative hidden lg:flex flex-col justify-between p-10 text-white min-h-[640px]">
          <img
            src="https://www.peru.travel/Contenido/Uploads/lago-sandoval-interior-3_637661807837691460.jpg"
            alt="Lago Sandoval en Madre de Dios"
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

          <div className="relative z-10 space-y-5">
            <h2 className="text-3xl font-extrabold leading-tight drop-shadow">
              Únete como operador turístico
            </h2>
            <p className="text-green-100 text-base leading-relaxed">
              Crea tu cuenta gratis y muestra tus tours, hospedajes y restaurantes a
              viajeros que buscan vivir experiencias auténticas en Madre de Dios.
            </p>
            <ul className="space-y-3 text-sm text-green-50">
              <li className="flex items-center space-x-3">
                <FaCheckCircle className="w-4 h-4 text-green-300 flex-shrink-0" />
                <span>Publica y administra tus destinos en minutos</span>
              </li>
              <li className="flex items-center space-x-3">
                <FaCheckCircle className="w-4 h-4 text-green-300 flex-shrink-0" />
                <span>Consulta estadísticas de visitas y favoritos</span>
              </li>
              <li className="flex items-center space-x-3">
                <FaCheckCircle className="w-4 h-4 text-green-300 flex-shrink-0" />
                <span>Mayor visibilidad en toda la región amazónica</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 text-xs text-green-200">
            Madre de Dios, Perú · Registro gratuito
          </div>
        </div>

        {/* Formulario de registro */}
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

            <h1 className="text-3xl font-extrabold text-gray-900">Crear Cuenta</h1>
            <p className="text-gray-600 mt-2">
              Completa tus datos para registrarte en PEM Tours.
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

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="register-name"
                className="block text-sm font-semibold text-gray-700 mb-1.5"
              >
                Nombre Completo <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <FaUser className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ej. Carlos Maldonado"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-gray-700 mb-1.5"
              >
                Correo Electrónico <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <FaEnvelope className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="tucorreo@ejemplo.com"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="register-company"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Empresa / Agencia
                </label>
                <div className="relative">
                  <FaBuilding className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    value={formData.company}
                    onChange={handleChange}
                    placeholder="Opcional"
                    className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-phone"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Teléfono
                </label>
                <div className="relative">
                  <FaPhone className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+51 999 999 999"
                    className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Contraseña <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <FaLock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Mínimo 6 caracteres"
                    required
                    className="w-full pl-11 pr-11 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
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

              <div>
                <label
                  htmlFor="register-confirm-password"
                  className="block text-sm font-semibold text-gray-700 mb-1.5"
                >
                  Confirmar <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <FaLock className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Repite la contraseña"
                    required
                    className="w-full pl-11 pr-11 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={
                      showConfirmPassword ? 'Ocultar confirmación' : 'Mostrar confirmación'
                    }
                  >
                    {showConfirmPassword ? (
                      <FaEyeSlash className="w-4 h-4" />
                    ) : (
                      <FaEye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <label className="flex items-start space-x-2.5 text-sm text-gray-600 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                name="acceptTerms"
                checked={formData.acceptTerms}
                onChange={handleChange}
                className="w-4 h-4 accent-green-600 rounded mt-0.5 flex-shrink-0"
              />
              <span>
                Acepto los{' '}
                <Link href="/terms" className="text-green-700 hover:underline font-medium">
                  Términos de Servicio
                </Link>{' '}
                y la{' '}
                <Link href="/privacy" className="text-green-700 hover:underline font-medium">
                  Política de Privacidad
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Creando cuenta...</span>
                </>
              ) : (
                <span>Registrarse Gratis</span>
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-gray-200 text-center text-sm text-gray-600">
            ¿Ya tienes una cuenta?{' '}
            <Link
              href="/auth/login"
              className="text-green-700 font-bold hover:text-green-800 hover:underline transition-colors"
            >
              Iniciar Sesión
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
