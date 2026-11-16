import { useEffect, useState } from 'react'

import type { Paquete } from '../types'
import { detallePaquete } from '../services/paqueteService'
import { extractErrorMessage } from '@/api/http'
import { formatDate } from '@/utils/format'
import DetalleModal from '@/components/DetalleModal'
import type { FilaDetalle } from '@/components/DetalleModal'
import { AvisoCambioCard } from '@/components/AvisoCambio'
import type { ContextoCambio } from '@/modules/notificaciones/utils/cambio'
import {
  descripcionAfectada,
  esAccionNegativa,
  resaltadoDeCampo,
  valorAnteriorDeCampo,
} from '@/modules/notificaciones/utils/cambio'
import {
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconInfo,
  IconMoney,
  IconStar,
  IconTrendingUp,
} from '@/components/icons'

interface Props {
  id: number
  onClose: () => void
  /** Contexto de la notificación cuando se llega desde un aviso. */
  cambio?: ContextoCambio | null
}

export default function PaqueteDetalleModal({ id, onClose, cambio = null }: Props) {
  const [paquete, setPaquete] = useState<Paquete | null>(null)
  const [error, setError] = useState<string | null>(null)

  const negativo = cambio ? esAccionNegativa(cambio.accion) : false
  const referencia = cambio ? descripcionAfectada(cambio) : null

  useEffect(() => {
    setError(null)
    detallePaquete(id)
      .then(setPaquete)
      .catch((err) => {
        // En una baja el registro puede haber desaparecido: el aviso rojo lo explica.
        if (!negativo) setError(extractErrorMessage(err))
      })
  }, [id, negativo])

  function marca(etiqueta: string): Pick<FilaDetalle, 'resaltado' | 'valorAnterior'> {
    if (!cambio) return {}
    return {
      resaltado: resaltadoDeCampo(cambio, etiqueta) ?? undefined,
      valorAnterior: valorAnteriorDeCampo(cambio, etiqueta),
    }
  }

  const filas: FilaDetalle[] = paquete
    ? [
        { etiqueta: 'Destino', valor: paquete.destino || '-', icono: <IconStar className="h-3.5 w-3.5" />, ...marca('Destino') },
        { etiqueta: 'Categoría', valor: paquete.categoria || '-', icono: <IconInfo className="h-3.5 w-3.5" />, ...marca('Categoría') },
        { etiqueta: 'Duración', valor: paquete.duracionTexto || '-', icono: <IconClock className="h-3.5 w-3.5" />, ...marca('Duración') },
        {
          etiqueta: 'Precio desde',
          valor: paquete.precioDesde != null ? `${paquete.moneda} ${paquete.precioDesde.toFixed(2)}` : '-',
          icono: <IconMoney className="h-3.5 w-3.5" />,
          ...marca('Precio desde'),
        },
        { etiqueta: 'Estado', valor: paquete.estado, icono: <IconCheckCircle className="h-3.5 w-3.5" />, ...marca('Estado') },
        { etiqueta: 'Destacado', valor: paquete.destacado ? 'Sí' : 'No', icono: <IconTrendingUp className="h-3.5 w-3.5" />, ...marca('Destacado') },
        {
          etiqueta: 'Inicio de viaje',
          valor: paquete.fechaInicioViaje ? formatDate(paquete.fechaInicioViaje) : '-',
          icono: <IconCalendar className="h-3.5 w-3.5" />,
          ...marca('Inicio de viaje'),
        },
        {
          etiqueta: 'Fin de viaje',
          valor: paquete.fechaFinViaje ? formatDate(paquete.fechaFinViaje) : '-',
          icono: <IconCalendar className="h-3.5 w-3.5" />,
          ...marca('Fin de viaje'),
        },
        {
          etiqueta: 'Cierre de venta',
          valor: paquete.fechaCierreVenta ? formatDate(paquete.fechaCierreVenta) : '-',
          icono: <IconClock className="h-3.5 w-3.5" />,
          ...marca('Cierre de venta'),
        },
        { etiqueta: 'Creado', valor: formatDate(paquete.fechaCreacion), icono: <IconCalendar className="h-3.5 w-3.5" /> },
        {
          etiqueta: 'Última actualización',
          valor: formatDate(paquete.fechaActualizacion),
          icono: <IconClock className="h-3.5 w-3.5" />,
        },
      ]
    : []

  return (
    <DetalleModal
      titulo={paquete?.nombre ?? (negativo ? 'Paquete eliminado' : 'Paquete')}
      subtitulo={paquete?.destino ?? referencia ?? undefined}
      filas={filas}
      onClose={onClose}
    >
      {cambio && <AvisoCambioCard contexto={cambio} />}

      {negativo && !paquete && (
        <div className="aviso-cambio-rojo flex flex-col gap-1.5 rounded-xl border border-red-300 bg-red-50/80 px-4 py-4">
          <p className="text-[13px] font-semibold text-red-800">Este paquete ya no está disponible</p>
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
      {!paquete && !error && !negativo && <p className="text-sm text-gray-500">Cargando paquete...</p>}

      {paquete?.descripcion && (
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-gray-500">Descripción</p>
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {paquete.descripcion}
          </p>
        </div>
      )}

      {paquete && paquete.aliados.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-medium text-gray-500">Aliados</p>
          <div className="flex flex-wrap gap-1.5">
            {paquete.aliados.map((a) => (
              <span key={a} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                {a}
              </span>
            ))}
          </div>
        </div>
      )}

      {paquete && paquete.vuelos.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-gray-500">Vuelos incluidos</p>
          <table className="w-full overflow-hidden rounded-lg border border-gray-100 text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-2 font-semibold">Aerolínea</th>
                <th className="px-3 py-2 font-semibold">Ruta</th>
                <th className="px-3 py-2 font-semibold">Salida</th>
                <th className="px-3 py-2 font-semibold">Llegada</th>
              </tr>
            </thead>
            <tbody>
              {paquete.vuelos.map((v) => (
                <tr key={v.id ?? `${v.aerolinea}-${v.origen}-${v.destino}`} className="border-t border-gray-100">
                  <td className="px-3 py-2">{v.aerolinea}</td>
                  <td className="px-3 py-2 text-gray-600">
                    {v.origen} → {v.destino}
                  </td>
                  <td className="px-3 py-2 text-gray-600">{formatDate(v.fechaSalida)}</td>
                  <td className="px-3 py-2 text-gray-600">{formatDate(v.fechaLlegada)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paquete && paquete.opciones.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-gray-500">Opciones de alojamiento</p>
          <table className="w-full overflow-hidden rounded-lg border border-gray-100 text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-2 font-semibold">Hotel / Servicio</th>
                <th className="px-3 py-2 font-semibold">Fechas</th>
                <th className="px-3 py-2 text-right font-semibold">P. simple</th>
                <th className="px-3 py-2 text-right font-semibold">P. doble</th>
              </tr>
            </thead>
            <tbody>
              {paquete.opciones.map((o) => (
                <tr key={o.id ?? `${o.hotelServicio}-${o.fechaDesde}`} className="border-t border-gray-100">
                  <td className="px-3 py-2">
                    <span className="font-medium text-gray-800">{o.hotelServicio}</span>
                    <p className="text-xs text-gray-400">{o.incluye}</p>
                  </td>
                  <td className="px-3 py-2 text-gray-600">
                    {formatDate(o.fechaDesde)} - {formatDate(o.fechaHasta)}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-700">{o.precioSimple.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right text-gray-700">{o.precioDoble.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DetalleModal>
  )
}
