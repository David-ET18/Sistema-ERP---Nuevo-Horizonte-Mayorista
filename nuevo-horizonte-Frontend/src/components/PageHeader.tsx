import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export interface Migaja {
  label: string
  to?: string
}

interface Props {
  title: ReactNode
  description?: string
  /** Ruta de navegación: Inicio / Módulo / Sección */
  breadcrumb?: Migaja[]
  /** Botones u acciones alineadas a la derecha. */
  actions?: ReactNode
  /** Icono opcional que acompaña al título. */
  icon?: ReactNode
}

/**
 * Encabezado unificado de página: breadcrumb, título, descripción y acciones.
 * Se mantiene fijo (sticky) al hacer scroll para no perder el contexto.
 */
export default function PageHeader({ title, description, breadcrumb = [], actions, icon }: Props) {
  return (
    <header className="sticky top-16 z-[15] -mx-1 flex flex-wrap items-start justify-between gap-3 rounded-b-xl border-b border-gray-200/60 bg-gray-50/90 px-1 pt-2 pb-3 backdrop-blur-md">
      <div className="min-w-0">
        {breadcrumb.length > 0 && (
          <nav aria-label="Ruta de navegación" className="mb-1 flex flex-wrap items-center gap-1.5 text-[11.5px] text-gray-400">
            {breadcrumb.map((migaja, i) => (
              <Fragment key={`${migaja.label}-${i}`}>
                {i > 0 && <span className="text-gray-300">/</span>}
                {migaja.to ? (
                  <Link to={migaja.to} className="transition-colors hover:text-brand">
                    {migaja.label}
                  </Link>
                ) : (
                  <span className={i === breadcrumb.length - 1 ? 'font-medium text-gray-500' : undefined}>
                    {migaja.label}
                  </span>
                )}
              </Fragment>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          {icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              {icon}
            </span>
          )}
          <h2 className="truncate text-xl font-semibold text-gray-900">{title}</h2>
        </div>

        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
