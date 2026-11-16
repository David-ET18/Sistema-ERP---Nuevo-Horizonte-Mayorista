import type { ReactNode } from 'react'

import ModalMarca from '@/components/ModalMarca'
import ValorCambiante from '@/components/ValorCambiante'
import { IconX } from '@/components/icons'

export type ResaltadoFila = 'creado' | 'actualizado' | 'eliminado'

export interface FilaDetalle {
  etiqueta: string
  valor: string
  icono?: ReactNode
  /** Pinta la fila según lo que ocurrió con el registro. */
  resaltado?: ResaltadoFila
  /** Valor previo: si existe, se alterna con el actual. */
  valorAnterior?: string | null
}

interface Props {
  titulo: string
  subtitulo?: string
  filas: FilaDetalle[]
  onClose: () => void
  children?: ReactNode
}

const ESTILOS_RESALTADO: Record<ResaltadoFila, { fila: string; etiqueta: string; badge: string; texto: string }> = {
  creado: {
    fila: 'detalle-fila-creado',
    etiqueta: 'text-emerald-600',
    badge: 'bg-emerald-100 text-emerald-700',
    texto: 'Creado',
  },
  actualizado: {
    fila: 'detalle-fila-actualizado',
    etiqueta: 'text-amber-600',
    badge: 'bg-amber-100 text-amber-700',
    texto: 'Cambió',
  },
  eliminado: {
    fila: 'detalle-fila-eliminado',
    etiqueta: 'text-red-600',
    badge: 'bg-red-100 text-red-700',
    texto: 'Eliminado',
  },
}

export default function DetalleModal({ titulo, subtitulo, filas, onClose, children }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45" onClick={onClose}>
      <div
        className="animate-modal-pop flex max-h-[90vh] w-[560px] max-w-[95vw] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        <ModalMarca />
        <div className="flex flex-col gap-4 overflow-y-auto p-6">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{titulo}</h3>
              {subtitulo && <p className="text-xs text-gray-400">{subtitulo}</p>}
            </div>
            <button
              type="button"
              className="cursor-pointer rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              onClick={onClose}
              aria-label="Cerrar"
            >
              <IconX width={16} height={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm sm:grid-cols-2">
            {filas.map((f) => (
              <FilaDetalleItem key={f.etiqueta} fila={f} />
            ))}
          </div>

          {children}
        </div>
      </div>
    </div>
  )
}

function FilaDetalleItem({ fila }: { fila: FilaDetalle }) {
  const estilo = fila.resaltado ? ESTILOS_RESALTADO[fila.resaltado] : null
  const alternar = Boolean(estilo && fila.valorAnterior && fila.valorAnterior !== fila.valor)

  return (
    <div
      className={`flex min-w-0 items-start gap-2.5 rounded-lg px-1.5 py-1 transition-all duration-500 ${
        estilo?.fila ?? ''
      }`}
      title={alternar ? `Antes: ${fila.valorAnterior}` : undefined}
    >
      {fila.icono && (
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-black/5 ${
            estilo ? 'text-gray-700' : 'text-brand'
          }`}
        >
          {fila.icono}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span
          className={`flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-wide ${
            estilo?.etiqueta ?? 'text-gray-400'
          }`}
        >
          {fila.etiqueta}
          {estilo && (
            <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold normal-case ${estilo.badge}`}>
              {estilo.texto}
            </span>
          )}
        </span>
        <span className="break-words font-medium text-gray-800">
          {alternar ? (
            <ValorCambiante valor={fila.valor} anterior={fila.valorAnterior ?? ''} />
          ) : fila.resaltado === 'eliminado' ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-red-50 px-1.5 py-0.5 font-semibold text-red-700 ring-1 ring-red-200 ring-inset">
                {fila.valor}
              </span>
              <span className="text-[10px] font-semibold text-red-500">ya no disponible</span>
            </span>
          ) : (
            fila.valor
          )}
        </span>
      </div>
    </div>
  )
}
