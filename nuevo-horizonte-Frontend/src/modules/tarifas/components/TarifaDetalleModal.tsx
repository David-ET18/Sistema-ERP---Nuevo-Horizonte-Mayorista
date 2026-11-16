import { useEffect, useState } from 'react'

import type { Tarifa } from '../types'
import type { ContextoCambio } from '@/modules/notificaciones/utils/cambio'
import { archivoRespaldoUrl, detalleTarifa } from '../services/tarifaService'
import { extractErrorMessage } from '@/api/http'
import { AvisoCambioCard } from '@/components/AvisoCambio'
import {
  esAccionNegativa,
  descripcionAfectada,
  resaltadoDeCampo,
  valorAnteriorDeCampo,
} from '@/modules/notificaciones/utils/cambio'
import { formatDate } from '@/utils/format'
import DetalleModal from '@/components/DetalleModal'
import type { FilaDetalle } from '@/components/DetalleModal'
import {
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconInfo,
  IconMoney,
  IconStar,
} from '@/components/icons'

interface Props {
  id: number
  onClose: () => void
  /** Contexto de la notificación cuando se llega desde un aviso. */
  cambio?: ContextoCambio | null
}

export default function TarifaDetalleModal({ id, onClose, cambio = null }: Props) {
  const [tarifa, setTarifa] = useState<Tarifa | null>(null)
  const [error, setError] = useState<string | null>(null)
  const negativo = cambio ? esAccionNegativa(cambio.accion) : false

  useEffect(() => {
    setError(null)
    detalleTarifa(id)
      .then(setTarifa)
      .catch((err) => {
        // En una baja la ficha ya no existe: el aviso rojo explica qué pasó.
        if (!negativo) setError(extractErrorMessage(err))
      })
  }, [id, negativo])

  const referencia = cambio ? descripcionAfectada(cambio) : null

  function marca(etiqueta: string): Pick<FilaDetalle, 'resaltado' | 'valorAnterior'> {
    if (!cambio) return {}
    return {
      resaltado: resaltadoDeCampo(cambio, etiqueta) ?? undefined,
      valorAnterior: valorAnteriorDeCampo(cambio, etiqueta),
    }
  }

  const filas: FilaDetalle[] = tarifa
    ? [
        { etiqueta: 'Proveedor', valor: tarifa.proveedor, icono: <IconBuilding className="h-3.5 w-3.5" />, ...marca('Proveedor') },
        { etiqueta: 'Servicio', valor: tarifa.servicio, icono: <IconBriefcase className="h-3.5 w-3.5" />, ...marca('Servicio') },
        { etiqueta: 'Destino', valor: tarifa.destino, icono: <IconStar className="h-3.5 w-3.5" />, ...marca('Destino') },
        {
          etiqueta: 'Tipo de tarifa',
          valor: tarifa.tipoTarifa || '-',
          icono: <IconInfo className="h-3.5 w-3.5" />,
          ...marca('Tipo de tarifa'),
        },
        {
          etiqueta: 'Precio',
          valor: `${tarifa.moneda} ${tarifa.precio.toFixed(2)}`,
          icono: <IconMoney className="h-3.5 w-3.5" />,
          ...marca('Precio'),
        },
        { etiqueta: 'Estado', valor: tarifa.estado, icono: <IconCheckCircle className="h-3.5 w-3.5" />, ...marca('Estado') },
        { etiqueta: 'Desde', valor: formatDate(tarifa.fechaDesde), icono: <IconCalendar className="h-3.5 w-3.5" />, ...marca('Desde') },
        { etiqueta: 'Hasta', valor: formatDate(tarifa.fechaHasta), icono: <IconCalendar className="h-3.5 w-3.5" />, ...marca('Hasta') },
        { etiqueta: 'Creado', valor: formatDate(tarifa.fechaCreacion), icono: <IconCalendar className="h-3.5 w-3.5" /> },
        {
          etiqueta: 'Última actualización',
          valor: formatDate(tarifa.fechaActualizacion),
          icono: <IconClock className="h-3.5 w-3.5" />,
        },
      ]
    : []

  return (
    <DetalleModal
      titulo={tarifa ? `Tarifa #${tarifa.id}` : negativo ? 'Tarifa eliminada' : 'Tarifa'}
      subtitulo={tarifa ? `${tarifa.proveedor} · ${tarifa.servicio}` : referencia ?? undefined}
      filas={filas}
      onClose={onClose}
    >
      {cambio && <AvisoCambioCard contexto={cambio} />}

      {negativo && !tarifa && (
        <div className="aviso-cambio-rojo flex flex-col gap-1.5 rounded-xl border border-red-300 bg-red-50/80 px-4 py-4">
          <p className="text-[13px] font-semibold text-red-800">Esta tarifa ya no está disponible</p>
          <p className="text-[12px] leading-relaxed text-red-700/85">
            El aviso corresponde a una eliminación o a un vencimiento. El registro se conserva en el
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
      {!tarifa && !error && !negativo && <p className="text-sm text-gray-500">Cargando tarifa...</p>}

      {tarifa?.condiciones && (
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-gray-500">Condiciones</p>
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {tarifa.condiciones}
          </p>
        </div>
      )}

      {tarifa?.observaciones && (
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-gray-500">Observaciones</p>
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {tarifa.observaciones}
          </p>
        </div>
      )}

      {tarifa && (
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-gray-500">Archivo de respaldo</p>
          {tarifa.archivoRespaldoUrl ? (
          <a
            href={archivoRespaldoUrl(tarifa.archivoRespaldoUrl) ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
          >
            Ver archivo de respaldo
          </a>
        ) : (
          <p className="text-sm text-gray-400">Esta tarifa no tiene un archivo de respaldo cargado.</p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-medium text-gray-500">Historial de precios</p>
        {tarifa && tarifa.historial.length === 0 ? (
          <p className="text-sm text-gray-400">Sin cambios de precio registrados</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {tarifa?.historial.map((h, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm"
              >
                <span className="text-gray-600">
                  {h.precioAnterior != null ? `${tarifa.moneda} ${h.precioAnterior.toFixed(2)}` : 'Primera versión'}
                  <span className="text-gray-400"> → </span>
                  <span className="font-medium text-gray-900">
                    {tarifa.moneda} {h.precioNuevo.toFixed(2)}
                  </span>
                </span>
                <span className="text-xs text-gray-400">
                  {formatDate(h.fechaCambio)}
                  {h.usuarioCambio ? ` · ${h.usuarioCambio}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DetalleModal>
  )
}