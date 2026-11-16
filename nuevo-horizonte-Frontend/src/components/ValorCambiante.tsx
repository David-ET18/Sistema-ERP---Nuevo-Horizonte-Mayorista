import { useEffect, useState } from 'react'

interface Props {
  /** Valor que tiene el registro ahora. */
  valor: string
  /** Valor que tenía antes del cambio. */
  anterior: string
}

/**
 * Muestra el valor anterior y el nuevo alternándolos con una animación suave.
 * Se usa en las vistas previas para que el cambio amarillo sea evidente sin
 * ocupar dos columnas.
 */
export default function ValorCambiante({ valor, anterior }: Props) {
  const [verAnterior, setVerAnterior] = useState(false)

  useEffect(() => {
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
    if (reducido) return

    const intervalo = window.setInterval(() => setVerAnterior((previo) => !previo), 1700)
    return () => window.clearInterval(intervalo)
  }, [])

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-[13px] font-semibold transition-all duration-500 ${
          verAnterior
            ? 'bg-gray-200 text-gray-500'
            : 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 ring-inset'
        }`}
      >
        <span className="text-[9px] font-bold uppercase tracking-wide opacity-70">
          {verAnterior ? 'Antes' : 'Ahora'}
        </span>
        <span className="break-words">{verAnterior ? anterior : valor}</span>
      </span>
      <span className="text-[10px] font-medium text-amber-600/80">anterior → nuevo</span>
    </span>
  )
}
