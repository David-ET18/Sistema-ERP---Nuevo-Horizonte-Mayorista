import type { EstadoVenta } from './types'

export interface EstadoInfo {
  valor: EstadoVenta
  etiqueta: string
  badge: string
  dot: string
  /** Color del texto para la versión compacta de la tabla. */
  texto: string
  /** Anillo suave alrededor del punto del estado actual. */
  anillo: string
}

export const ESTADOS_VENTA: EstadoInfo[] = [
  {
    valor: 'PAGADA',
    etiqueta: 'Pagada',
    badge: 'bg-emerald-100 text-emerald-700',
    dot: 'bg-emerald-500',
    texto: 'text-emerald-700',
    anillo: 'ring-emerald-200',
  },
  {
    valor: 'CONFIRMADA',
    etiqueta: 'Confirmada',
    badge: 'bg-blue-100 text-blue-700',
    dot: 'bg-blue-500',
    texto: 'text-blue-700',
    anillo: 'ring-blue-200',
  },
  {
    valor: 'PENDIENTE_PAGO',
    etiqueta: 'Pendiente de pago',
    badge: 'bg-amber-100 text-amber-700',
    dot: 'bg-amber-500',
    texto: 'text-amber-700',
    anillo: 'ring-amber-200',
  },
  {
    valor: 'CULMINADA',
    etiqueta: 'Culminada',
    badge: 'bg-teal-100 text-teal-700',
    dot: 'bg-teal-500',
    texto: 'text-teal-700',
    anillo: 'ring-teal-200',
  },
  {
    valor: 'ANULADA',
    etiqueta: 'Anulada',
    badge: 'bg-red-100 text-red-700',
    dot: 'bg-red-500',
    texto: 'text-red-700',
    anillo: 'ring-red-200',
  },
]

export function estadoInfo(estado: EstadoVenta): EstadoInfo {
  return (
    ESTADOS_VENTA.find((e) => e.valor === estado) ?? {
      valor: estado,
      etiqueta: estado,
      badge: 'bg-gray-100 text-gray-700',
      dot: 'bg-gray-400',
      texto: 'text-gray-600',
      anillo: 'ring-gray-200',
    }
  )
}

export function formatDateDDMMYYYY(iso: string | null | undefined): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${date.getFullYear()}`
}

export function formatFechaHora(iso: string | null | undefined): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${date.getFullYear()} ${hour}:${minutes}`
}

export function formatMonto(cantidad: number): string {
  return `S/ ${(Number(cantidad) || 0).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
