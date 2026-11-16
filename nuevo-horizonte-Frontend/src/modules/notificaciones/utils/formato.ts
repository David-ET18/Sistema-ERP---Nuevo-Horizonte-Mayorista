import type { ReactElement, SVGProps } from 'react'

import {
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconHandshake,
  IconInfo,
  IconMail,
  IconMoney,
  IconSend,
  IconStar,
  IconTrash,
  IconTrendingUp,
  IconUsers,
  ShieldIcon,
  UsersIcon,
} from '@/components/icons'
import { formatDate } from '@/utils/format'

export type IconoTipo = (props: SVGProps<SVGSVGElement>) => ReactElement

export interface EstiloTipo {
  bg: string
  text: string
  ring: string
  /** Degradado del encabezado del panel de detalle. */
  gradiente: string
  Icon: IconoTipo
  etiqueta: string
  descripcion: string
}

/** Color, icono y textos por tipo de notificacion (compartido por lista y modal). */
export function estiloTipo(tipo: string): EstiloTipo {
  switch (tipo) {
    case 'PROMOCION':
      return {
        bg: 'bg-fuchsia-100',
        text: 'text-fuchsia-700',
        ring: 'ring-fuchsia-200',
        gradiente: 'from-fuchsia-600 via-fuchsia-500 to-pink-500',
        Icon: IconStar,
        etiqueta: 'Promoción',
        descripcion: 'Aviso de una promoción publicada o reactivada.',
      }
    case 'ROL_PERMISOS':
      return {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        ring: 'ring-amber-200',
        gradiente: 'from-amber-500 via-orange-500 to-amber-600',
        Icon: ShieldIcon,
        etiqueta: 'Permisos',
        descripcion: 'Se modificaron los permisos de uno de tus roles.',
      }
    case 'ROL':
      return {
        bg: 'bg-yellow-100',
        text: 'text-yellow-700',
        ring: 'ring-yellow-200',
        gradiente: 'from-yellow-500 via-amber-500 to-orange-600',
        Icon: ShieldIcon,
        etiqueta: 'Rol',
        descripcion: 'Se creó un rol nuevo en el sistema.',
      }
    case 'ROL_ASIGNADO':
      return {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        ring: 'ring-emerald-200',
        gradiente: 'from-emerald-600 to-teal-500',
        Icon: IconUsers,
        etiqueta: 'Rol asignado',
        descripcion: 'Se agregó un rol nuevo a tu cuenta.',
      }
    case 'ROL_QUITADO':
      return {
        bg: 'bg-red-100',
        text: 'text-red-700',
        ring: 'ring-red-200',
        gradiente: 'from-red-600 to-rose-500',
        Icon: IconTrash,
        etiqueta: 'Rol retirado',
        descripcion: 'Se retiró uno de tus roles.',
      }
    case 'COTIZACION':
      return {
        bg: 'bg-sky-100',
        text: 'text-sky-700',
        ring: 'ring-sky-200',
        gradiente: 'from-sky-600 to-blue-500',
        Icon: IconSend,
        etiqueta: 'Cotización',
        descripcion: 'Se creó, actualizó o cambió el estado de una cotización.',
      }
    case 'VENTA':
      return {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        ring: 'ring-emerald-200',
        gradiente: 'from-emerald-600 to-green-500',
        Icon: IconMoney,
        etiqueta: 'Venta',
        descripcion: 'Se registró, actualizó o cambió el estado de una venta.',
      }
    case 'AGENCIA':
      return {
        bg: 'bg-indigo-100',
        text: 'text-indigo-700',
        ring: 'ring-indigo-200',
        gradiente: 'from-indigo-600 to-violet-500',
        Icon: IconBuilding,
        etiqueta: 'Agencia',
        descripcion: 'Se creó, actualizó o cambió el estado de una agencia.',
      }
    case 'TARIFA':
      return {
        bg: 'bg-teal-100',
        text: 'text-teal-700',
        ring: 'ring-teal-200',
        gradiente: 'from-teal-600 to-cyan-500',
        Icon: IconTrendingUp,
        etiqueta: 'Tarifa',
        descripcion: 'Se creó, actualizó o eliminó una tarifa.',
      }
    case 'PROVEEDOR':
      return {
        bg: 'bg-cyan-100',
        text: 'text-cyan-700',
        ring: 'ring-cyan-200',
        gradiente: 'from-cyan-600 to-sky-500',
        Icon: IconHandshake,
        etiqueta: 'Proveedor',
        descripcion: 'Se creó, actualizó o cambió el estado de un proveedor.',
      }
    case 'PAQUETE':
      return {
        bg: 'bg-violet-100',
        text: 'text-violet-700',
        ring: 'ring-violet-200',
        gradiente: 'from-violet-600 to-purple-500',
        Icon: IconBriefcase,
        etiqueta: 'Paquete',
        descripcion: 'Se creó, actualizó, eliminó o desactivó un paquete turístico.',
      }
    case 'CATALOGO':
      return {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        ring: 'ring-slate-200',
        gradiente: 'from-slate-700 to-slate-500',
        Icon: IconCalendar,
        etiqueta: 'Catálogo',
        descripcion: 'Se creó, actualizó o eliminó un destino o servicio del catálogo.',
      }
    case 'MARKETING':
      return {
        bg: 'bg-pink-100',
        text: 'text-pink-700',
        ring: 'ring-pink-200',
        gradiente: 'from-pink-600 to-rose-500',
        Icon: IconMail,
        etiqueta: 'Marketing',
        descripcion: 'Se envió una publicación de difusión a Telegram.',
      }
    case 'USUARIO':
    case 'USUARIOS':
      return {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        ring: 'ring-blue-200',
        gradiente: 'from-blue-600 to-sky-500',
        Icon: UsersIcon,
        etiqueta: 'Usuarios',
        descripcion: 'Se creó, actualizó o desactivó una cuenta de usuario.',
      }
    default:
      return {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        ring: 'ring-blue-200',
        gradiente: 'from-brand to-blue-500',
        Icon: IconInfo,
        etiqueta: 'Sistema',
        descripcion: 'Aviso generado por el sistema.',
      }
  }
}

/** "ahora mismo", "hace 5 min", "hace 3 h", "hace 2 d" o la fecha absoluta. */
export function tiempoRelativo(isoDate: string): string {
  const fecha = new Date(isoDate)
  const diffMs = Date.now() - fecha.getTime()
  const minutos = Math.floor(diffMs / 60000)
  if (minutos < 1) return 'ahora mismo'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias < 7) return `hace ${dias} d`
  return formatDate(isoDate)
}

const NOMBRES_MODULO: Record<string, string> = {
  '/promociones': 'Promociones',
  '/notificaciones': 'Notificaciones',
  '/usuarios': 'Usuarios',
  '/roles': 'Roles y permisos',
  '/cotizaciones': 'Cotizaciones',
  '/ventas': 'Ventas',
  '/compras': 'Compras',
  '/reportes': 'Reportes',
  '/catalogo': 'Catálogo Base',
  '/proveedores': 'Proveedores',
  '/tarifas': 'Tarifas',
  '/paquetes': 'Paquetes Turísticos',
  '/gestion-agencias': 'Gestión de Agencias',
  '/marketing': 'Difusión y Marketing',
  '/gestion-usuarios-roles-permisos/usuarios': 'Usuarios',
  '/gestion-usuarios-roles-permisos/roles': 'Roles y permisos',
}

/** Nombre legible de la ruta interna a la que apunta la notificacion. */
export function nombreModulo(enlace: string | null): string | null {
  if (!enlace) return null
  const ruta = enlace.split('?')[0]
  return NOMBRES_MODULO[ruta] ?? ruta.replace(/^\//, '').replace(/-/g, ' ')
}
