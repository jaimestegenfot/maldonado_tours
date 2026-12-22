export type RolUsuario = 'operador' | 'admin';

export type EstadoDestino =
  | 'borrador'
  | 'pendiente'
  | 'activo'
  | 'archivado'
  | 'rechazado';

export type TipoNotificacion =
  | 'vista'
  | 'favorito'
  | 'calificacion'
  | 'sistema'
  | 'aprobacion'
  | 'whatsapp';

export type MonedaCodigo = 'USD' | 'PEN' | 'EUR';

export interface Perfil {
  id: string;
  rol: RolUsuario;
  nombre_completo: string | null;
  correo: string | null;
  telefono: string | null;
  empresa: string | null;
  sitio_web: string | null;
  ubicacion: string | null;
  biografia: string | null;
  avatar_url: string | null;
  creado_en: string;
  actualizado_en: string;
}

export interface PreferenciasUsuario {
  usuario_id: string;
  perfil_publico: boolean;
  mostrar_contacto: boolean;
  mostrar_ubicacion: boolean;
  notif_correo: boolean;
  notif_push: boolean;
  notif_sistema: boolean;
  notif_marketing: boolean;
  actualizado_en: string;
}

export interface Categoria {
  id: number;
  nombre: string;
  slug: string;
  posicion: number;
}

export interface ImagenDestino {
  id: string;
  destino_id: string;
  url: string;
  descripcion: string | null;
  es_principal: boolean;
  posicion: number;
  creado_en: string;
}

export interface SeccionDestino {
  id: string;
  destino_id: string;
  titulo: string;
  contenido: string;
  posicion: number;
  creado_en: string;
}

export interface Destino {
  id: string;
  usuario_id: string;
  categoria_id: number;
  nombre: string;
  slug: string | null;
  descripcion: string | null;
  ubicacion: string | null;
  precio_desde: number | null;
  moneda: MonedaCodigo;
  prefijo_precio: string | null;
  unidad_precio: string | null;
  duracion_texto: string | null;
  duracion_dias: number | null;
  duracion_noches: number | null;
  estado: EstadoDestino;
  requisitos: string | null;
  incluye: string | null;
  no_incluye: string | null;
  info_adicional: string | null;
  telefono_contacto: string | null;
  email_contacto: string | null;
  sitio_web: string | null;
  whatsapp: string | null;
  servicios: string[];
  destacados: string[];
  vistas_total: number;
  favoritos_total: number;
  clics_whatsapp_total: number;
  calificacion_prom: number;
  calificacion_total: number;
  creado_en: string;
  actualizado_en: string;
  eliminado_en: string | null;
}

export interface DestinoConRelaciones extends Destino {
  categorias: Categoria | null;
  imagenes_destino: ImagenDestino[];
  secciones_destino: SeccionDestino[];
}

export interface EstadisticaDiaria {
  destino_id: string;
  fecha: string;
  vistas: number;
  favoritos: number;
  clics_whatsapp: number;
}

export interface Notificacion {
  id: string;
  usuario_id: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string | null;
  icono: string | null;
  color: string | null;
  destino_id: string | null;
  leida: boolean;
  creado_en: string;
}

export interface CrearDestinoPayload {
  categoria_id: number;
  nombre: string;
  descripcion?: string | null;
  ubicacion?: string | null;
  precio_desde?: number | null;
  moneda?: MonedaCodigo;
  prefijo_precio?: string | null;
  unidad_precio?: string | null;
  duracion_texto?: string | null;
  duracion_dias?: number | null;
  duracion_noches?: number | null;
  estado?: EstadoDestino;
  requisitos?: string | null;
  incluye?: string | null;
  no_incluye?: string | null;
  info_adicional?: string | null;
  telefono_contacto?: string | null;
  email_contacto?: string | null;
  sitio_web?: string | null;
  whatsapp?: string | null;
  servicios?: string[];
  destacados?: string[];
  imagenes?: Array<{
    url: string;
    descripcion?: string | null;
    es_principal?: boolean;
    posicion?: number;
  }>;
  secciones?: Array<{
    titulo: string;
    contenido: string;
    posicion?: number;
  }>;
}
