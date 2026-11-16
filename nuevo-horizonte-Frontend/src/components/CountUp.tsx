import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

interface Props {
  value: number
  duration?: number
  format?: (valor: number) => string
  className?: string
}

function prefiereMovimientoReducido() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Número que sube desde 0 hasta el valor real al montarse. */
export default function CountUp({ value, duration = 900, format, className }: Props) {
  const [actual, setActual] = useState(() => (prefiereMovimientoReducido() ? value : 0))
  const anterior = useRef(0)

  useEffect(() => {
    if (prefiereMovimientoReducido()) {
      setActual(value)
      anterior.current = value
      return
    }

    const desde = anterior.current
    const delta = value - desde
    let frame = 0
    const inicio = performance.now()

    function animar(ahora: number) {
      const avance = Math.min((ahora - inicio) / duration, 1)
      const suavizado = 1 - Math.pow(1 - avance, 3)
      setActual(Math.round((desde + delta * suavizado) * 100) / 100)
      if (avance < 1) {
        frame = requestAnimationFrame(animar)
      } else {
        anterior.current = value
      }
    }

    frame = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return <span className={className}>{format ? format(actual) : actual.toLocaleString('es-PE')}</span>
}

/** Estilo reutilizable para respetar la preferencia de movimiento. */
export const SIN_MOVIMIENTO: CSSProperties = { animation: 'none' }
