import { createClient } from './client';
import type {
  Categoria,
  CrearDestinoPayload,
  Destino,
  DestinoConRelaciones,
  EstadoDestino,
} from './types';

export const STORAGE_BUCKET = 'imagenes-destinos';

const DESTINO_SELECT = `
  *,
  categorias ( id, nombre, slug, posicion ),
  imagenes_destino ( id, destino_id, url, descripcion, es_principal, posicion, creado_en ),
  secciones_destino ( id, destino_id, titulo, contenido, posicion, creado_en )
`;

function ordenarRelaciones(destino: DestinoConRelaciones): DestinoConRelaciones {
  return {
    ...destino,
    servicios: Array.isArray(destino.servicios) ? destino.servicios : [],
    destacados: Array.isArray(destino.destacados) ? destino.destacados : [],
    imagenes_destino: [...(destino.imagenes_destino || [])].sort((a, b) => {
      if (a.es_principal !== b.es_principal) return a.es_principal ? -1 : 1;
      return a.posicion - b.posicion;
    }),
    secciones_destino: [...(destino.secciones_destino || [])].sort(
      (a, b) => a.posicion - b.posicion
    ),
  };
}

export async function fetchCategorias(): Promise<Categoria[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('categorias')
    .select('id, nombre, slug, posicion')
    .order('posicion', { ascending: true });

  if (error) throw error;
  return (data || []) as Categoria[];
}

export async function fetchDestinosPublicos(options?: {
  categoriaSlug?: string;
  categoriaNombre?: string;
  ubicacion?: string;
  busqueda?: string;
}): Promise<DestinoConRelaciones[]> {
  const supabase = createClient();

  let query = supabase
    .from('destinos')
    .select(DESTINO_SELECT)
    .eq('estado', 'activo')
    .is('eliminado_en', null)
    .order('creado_en', { ascending: false });

  if (options?.ubicacion?.trim()) {
    query = query.ilike('ubicacion', `%${options.ubicacion.trim()}%`);
  }

  if (options?.busqueda?.trim()) {
    const term = options.busqueda.trim();
    query = query.or(`nombre.ilike.%${term}%,descripcion.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw error;

  let destinos = ((data || []) as DestinoConRelaciones[]).map(ordenarRelaciones);

  if (options?.categoriaSlug) {
    const slug = options.categoriaSlug.toLowerCase();
    destinos = destinos.filter((d) => d.categorias?.slug?.toLowerCase() === slug);
  }

  if (options?.categoriaNombre) {
    const nombre = options.categoriaNombre.toLowerCase();
    destinos = destinos.filter(
      (d) => d.categorias?.nombre?.toLowerCase() === nombre
    );
  }

  return destinos;
}

export async function fetchDestinosUsuario(
  usuarioId: string
): Promise<DestinoConRelaciones[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('destinos')
    .select(DESTINO_SELECT)
    .eq('usuario_id', usuarioId)
    .is('eliminado_en', null)
    .order('creado_en', { ascending: false });

  if (error) throw error;
  return ((data || []) as DestinoConRelaciones[]).map(ordenarRelaciones);
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchDestinoPorIdOSlug(
  idOrSlug: string
): Promise<DestinoConRelaciones | null> {
  const supabase = createClient();
  const column = UUID_REGEX.test(idOrSlug) ? 'id' : 'slug';

  const { data, error } = await supabase
    .from('destinos')
    .select(DESTINO_SELECT)
    .eq(column, idOrSlug)
    .is('eliminado_en', null)
    .maybeSingle();

  if (error) throw error;
  return data ? ordenarRelaciones(data as DestinoConRelaciones) : null;
}

export async function uploadDestinoImages(
  userId: string,
  files: File[]
): Promise<string[]> {
  const supabase = createClient();
  const urls: string[] = [];

  for (const file of files) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const uniqueName =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const filePath = `${userId}/${uniqueName}.${ext}`;

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    urls.push(data.publicUrl);
  }

  return urls;
}

export async function uploadAvatarImage(
  userId: string,
  file: File
): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function crearDestinoRPC(
  payload: CrearDestinoPayload
): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('crear_destino', { p: payload });

  if (error) throw error;
  return data as string;
}

export async function eliminarDestino(destinoId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from('destinos').delete().eq('id', destinoId);

  if (error) throw error;
}

export function getMonedaSimbolo(moneda?: string | null): string {
  switch (moneda) {
    case 'PEN':
      return 'S/';
    case 'EUR':
      return '€';
    case 'USD':
    default:
      return '$';
  }
}

export function formatPrecio(destino: Partial<Destino>): string | null {
  if (destino.precio_desde === null || destino.precio_desde === undefined) {
    return null;
  }
  const prefijo = destino.prefijo_precio?.trim() ? `${destino.prefijo_precio} ` : '';
  const simbolo = getMonedaSimbolo(destino.moneda);
  const unidad = destino.unidad_precio?.trim() ? ` ${destino.unidad_precio}` : '';
  return `${prefijo}${simbolo}${Number(destino.precio_desde).toLocaleString('es-PE', {
    minimumFractionDigits: Number.isInteger(Number(destino.precio_desde)) ? 0 : 2,
    maximumFractionDigits: 2,
  })}${unidad}`;
}

export function getRutaPublicaPorCategoria(
  slug: string | null | undefined,
  idOrSlug: string
): string {
  switch (slug?.toLowerCase()) {
    case 'viajes':
      return `/viajes/${idOrSlug}`;
    case 'restaurantes':
      return `/restaurantes/${idOrSlug}`;
    case 'hospedajes':
      return `/hospedajes/${idOrSlug}`;
    case 'zonas':
    default:
      return `/zones/${idOrSlug}`;
  }
}

export function getEstadoMeta(estado: EstadoDestino): {
  label: string;
  className: string;
} {
  switch (estado) {
    case 'activo':
      return { label: 'Activo', className: 'bg-green-100 text-green-800' };
    case 'pendiente':
      return { label: 'Pendiente', className: 'bg-yellow-100 text-yellow-800' };
    case 'archivado':
      return { label: 'Archivado', className: 'bg-slate-100 text-slate-700' };
    case 'rechazado':
      return { label: 'Rechazado', className: 'bg-red-100 text-red-700' };
    case 'borrador':
    default:
      return { label: 'Borrador', className: 'bg-gray-100 text-gray-800' };
  }
}

export function buildWhatsAppUrl(
  whatsapp: string,
  nombreDestino?: string
): string {
  const digits = whatsapp.replace(/\D/g, '');
  const text = nombreDestino
    ? encodeURIComponent(
        `Hola, me interesa obtener más información sobre "${nombreDestino}" en PEM Tours.`
      )
    : encodeURIComponent('Hola, me gustaría obtener más información desde PEM Tours.');
  return `https://wa.me/${digits}?text=${text}`;
}
