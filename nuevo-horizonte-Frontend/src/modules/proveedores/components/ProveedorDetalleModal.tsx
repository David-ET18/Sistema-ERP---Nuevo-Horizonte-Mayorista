import { useEffect, useState } from 'react'

import type { Proveedor } from '../types'
import { detalleProveedor } from '../services/proveedorService'
import { extractErrorMessage } from '@/api/http'
import { formatDate } from '@/utils/format'
import DetalleModal from '@/components/DetalleModal'
import type { FilaDetalle } from '@/components/DetalleModal'
import { AvisoCambioCard } from '@/components/AvisoCambio'
import {
  descripcionAfectada,
  esAccionNegativa,
  resaltadoDeCampo,
  valorAnteriorDeCampo,
} from '@/modules/notificaciones/utils/cambio'
import type { ContextoCambio } from '@/modules/notificaciones/utils/cambio'
import {
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconHandshake,
  IconInfo,
  IconMail,
  IconPhone,
  IconStar,
  IconTrendingUp,
  IconUsers,
} from '@/components/icons'

interface Props {
  id: number
  onClose: () => void
  /** Contexto de la notificación cuando se llega desde un aviso. */
  cambio?: ContextoCambio | null
}

export default function ProveedorDetalleModal({ id, onClose, cambio = null }: Props) {
  const [proveedor, setProveedor] = useState<Proveedor | null>(null)
  const [error, setError] = useState<string | null>(null)

  const negativo = cambio ? esAccionNegativa(cambio.accion) : false
  const referencia = cambio ? descripcionAfectada(cambio) : null

  useEffect(() => {
    setError(null)
    detalleProveedor(id)
      .then(setProveedor)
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

  const filas: FilaDetalle[] = proveedor
    ? [
        {
          etiqueta: 'Razón social',
          valor: proveedor.razonSocial,
          icono: <IconBuilding className="h-3.5 w-3.5" />,
          ...marca('Razón social'),
        },
        {
          etiqueta: 'Nombre comercial',
          valor: proveedor.nombreComercial || '-',
          icono: <IconStar className="h-3.5 w-3.5" />,
          ...marca('Nombre comercial'),
        },
        { etiqueta: 'RUC', valor: proveedor.ruc, icono: <IconBriefcase className="h-3.5 w-3.5" />, ...marca('RUC') },
        {
          etiqueta: 'Tipo de servicio',
          valor: proveedor.tipoProveedor || '-',
          icono: <IconInfo className="h-3.5 w-3.5" />,
          ...marca('Tipo'),
        },
        {
          etiqueta: 'Persona de contacto',
          valor: proveedor.contactoNombre || '-',
          icono: <IconUsers className="h-3.5 w-3.5" />,
          ...marca('Persona de contacto'),
        },
        {
          etiqueta: 'Teléfono',
          valor: proveedor.contactoTelefono || '-',
          icono: <IconPhone className="h-3.5 w-3.5" />,
          ...marca('Teléfono'),
        },
        {
          etiqueta: 'Correo',
          valor: proveedor.contactoEmail || '-',
          icono: <IconMail className="h-3.5 w-3.5" />,
          ...marca('Correo'),
        },
        {
          etiqueta: 'Destino',
          valor: proveedor.destino || '-',
          icono: <IconTrendingUp className="h-3.5 w-3.5" />,
          ...marca('Destino'),
        },
        {
          etiqueta: 'Condiciones comerciales',
          valor: proveedor.condicionesComerciales || '-',
          icono: <IconHandshake className="h-3.5 w-3.5" />,
          ...marca('Condiciones comerciales'),
        },
        {
          etiqueta: 'Estado',
          valor: proveedor.activo ? 'Activo' : 'Inactivo',
          icono: <IconCheckCircle className="h-3.5 w-3.5" />,
          ...marca('Estado'),
        },
        { etiqueta: 'Creado', valor: formatDate(proveedor.fechaCreacion), icono: <IconCalendar className="h-3.5 w-3.5" /> },
        {
          etiqueta: 'Última actualización',
          valor: formatDate(proveedor.fechaActualizacion),
          icono: <IconClock className="h-3.5 w-3.5" />,
        },
      ]
    : []

  return (
    <DetalleModal
      titulo={proveedor?.nombreComercial || proveedor?.razonSocial || (negativo ? 'Proveedor eliminado' : 'Proveedor')}
      subtitulo={proveedor ? `RUC ${proveedor.ruc}` : referencia ?? undefined}
      filas={filas}
      onClose={onClose}
    >
      {cambio && <AvisoCambioCard contexto={cambio} />}

      {negativo && !proveedor && (
        <div className="aviso-cambio-rojo flex flex-col gap-1.5 rounded-xl border border-red-300 bg-red-50/80 px-4 py-4">
          <p className="text-[13px] font-semibold text-red-800">Este proveedor ya no está disponible</p>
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
      {!proveedor && !error && !negativo && <p className="text-sm text-gray-500">Cargando proveedor...</p>}
      {proveedor?.observaciones && (
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-medium text-gray-500">Observaciones</p>
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {proveedor.observaciones}
          </p>
        </div>
      )}
    </DetalleModal>
  )
}
