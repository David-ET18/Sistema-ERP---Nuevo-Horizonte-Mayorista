import type { DensidadTabla } from '@/hooks/useTableDensity'

interface Props {
  value: DensidadTabla
  onChange: (densidad: DensidadTabla) => void
  className?: string
}

const OPCIONES: { valor: DensidadTabla; etiqueta: string }[] = [
  { valor: 'comoda', etiqueta: 'Cómoda' },
  { valor: 'compacta', etiqueta: 'Compacta' },
]

/** Selector de densidad de tabla: cómoda o compacta. */
export default function DensityToggle({ value, onChange, className = '' }: Props) {
  return (
    <div
      className={`inline-flex rounded-lg border border-gray-200 bg-gray-50/70 p-0.5 ${className}`}
      role="group"
      aria-label="Densidad de la tabla"
    >
      {OPCIONES.map((opcion) => (
        <button
          key={opcion.valor}
          type="button"
          aria-pressed={value === opcion.valor}
          onClick={() => onChange(opcion.valor)}
          className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
            value === opcion.valor
              ? 'bg-white text-gray-800 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          {opcion.etiqueta}
        </button>
      ))}
    </div>
  )
}
