import type { ReactNode } from 'react'

interface Props {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
  /** Usa la ilustración de marca con animación flotante. */
  ilustracion?: boolean
  /** Versión reducida para usarse dentro de tablas. */
  compact?: boolean
}

/**
 * Estado vacío consistente: ilustración de marca (o icono), flotación leve y
 * una acción opcional para salir del bloqueo.
 */
export default function EmptyState({
  title,
  description,
  action,
  icon,
  ilustracion = false,
  compact = false,
}: Props) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 text-center ${compact ? 'py-8' : 'px-6 py-14'}`}>
      {ilustracion ? (
        <img
          src="/brand/ilustracion-multitasking.svg"
          alt=""
          aria-hidden="true"
          className={`animate-float w-auto opacity-90 ${compact ? 'h-20' : 'h-32'}`}
        />
      ) : (
        icon && (
          <span
            className={`animate-float flex items-center justify-center rounded-full bg-gray-100 text-gray-400 ${
              compact ? 'h-11 w-11' : 'h-14 w-14'
            }`}
          >
            {icon}
          </span>
        )
      )}

      <p className={`font-semibold text-gray-800 ${compact ? 'text-[13px]' : 'mt-1 text-sm'}`}>{title}</p>
      {description && <p className="max-w-md text-[13px] text-gray-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
