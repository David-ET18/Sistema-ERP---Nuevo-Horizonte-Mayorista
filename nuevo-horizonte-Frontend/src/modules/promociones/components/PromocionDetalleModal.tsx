import { useEffect, useState } from 'react'

import DetalleModal from '@/components/DetalleModal'
import type { FilaDetalle } from '@/components/DetalleModal'
import { AvisoCambioCard } from '@/components/AvisoCambio'
import {
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconInfo,
  IconMoney,
  IconStar,
} from '@/components/icons'
import { extractErrorMessage } from '@/api/http'
import { formatDate } from '@/utils/format'
import {
  descripcionAfectada,
  esAccionNegativa,
  resaltadoDeCampo,
  valorAnteriorDeCampo,
} from '@/modules/notificaciones/utils/cambio'
import type { ContextoCambio } from '@/modules/notificaciones/utils/cambio'
import type { Promocion } from '../types'
import { detallePromocion, urlImagenPromocion } from '../services/promocionesService'

interface Props {
  id: number
  onClose: () => void
  /** Contexto de la notificación cuando se llega desde un aviso. */
  cambio?: ContextoCambio | null
}

const ESTADO_LABEL: Record<string, string> = {
  VIGENTE: 'Vigente',
  PROGRAMADA: 'Programada',
  VENCIDA: 'Vencida',
  INACTIVA: 'Inactiva',
}

function fechaCorta(valor: string | null): string {
  if (!valor) return 'Sin límite'
  const [anio, mes, dia] = valor.split('-')
  return `${dia}/${mes}/${anio}`
}

function precio(valor: number | null): string {
  return valor != null ? valor.toFixed(2) : '-'
}

export default function PromocionDetalleModal({ id, onClose, cambio = null }: Props) {
  const [promocion, setPromocion] = useState<Promocion | null>(null)
  const [error, setError] = useState<string | null>(null)

  const negativo = cambio ? esAccionNegativa(cambio.accion) : false
  const referencia = cambio ? descripcionAfectada(cambio) : null

  useEffect(() => {
    setError(null)
    detallePromocion(id)
      .then(setPromocion)
      .catch((err) => {
        if (!negativo) setError(extractErrorMessage(err))
      })
  }, [id, negativo])

  function marca(etiqueta: string, conAnterior = true): Pick<FilaDetalle, 'resaltado' | 'valorAnterior'> {
    if (!cambio) return {}
    return {
      resaltado: resaltadoDeCampo(cambio, etiqueta) ?? undefined,
      valorAnterior: conAnterior ? valorAnteriorDeCampo(cambio, etiqueta) : null,
    }
  }

  const filas: FilaDetalle[] = promocion
    ? [
        {
          etiqueta: 'Servicio',
          valor: promocion.servicioNombre ?? 'Promoción general',
          icono: <IconInfo className="h-3.5 w-3.5" />,
          ...marca('Servicio'),
        },
        {
          etiqueta: 'Descuento',
          valor: `-${promocion.descuentoPorcentaje}%`,
          icono: <IconStar className="h-3.5 w-3.5" />,
          ...marca('Descuento'),
        },
        {
          etiqueta: 'Precio original',
          valor: precio(promocion.precioOriginal),
          icono: <IconMoney className="h-3.5 w-3.5" />,
          ...marca('Precio original'),
        },
        {
          etiqueta: 'Precio promocional',
          valor: precio(promocion.precioPromocional),
          icono: <IconMoney className="h-3.5 w-3.5" />,
          ...marca('Precio promocional'),
        },
        {
          etiqueta: 'Vigencia',
          valor: `${fechaCorta(promocion.fechaInicio)} → ${fechaCorta(promocion.fechaFin)}`,
          icono: <IconCalendar className="h-3.5 w-3.5" />,
          ...marca('Vigencia'),
        },
        {
          etiqueta: 'Estado',
          valor: ESTADO_LABEL[promocion.estadoVigencia] ?? promocion.estadoVigencia,
          icono: <IconCheckCircle className="h-3.5 w-3.5" />,
          ...marca('Estado', false),
        },
        {
          etiqueta: 'Destacada',
          valor: promocion.destacada ? 'Sí' : 'No',
          icono: <IconStar className="h-3.5 w-3.5" />,
          ...marca('Destacada'),
        },
        {
          etiqueta: 'Creada',
          valor: formatDate(promocion.fechaCreacion),
          icono: <IconClock className="h-3.5 w-3.5" />,
        },
        {
          etiqueta: 'Última actualización',
          valor: formatDate(promocion.fechaActualizacion),
          icono: <IconClock className="h-3.5 w-3.5" />,
        },
      ]
    : []

  return (
    <DetalleModal
      titulo={promocion?.nombre ?? (negativo ? 'Promoción eliminada' : 'Promoción')}
      subtitulo={promocion?.servicioNombre ?? referencia ?? 'Promoción general'}
      filas={filas}
      onClose={onClose}
    >
      {cambio && <AvisoCambioCard contexto={cambio} />}

      {negativo && !promocion && (
        <div className="aviso-cambio-rojo flex flex-col gap-1.5 rounded-xl border border-red-300 bg-red-50/80 px-4 py-4">
          <p className="text-[13px] font-semibold text-red-800">Esta promoción ya no está disponible</p>
          <p className="text-[12px] leading-relaxed text-red-700/85">
            El aviso corresponde a una eliminación o desactivación. El registro se conserva en el
            historial del módulo para no perder trazabilidad.
          </p>
          {referencia && (
            <p className="aviso-campo-eliminado mt-1 inline-flex w-fit items-center rounded-md px-2 py-1 text-[12.5px] font-semibold">
              {referencia}
            </p>
          )}
        </div>
      )}

      {error && <p className="text-[13px] text-red-700">{error}</p>}
      {!promocion && !error && !negativo && <p className="text-sm text-gray-500">Cargando promoción...</p>}

      {promocion?.tieneImagen && (
        <img
          src={urlImagenPromocion(promocion.id, promocion.fechaActualizacion)}
          alt={promocion.nombre}
          className="max-h-72 w-full rounded-xl border border-gray-100 object-cover"
        />
      )}

      {promocion?.descripcion && (
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-gray-500">Descripción</p>
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {promocion.descripcion}
          </p>
        </div>
      )}
    </DetalleModal>
  )
}
