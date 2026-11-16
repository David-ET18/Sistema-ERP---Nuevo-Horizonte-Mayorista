import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import {
  IconAlertTriangle,
  IconCheckCircle,
  IconInfo,
  IconPencil,
  IconTrash,
  IconX,
} from '@/components/icons'
import {
  descripcionAfectada,
  esAccionNegativa,
  etiquetaDeAccion,
  leerContextoCambio,
  limpiarContextoCambio,
  parsearValoresCambio,
} from '@/modules/notificaciones/utils/cambio'
import type {
  AccionCambio,
  ContextoCambio,
  ValoresCambio,
} from '@/modules/notificaciones/utils/cambio'

interface EstiloCambio {
  etiqueta: string
  contenedor: string
  icono: string
  titulo: string
  detalle: string
}

const ESTILOS: Record<AccionCambio, EstiloCambio> = {
  CREADO: {
    etiqueta: 'Elemento creado',
    contenedor: 'border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-white',
    icono: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
    titulo: 'text-emerald-800',
    detalle: 'text-emerald-700/80',
  },
  ACTUALIZADO: {
    etiqueta: 'Elemento actualizado',
    contenedor: 'border-amber-300 bg-gradient-to-r from-amber-50 via-white to-white',
    icono: 'bg-amber-100 text-amber-700 ring-amber-200',
    titulo: 'text-amber-800',
    detalle: 'text-amber-700/80',
  },
  ELIMINADO: {
    etiqueta: 'Elemento eliminado',
    contenedor: 'aviso-cambio-rojo border-red-400 bg-gradient-to-r from-red-50 via-white to-white',
    icono: 'bg-red-100 text-red-700 ring-red-300',
    titulo: 'text-red-800',
    detalle: 'text-red-700/80',
  },
  NEGATIVO: {
    etiqueta: 'Cambio negativo',
    contenedor: 'aviso-cambio-rojo border-red-400 bg-gradient-to-r from-red-50 via-white to-white',
    icono: 'bg-red-100 text-red-700 ring-red-300',
    titulo: 'text-red-800',
    detalle: 'text-red-700/80',
  },
  POSITIVO: {
    etiqueta: 'Elemento reactivado',
    contenedor: 'border-teal-300 bg-gradient-to-r from-teal-50 via-white to-white',
    icono: 'bg-teal-100 text-teal-700 ring-teal-200',
    titulo: 'text-teal-800',
    detalle: 'text-teal-700/80',
  },
  NEUTRO: {
    etiqueta: 'Cambio registrado',
    contenedor: 'border-gray-200 bg-white',
    icono: 'bg-gray-100 text-gray-500 ring-gray-200',
    titulo: 'text-gray-800',
    detalle: 'text-gray-500',
  },
}

const ICONOS: Record<AccionCambio, typeof IconInfo> = {
  CREADO: IconCheckCircle,
  ACTUALIZADO: IconPencil,
  ELIMINADO: IconTrash,
  NEGATIVO: IconAlertTriangle,
  POSITIVO: IconCheckCircle,
  NEUTRO: IconInfo,
}

interface Props {
  contexto: ContextoCambio
  onCerrar?: () => void
  className?: string
}

/** Tarjeta que explica el cambio y pinta el estado con su color. */
export function AvisoCambioCard({ contexto, onCerrar, className = '' }: Props) {
  const estilo = ESTILOS[contexto.accion]
  const Icono = ICONOS[contexto.accion]
  const etiqueta = etiquetaDeAccion(contexto.tipo, contexto.accion)
  const negativo = esAccionNegativa(contexto.accion)
  const valores = parsearValoresCambio(contexto)
  const descripcion = descripcionAfectada(contexto)
  const descripcionVisible = descripcion ?? contexto.mensaje
  const mostrarAlternancia = contexto.accion === 'ACTUALIZADO' && Boolean(valores.antes && valores.despues)

  return (
    <div
      role="status"
      aria-live="polite"
      className={`relative flex items-start gap-3 rounded-xl border px-4 py-3 shadow-sm ${estilo.contenedor} ${className}`}
    >
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${estilo.icono}`}
      >
        <Icono width={17} height={17} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`text-[12.5px] font-semibold ${estilo.titulo}`}>{etiqueta}</p>
          {contexto.tipo && (
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-gray-500 uppercase ring-1 ring-gray-200 ring-inset">
              {contexto.tipo}
            </span>
          )}
          {contexto.id !== null && (
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-gray-500 ring-1 ring-gray-200 ring-inset">
              Registro #{contexto.id}
            </span>
          )}
        </div>

        {negativo && descripcion ? (
          <p className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="aviso-campo-eliminado inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] font-semibold">
              <IconTrash width={13} height={13} />
              {descripcion}
            </span>
            <span className="text-[11.5px] font-medium text-red-600">Ya no está disponible</span>
          </p>
        ) : (
          descripcionVisible && (
            <p className={`mt-1 text-[12.5px] leading-relaxed ${estilo.detalle}`}>
              {descripcionVisible}
            </p>
          )
        )}

        {mostrarAlternancia && <ValorAlternante valores={valores} />}

        {contexto.detalle && contexto.detalle !== descripcion && (
          <p className={`mt-1.5 text-[11.5px] leading-relaxed ${estilo.detalle}`}>{contexto.detalle}</p>
        )}
      </div>

      {onCerrar && (
        <button
          type="button"
          onClick={onCerrar}
          className="shrink-0 cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-white/70 hover:text-gray-600"
          aria-label="Ocultar aviso del cambio"
          title="Ocultar"
        >
          <IconX width={14} height={14} />
        </button>
      )}
    </div>
  )
}

/**
 * Alterna entre el valor anterior y el nuevo para que el cambio amarillo sea
 * evidente sin ocupar dos columnas.
 */
function ValorAlternante({ valores }: { valores: ValoresCambio }) {
  const [verAnterior, setVerAnterior] = useState(false)
  const tieneAmbos = Boolean(valores.antes && valores.despues)

  useEffect(() => {
    if (!tieneAmbos) return
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
    if (reducido) return

    const intervalo = window.setInterval(() => setVerAnterior((valor) => !valor), 1700)
    return () => window.clearInterval(intervalo)
  }, [tieneAmbos])

  if (!tieneAmbos) return null

  const valor = verAnterior ? valores.antes : valores.despues

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex min-w-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold transition-all duration-500 ${
          verAnterior
            ? 'bg-gray-200 text-gray-600 line-through decoration-gray-400'
            : 'bg-amber-100 text-amber-800 ring-1 ring-amber-300 ring-inset'
        }`}
      >
        <span className="text-[10px] font-bold tracking-wide uppercase opacity-70">
          {verAnterior ? 'Antes' : 'Ahora'}
        </span>
        <span className="break-words">{valor}</span>
      </span>
      <span className="text-[11px] text-gray-400">valor anterior → valor nuevo</span>
    </div>
  )
}

/**
 * Aviso global: se monta una sola vez en el Layout y aparece cuando la ruta
 * trae el contexto de una notificación (`destacar`, `accion`, `aviso`...).
 */
export default function AvisoCambioGlobal() {
  const [params, setParams] = useSearchParams()
  const contexto = leerContextoCambio(params)

  if (!contexto.activo) return null

  return (
    <div className="mb-4">
      <AvisoCambioCard
        contexto={contexto}
        onCerrar={() => setParams(limpiarContextoCambio(params), { replace: true })}
      />
    </div>
  )
}
