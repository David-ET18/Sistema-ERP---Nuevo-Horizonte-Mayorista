import { useCallback, useEffect, useState } from 'react'

export type DensidadTabla = 'comoda' | 'compacta'

const CLAVE = 'nh-tabla-densidad'

/**
 * Densidad de tabla persistida en el navegador. Se comparte entre módulos para
 * que la preferencia del usuario se mantenga al cambiar de página.
 */
export function useTableDensity() {
  const [densidad, setDensidad] = useState<DensidadTabla>(() => {
    if (typeof window === 'undefined') return 'comoda'
    return window.localStorage.getItem(CLAVE) === 'compacta' ? 'compacta' : 'comoda'
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(CLAVE, densidad)
    } catch {
      // Almacenamiento no disponible: la preferencia dura solo la sesión.
    }
  }, [densidad])

  const cambiar = useCallback((valor: DensidadTabla) => setDensidad(valor), [])

  return { densidad, setDensidad: cambiar }
}
