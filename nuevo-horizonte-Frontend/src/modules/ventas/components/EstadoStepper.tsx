import { Fragment } from 'react'

import type { EstadoVenta } from '../types'
import { estadoInfo } from '../utils'

interface Props {
  estado: EstadoVenta
  /** Versión compacta para tablas: puntos y estado actual. */
  compact?: boolean
}

const PASOS: { valor: EstadoVenta; etiqueta: string }[] = [
  { valor: 'PENDIENTE_PAGO', etiqueta: 'Pendiente' },
  { valor: 'CONFIRMADA', etiqueta: 'Confirmada' },
  { valor: 'PAGADA', etiqueta: 'Pagada' },
]

const INDICE: Record<EstadoVenta, number> = {
  PENDIENTE_PAGO: 0,
  CONFIRMADA: 1,
  PAGADA: 2,
  CULMINADA: 3,
  ANULADA: -1,
}

/**
 * Stepper animado del ciclo Pendiente → Confirmada → Pagada.
 * Los estados fuera del ciclo (Culminada / Anulada) se muestran completos o vacíos.
 */
export default function EstadoStepper({ estado, compact = false }: Props) {
  const actual = INDICE[estado] ?? -1
  const info = estadoInfo(estado)
  const anulada = estado === 'ANULADA'
  // Cada estado tiene su propio color: ámbar, azul, verde, teal o rojo.
  const punto = anulada ? 'bg-red-400' : info.dot

  if (compact) {
    return (
      <div className="flex items-center gap-2" title={`${info.etiqueta}: Pendiente → Confirmada → Pagada`}>
        <div className="flex items-center">
          {PASOS.map((paso, i) => {
            const alcanzado = actual >= i && !anulada
            const esActual = actual === i && !anulada
            return (
              <Fragment key={paso.valor}>
                {i > 0 && (
                  <span
                    className={`h-0.5 w-3 rounded-full transition-colors duration-500 ${
                      alcanzado ? punto : 'bg-gray-200'
                    }`}
                  />
                )}
                <span
                  aria-label={paso.etiqueta}
                  className={`h-2.5 w-2.5 rounded-full transition-all duration-500 ${
                    esActual
                      ? `scale-125 ${punto} ring-2 ${info.anillo}`
                      : alcanzado
                        ? punto
                        : anulada
                          ? 'bg-red-300'
                          : 'bg-gray-300'
                  }`}
                />
              </Fragment>
            )
          })}
        </div>
        <span className={`text-[11px] font-semibold ${info.texto}`}>{info.etiqueta}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-gray-100 bg-gray-50/60 p-3">
      <div className="flex items-start">
        {PASOS.map((paso, i) => {
          const alcanzado = actual >= i && !anulada
          const esActual = actual === i && !anulada
          return (
            <Fragment key={paso.valor}>
              {i > 0 && (
                <span className="mt-[9px] h-0.5 flex-1 rounded-full bg-gray-200">
                  <span
                    className={`block h-full rounded-full transition-all duration-700 ${
                      alcanzado ? `w-full ${punto}` : 'w-0'
                    }`}
                  />
                </span>
              )}
              <div className="flex w-20 flex-col items-center gap-1.5">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-all duration-500 ${
                    esActual
                      ? `scale-110 text-white ring-4 ${punto} ${info.anillo}`
                      : alcanzado
                        ? `text-white ${punto}`
                        : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {alcanzado ? '✓' : i + 1}
                </span>
                <span
                  className={`text-[11px] font-medium transition-colors duration-500 ${
                    esActual ? info.texto : 'text-gray-400'
                  }`}
                >
                  {paso.etiqueta}
                </span>
              </div>
            </Fragment>
          )
        })}
      </div>
      {anulada && <p className="text-center text-[11px] font-medium text-red-500">Venta anulada</p>}
    </div>
  )
}
