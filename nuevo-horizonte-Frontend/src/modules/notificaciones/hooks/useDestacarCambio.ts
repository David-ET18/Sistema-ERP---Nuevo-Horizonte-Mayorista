import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

import { esAccionNegativa, leerContextoCambio } from '../utils/cambio'
import type { ContextoCambio } from '../utils/cambio'

export interface DestacarCambio {
  contexto: ContextoCambio
  /** Clase de fila (verde, ámbar o rojo) para el registro afectado. */
  claseFila: (id: number | null | undefined) => string
}

/**
 * Lee el contexto que viaja en la URL cuando se llega desde una notificación.
 * Las páginas lo usan para resaltar la fila y abrir su vista previa.
 */
export function useDestacarCambio(): DestacarCambio {
  const [params] = useSearchParams()
  const contexto = leerContextoCambio(params)

  function claseFila(id: number | null | undefined) {
    if (!id || contexto.id !== id) return ''
    if (esAccionNegativa(contexto.accion)) return 'fila-foco-rojo'
    if (contexto.accion === 'ACTUALIZADO') return 'fila-foco-amarillo'
    return 'fila-foco-verde'
  }

  return { contexto, claseFila }
}

/** Abre una sola vez la vista previa del registro destacado. */
export function useAbrirDestacado(id: number | null, abrir: (id: number) => void) {
  const yaAbierto = useRef(false)

  useEffect(() => {
    if (yaAbierto.current || !id) return
    yaAbierto.current = true
    abrir(id)
  }, [id, abrir])
}

/** Lleva la fila resaltada al centro de la pantalla cuando la tabla ya cargó. */
export function useDesplazarAFila(id: number | null, listo: boolean) {
  useEffect(() => {
    if (!id || !listo) return

    const temporizador = window.setTimeout(() => {
      const fila = document.querySelector<HTMLElement>(`[data-notif-id="${id}"]`)
      fila?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 260)

    return () => window.clearTimeout(temporizador)
  }, [id, listo])
}

/** Devuelve el contexto solo si el detalle abierto es el registro destacado. */
export function cambioDelDetalle(contexto: ContextoCambio, detalleId: number | null): ContextoCambio | null {
  return contexto.activo && contexto.id !== null && contexto.id === detalleId ? contexto : null
}
