import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement, SVGProps } from 'react'

import type { FiltrosCatalogo, Paginacion } from '../types'
import { colorEtiqueta } from '../utils/tagColor'
import CatalogoFormModal, { type ValoresCatalogo } from './CatalogoFormModal'
import { extractErrorMessage } from '@/api/http'
import ConfirmDialog from '@/components/ConfirmDialog'
import DensityToggle from '@/components/DensityToggle'
import DetalleModal from '@/components/DetalleModal'
import type { FilaDetalle } from '@/components/DetalleModal'
import EmptyState from '@/components/EmptyState'
import { AvisoCambioCard } from '@/components/AvisoCambio'
import { useTableDensity } from '@/hooks/useTableDensity'
import {
  descripcionAfectada,
  esAccionNegativa,
  resaltadoDeCampo,
  valorAnteriorDeCampo,
} from '@/modules/notificaciones/utils/cambio'
import type { ContextoCambio } from '@/modules/notificaciones/utils/cambio'
import { useDestacarCambio } from '@/modules/notificaciones/hooks/useDestacarCambio'
import {
  canCreateModule,
  canDeleteModule,
  canUpdateModule,
} from '@/modules/gestion-usuarios-roles-permisos/utils/permissions'
import { useToastStore } from '@/store/toastStore'
import { formatDate } from '@/utils/format'
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconEdit,
  IconEye,
  IconFilter,
  IconPlus,
  IconSearch,
  IconTrashBin,
  IconX,
} from '@/components/icons'

const MODULO = 'catalogo'
const TAMANOS_PAGINA = [5, 10, 25, 50]
/** Por defecto solo se listan los activos; los desactivados quedan en el segmento "Inactivos". */
const FILTROS_INICIALES: FiltrosCatalogo = { q: '', grupo: '', activo: 'true' }

type IconComponent = (props: SVGProps<SVGSVGElement>) => ReactElement

interface ItemCatalogo {
  id: number
  nombre: string
  descripcion: string | null
  activo: boolean
  fechaCreacion: string
}

interface Props<T extends ItemCatalogo> {
  /** Texto en singular y plural para titulos y mensajes. */
  singular: string
  plural: string
  etiquetaGrupo: string
  grupoObligatorio: boolean
  /** Icono que identifica visualmente cada fila (avatar circular). */
  Icon: IconComponent
  obtenerGrupo: (item: T) => string | null
  listar: (filtros: FiltrosCatalogo, page: number, size: number) => Promise<Paginacion<T>>
  listarGrupos: () => Promise<string[]>
  guardar: (valores: ValoresCatalogo, editando: T | null) => Promise<void>
  eliminar: (id: number) => Promise<void>
  onCambio: () => void
  /** Registro que debe abrirse y resaltarse al llegar desde una notificación. */
  destacarId?: number | null
  /** Contexto del aviso para pintar el antes/después. */
  cambio?: ContextoCambio | null
}

/** Columnas fijas: una descripcion muy larga no debe poder ensanchar la tabla ni la pagina. */
function Colgroup() {
  return (
    <colgroup>
      <col className="w-[28%]" />
      <col className="w-[19%]" />
      <col className="w-[16%]" />
      <col className="w-[19%]" />
      <col className="w-[110px]" />
    </colgroup>
  )
}

function FilaEsqueleto() {
  return (
    <tr className="border-b border-gray-100 last:border-0">
      <td className="px-3 py-3.5">
        <div className="skeleton mx-auto h-3.5 w-28" />
        <div className="skeleton mx-auto mt-1.5 h-2.5 w-20" />
      </td>
      <td className="px-3 py-3.5">
        <div className="skeleton mx-auto h-5 w-20 rounded-full" />
      </td>
      <td className="px-3 py-3.5">
        <div className="skeleton mx-auto h-5 w-16 rounded-full" />
      </td>
      <td className="px-3 py-3.5">
        <div className="skeleton mx-auto h-3 w-24" />
      </td>
      <td className="px-4 py-3.5" />
    </tr>
  )
}

/** Paginas a mostrar en el paginador, con "…" cuando hay huecos (1 2 3 … 25). */
function paginasVisibles(actual: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const paginas = new Set([1, 2, total - 1, total, actual - 1, actual, actual + 1])
  const ordenadas = [...paginas].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const resultado: (number | '…')[] = []
  ordenadas.forEach((p, i) => {
    if (i > 0 && p - (ordenadas[i - 1] as number) > 1) resultado.push('…')
    resultado.push(p)
  })
  return resultado
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export default function CatalogoTabla<T extends ItemCatalogo>({
  singular,
  plural,
  etiquetaGrupo,
  grupoObligatorio,
  Icon,
  obtenerGrupo,
  listar,
  listarGrupos,
  guardar,
  eliminar,
  onCambio,
  destacarId = null,
  cambio = null,
}: Props<T>) {
  const [filtros, setFiltros] = useState<FiltrosCatalogo>(FILTROS_INICIALES)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [irAPagina, setIrAPagina] = useState('')
  const [data, setData] = useState<Paginacion<T> | null>(null)
  const [grupos, setGrupos] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [formAbierto, setFormAbierto] = useState(false)
  const [editando, setEditando] = useState<T | null>(null)
  const [aEliminar, setAEliminar] = useState<T | null>(null)
  const [aVer, setAVer] = useState<T | null>(null)
  const [destacadoCerrado, setDestacadoCerrado] = useState(false)
  const abiertoRef = useRef(false)
  const toast = useToastStore((s) => s.show)
  const { densidad, setDensidad } = useTableDensity()
  const { claseFila } = useDestacarCambio()

  const negativo = cambio ? esAccionNegativa(cambio.accion) : false
  const referencia = cambio ? descripcionAfectada(cambio) : null

  // Abre el detalle (ojo) del registro destacado cuando la página ya cargó.
  useEffect(() => {
    if (abiertoRef.current || !destacarId) return
    const item = data?.content.find((registro) => registro.id === destacarId)
    if (!item) return
    abiertoRef.current = true
    setAVer(item)
  }, [destacarId, data])

  function marca(etiqueta: string): Pick<FilaDetalle, 'resaltado' | 'valorAnterior'> {
    if (!cambio) return {}
    return {
      resaltado: resaltadoDeCampo(cambio, etiqueta) ?? undefined,
      valorAnterior: valorAnteriorDeCampo(cambio, etiqueta),
    }
  }

  const puedeCrear = canCreateModule(MODULO)
  const puedeEditar = canUpdateModule(MODULO)
  const puedeEliminar = canDeleteModule(MODULO)

  useEffect(() => {
    listarGrupos().then(setGrupos).catch(() => undefined)
  }, [refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLoading(true)
    listar(filtros, page, size)
      .then((res) => {
        setData(res)
        setError(null)
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, refreshKey])

  function recargar(resetPagina: boolean) {
    if (resetPagina && page !== 0) setPage(0)
    setRefreshKey((k) => k + 1)
  }

  function setFiltro<K extends keyof FiltrosCatalogo>(campo: K, valor: FiltrosCatalogo[K]) {
    setFiltros((prev) => ({ ...prev, [campo]: valor }))
  }

  async function confirmarEliminar() {
    if (!aEliminar) return
    try {
      await eliminar(aEliminar.id)
      setAEliminar(null)
      recargar(true)
      onCambio()
      toast(`${capitalizar(singular)} "${aEliminar.nombre}" eliminado correctamente`, 'success')
    } catch (err) {
      setAEliminar(null)
      toast(extractErrorMessage(err), 'error')
    }
  }

  async function enviar(valores: ValoresCatalogo) {
    const creando = !editando
    await guardar(valores, editando)
    setFormAbierto(false)
    recargar(true)
    onCambio()
    toast(
      creando ? `${capitalizar(singular)} creado correctamente` : `${capitalizar(singular)} actualizado correctamente`,
      'success',
    )
  }

  const hayFiltros =
    Boolean(filtros.q) || Boolean(filtros.grupo) || filtros.activo !== FILTROS_INICIALES.activo
  const cantidadFiltros = [
    filtros.q,
    filtros.grupo,
    filtros.activo !== FILTROS_INICIALES.activo ? filtros.activo : '',
  ].filter(Boolean).length
  const desde = data ? data.number * data.size + 1 : 0
  const hasta = data ? Math.min((data.number + 1) * data.size, data.totalElements) : 0
  const sinResultados = !loading && (data?.content.length ?? 0) === 0
  const paginaActual = (data?.number ?? 0) + 1
  const totalPaginas = Math.max(data?.totalPages ?? 1, 1)

  const paginas = useMemo(() => paginasVisibles(paginaActual, totalPaginas), [paginaActual, totalPaginas])

  function irAPaginaInput() {
    const n = Number(irAPagina)
    if (Number.isInteger(n) && n >= 1 && n <= totalPaginas) {
      setPage(n - 1)
    }
    setIrAPagina('')
  }

  const inicialForm: ValoresCatalogo | null = editando
    ? {
        nombre: editando.nombre,
        grupo: obtenerGrupo(editando) ?? '',
        descripcion: editando.descripcion ?? '',
        activo: editando.activo,
      }
    : null

  return (
    <div className="flex flex-col gap-4">
      {/* Barra de filtros y acciones */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-gray-200/70 bg-white p-3.5 shadow-sm">
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
            <IconSearch />
          </span>
          <input
            type="text"
            placeholder={`Buscar ${singular}...`}
            className="w-64 rounded-xl border border-gray-200 bg-gray-50/60 py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            value={filtros.q}
            onChange={(e) => setFiltro('q', e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') recargar(true)
            }}
          />
        </div>

        {/* Filtro por grupo, con el mismo lenguaje visual de boton con icono + chevron que el resto de la barra */}
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500">
            <IconFilter />
          </span>
          <select
            className="cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-gray-700 transition-colors focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            value={filtros.grupo}
            onChange={(e) => {
              setFiltro('grupo', e.target.value)
              recargar(true)
            }}
          >
            <option value="">{etiquetaGrupo}</option>
            {grupos.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <IconChevronDown className="h-3.5 w-3.5" />
          </span>
        </div>

        {/* Segmento de estado: mas rapido de operar que un select y comunica el filtro activo de un vistazo */}
        <div className="flex rounded-xl border border-gray-200 bg-gray-50/60 p-1">
          {(
            [
              { valor: '', etiqueta: 'Todos' },
              { valor: 'true', etiqueta: 'Activos' },
              { valor: 'false', etiqueta: 'Inactivos' },
            ] as const
          ).map((op) => (
            <button
              key={op.valor}
              type="button"
              onClick={() => {
                setFiltro('activo', op.valor)
                recargar(true)
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                filtros.activo === op.valor ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {op.etiqueta}
            </button>
          ))}
        </div>

        {hayFiltros && (
          <button
            type="button"
            onClick={() => {
              setFiltros(FILTROS_INICIALES)
              recargar(true)
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-2 text-[12.5px] font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <IconX className="h-3.5 w-3.5" />
            Limpiar {cantidadFiltros > 1 ? `(${cantidadFiltros})` : ''}
          </button>
        )}

        <div className="ml-auto">
          {puedeCrear && (
            <button
              type="button"
              onClick={() => {
                setEditando(null)
                setFormAbierto(true)
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              <IconPlus /> Nuevo {singular}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
          {error}
        </p>
      )}

      {/* Tabla */}
      <div className="relative overflow-hidden rounded-xl border border-gray-200/70 bg-white shadow-sm">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table
            className={`tabla-datos tabla-sticky tabla-zebra tabla-filas w-full table-fixed text-sm ${
              densidad === 'compacta' ? 'tabla-compacta' : ''
            }`}
          >
            <Colgroup />
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 text-center text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">{capitalizar(singular)}</th>
                <th className="px-3 py-3 font-semibold">{etiquetaGrupo}</th>
                <th className="px-3 py-3 font-semibold">Estado</th>
                <th className="px-3 py-3 font-semibold">Registrado</th>
                <th className="px-4 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 5 }).map((_, i) => <FilaEsqueleto key={i} />)}

              {!loading &&
                data?.content.map((item) => {
                  const grupo = obtenerGrupo(item)
                  return (
                    <tr
                      key={item.id}
                      data-notif-id={item.id}
                      className={`animate-fade-up border-b border-gray-100 last:border-b-0 ${claseFila(item.id)}`}
                    >
                      <td className="min-w-0 px-3 py-3.5 text-center">
                        <p className="truncate font-medium text-gray-900" title={item.nombre}>
                          {item.nombre}
                        </p>
                        <p className="truncate text-[12px] text-gray-500" title={item.descripcion ?? undefined}>
                          {item.descripcion || 'Sin descripción'}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        {grupo ? (
                          <span
                            className={`inline-flex max-w-full cursor-default items-center truncate rounded-full px-2.5 py-1 text-[11.5px] font-medium ring-1 ring-inset transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-sm ${colorEtiqueta(grupo)}`}
                          >
                            {grupo}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition-colors duration-300 ${
                            item.activo
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
                              : 'bg-gray-100 text-gray-500 ring-gray-400/15'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.activo ? 'punto-pulso bg-emerald-500' : 'bg-gray-400'
                            }`}
                          />
                          {item.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="truncate px-3 py-3.5 text-center text-xs text-gray-500">{formatDate(item.fechaCreacion)}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center">
                          <div className="inline-flex items-center overflow-hidden rounded-lg border border-gray-200">
                            <button
                              type="button"
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-gray-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
                              onClick={() => setAVer(item)}
                              aria-label={`Ver ${item.nombre}`}
                              title="Ver"
                            >
                              <IconEye className="h-4 w-4" />
                            </button>
                            {puedeEditar && <span className="h-8 w-px bg-gray-200" />}
                            {puedeEditar && (
                              <button
                                type="button"
                                className="flex h-8 w-8 cursor-pointer items-center justify-center text-gray-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
                                onClick={() => {
                                  setEditando(item)
                                  setFormAbierto(true)
                                }}
                                aria-label={`Editar ${item.nombre}`}
                                title="Editar"
                              >
                                <IconEdit className="h-4 w-4" />
                              </button>
                            )}
                            {puedeEditar && puedeEliminar && <span className="h-8 w-px bg-gray-200" />}
                            {puedeEliminar && (
                              <button
                                type="button"
                                className="flex h-8 w-8 cursor-pointer items-center justify-center text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                                onClick={() => setAEliminar(item)}
                                aria-label={`Eliminar ${item.nombre}`}
                                title="Eliminar"
                              >
                                <IconTrashBin className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}

              {sinResultados && (
                <tr>
                  <td colSpan={5} className="px-4">
                    <EmptyState
                      compact
                      icon={<Icon className="h-5 w-5" />}
                      title={
                        hayFiltros ? `No hay ${plural} que coincidan con los filtros` : `Todavía no hay ${plural}`
                      }
                      description={
                        hayFiltros
                          ? 'Prueba con otro término de búsqueda o limpia los filtros.'
                          : `Crea el primer ${singular} para empezar a usarlo en tarifas, paquetes y cotizaciones.`
                      }
                      action={
                        hayFiltros ? (
                          <button
                            type="button"
                            onClick={() => {
                              setFiltros(FILTROS_INICIALES)
                              recargar(true)
                            }}
                            className="cursor-pointer text-[13px] font-medium text-blue-600 hover:text-blue-700"
                          >
                            Limpiar filtros
                          </button>
                        ) : (
                          puedeCrear && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditando(null)
                                setFormAbierto(true)
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-blue-700"
                            >
                              <IconPlus className="h-3.5 w-3.5" /> Crear {singular}
                            </button>
                          )
                        )
                      }
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {(data?.totalElements ?? 0) > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3">
            <div className="flex items-center gap-3">
              <p className="text-[13px] text-gray-500">
                Mostrando <span className="font-medium text-gray-700">{desde}–{hasta}</span> de{' '}
                <span className="font-medium text-gray-700">{data?.totalElements}</span> {plural}
              </p>
              <DensityToggle value={densidad} onChange={setDensidad} />
              <select
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-700 focus:outline-none"
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value))
                  setPage(0)
                }}
              >
                {TAMANOS_PAGINA.map((t) => (
                  <option key={t} value={t}>
                    {t} por página
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={paginaActual <= 1}
                onClick={() => setPage(0)}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Primera página"
              >
                <IconChevronsLeft />
              </button>
              <button
                type="button"
                disabled={paginaActual <= 1}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Página anterior"
              >
                <IconChevronLeft />
              </button>
              {paginas.map((p, i) =>
                p === '…' ? (
                  <span key={`ellipsis-${i}`} className="px-1.5 text-[13px] text-gray-400">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p - 1)}
                    aria-current={p === paginaActual ? 'page' : undefined}
                    className={`h-8 min-w-8 cursor-pointer rounded-lg px-1.5 text-[13px] font-semibold transition-colors ${
                      p === paginaActual ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {p}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={paginaActual >= totalPaginas}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Página siguiente"
              >
                <IconChevronRight />
              </button>
              <button
                type="button"
                disabled={paginaActual >= totalPaginas}
                onClick={() => setPage(totalPaginas - 1)}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Última página"
              >
                <IconChevronsRight />
              </button>
            </div>

            <div className="flex items-center gap-1.5 border-l border-gray-200 pl-3">
              <span className="text-[13px] text-gray-400">Ir a página</span>
              <input
                type="text"
                inputMode="numeric"
                value={irAPagina}
                onChange={(e) => setIrAPagina(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') irAPaginaInput()
                }}
                className="h-8 w-12 rounded-lg border border-gray-300 text-center text-[13px] focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
              />
              <button
                type="button"
                onClick={irAPaginaInput}
                className="inline-flex cursor-pointer items-center gap-0.5 text-[13px] font-semibold text-blue-600 hover:text-blue-700"
              >
                Ir <IconChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {formAbierto && (
        <CatalogoFormModal
          titulo={editando ? `Editar ${singular}` : `Nuevo ${singular}`}
          subtitulo={editando ? `Actualiza los datos de este ${singular}` : `Completa los datos del nuevo ${singular}`}
          etiquetaNombre="Nombre"
          etiquetaGrupo={etiquetaGrupo}
          grupoObligatorio={grupoObligatorio}
          sugerenciasGrupo={grupos}
          inicial={inicialForm}
          onSubmit={enviar}
          onClose={() => setFormAbierto(false)}
        />
      )}

      <ConfirmDialog
        open={aEliminar !== null}
        tono="danger"
        title={`Eliminar ${singular}`}
        description={
          aEliminar
            ? `¿Seguro que deseas eliminar "${aEliminar.nombre}"? Si está en uso por tarifas o paquetes, se te pedirá desactivarlo en su lugar.`
            : ''
        }
        confirmLabel="Eliminar"
        onConfirm={confirmarEliminar}
        onCancel={() => setAEliminar(null)}
      />

      {aVer && (
        <DetalleModal
          titulo={aVer.nombre}
          subtitulo={capitalizar(singular)}
          filas={[
            { etiqueta: 'Nombre', valor: aVer.nombre, ...marca('Nombre') },
            { etiqueta: etiquetaGrupo, valor: obtenerGrupo(aVer) ?? '-', ...marca(etiquetaGrupo) },
            { etiqueta: 'Descripción', valor: aVer.descripcion || '-', ...marca('Descripción') },
            { etiqueta: 'Estado', valor: aVer.activo ? 'Activo' : 'Inactivo', ...marca('Estado') },
            { etiqueta: 'Registrado', valor: formatDate(aVer.fechaCreacion) },
          ]}
          onClose={() => setAVer(null)}
        >
          {cambio && <AvisoCambioCard contexto={cambio} />}
        </DetalleModal>
      )}

      {!aVer && cambio && negativo && destacarId !== null && !destacadoCerrado && (
        <DetalleModal
          titulo={`${capitalizar(singular)} eliminado`}
          subtitulo={referencia ?? undefined}
          filas={[]}
          onClose={() => setDestacadoCerrado(true)}
        >
          <AvisoCambioCard contexto={cambio} />
          <div className="aviso-cambio-rojo flex flex-col gap-1.5 rounded-xl border border-red-300 bg-red-50/80 px-4 py-4">
            <p className="text-[13px] font-semibold text-red-800">
              Este {singular} ya no está disponible
            </p>
            <p className="text-[12px] leading-relaxed text-red-700/85">
              El aviso corresponde a una eliminación o desactivación. El registro se conserva en el
              historial del módulo para no perder trazabilidad.
            </p>
            {referencia && (
              <p className="aviso-campo-eliminado mt-1 inline-flex w-fit items-center rounded-md px-2 py-1 text-[12.5px] font-semibold">
                {referencia}
              </p>
            )}
          </div>
        </DetalleModal>
      )}
    </div>
  )
}
