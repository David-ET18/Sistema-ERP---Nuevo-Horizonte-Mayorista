import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

interface Props {
  /** Se activa desde el evento que confirma la venta. */
  show: boolean
  duration?: number
  onDone?: () => void
}

const COLORES = ['#143b72', '#22c55e', '#f59e0b', '#ef4444', '#38bdf8', '#a855f7']

type PiezaConfeti = CSSProperties & { '--drift': string }

interface Pieza {
  left: number
  color: string
  duration: number
  delay: number
  drift: number
  giro: number
}

/**
 * Confeti muy sutil para celebrar únicamente la primera venta confirmada.
 * Se controla desde la página con un flag persistido en localStorage.
 */
export default function Confetti({ show, duration = 2600, onDone }: Props) {
  const [activo, setActivo] = useState(show)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (!show) return
    setActivo(true)
    const temporizador = window.setTimeout(() => {
      setActivo(false)
      onDoneRef.current?.()
    }, duration)
    return () => window.clearTimeout(temporizador)
  }, [show, duration])

  const piezas = useMemo<Pieza[]>(
    () =>
      Array.from({ length: 40 }).map((_, i) => ({
        left: Math.random() * 100,
        color: COLORES[i % COLORES.length],
        duration: 1900 + Math.random() * 1400,
        delay: Math.random() * 450,
        drift: Math.round((Math.random() - 0.5) * 260),
        giro: Math.round(Math.random() * 360),
      })),
    [],
  )

  if (!activo) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[150] overflow-hidden">
      {piezas.map((pieza, i) => {
        const estilo: PiezaConfeti = {
          left: `${pieza.left}%`,
          backgroundColor: pieza.color,
          animationDuration: `${pieza.duration}ms`,
          animationDelay: `${pieza.delay}ms`,
          transform: `rotate(${pieza.giro}deg)`,
          '--drift': `${pieza.drift}px`,
        }
        return <span key={i} className="confetti-piece" style={estilo} />
      })}
    </div>
  )
}
