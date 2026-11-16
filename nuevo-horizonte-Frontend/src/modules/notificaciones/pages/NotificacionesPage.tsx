import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type {
  FiltrosNotificaciones,
  KpisNotificaciones,
  Notificacion,
  PaginacionNotificaciones,
} from '../types'
import {
  eliminarNotificacion,
  eliminarNotificacionesLeidas,
  kpisNotificaciones,
  listarNotificacionesPaginadas,
  marcarNotificacionLeida,
  marcarNotificacionNoLeida,
  marcarTodasNotificacionesLeidas,
} from '../services/notificacionService'
import { extractErrorMessage } from '@/api/http'
import ConfirmDialog from '@/components/ConfirmDialog'
import CountUp from '@/components/CountUp'
import EmptyState from '@/components/EmptyState'
import PageHeader from '@/components/PageHeader'
import { formatDate } from '@/utils/format'
import { useNotificacionesStore } from '@/store/notificacionesStore'
import { useToastStore } from '@/store/toastStore'
import NotificacionDetallePanel from '../components/NotificacionDetallePanel'
import { estiloTipo } from '../utils/formato'
import { accionModulo } from '../utils/resumen'
import {
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconInfo,
  IconMail,
  IconSearch,
  IconStar,
  IconTrash,
} from '@/components/icons'

const FILTROS_INICIALES: FiltrosNotificaciones = { q: '', leida: '', tipo: '' }
const TAMANOS_PAGINA = [10, 20, 50]
const TIPOS = [
  { valor: 'PROMOCION', etiqueta: 'Promociones' },
  { valor: 'COTIZACION', etiqueta: 'Cotizaciones' },
  { valor: 'VENTA', etiqueta: 'Ventas' },
  { valor: 'AGENCIA', etiqueta: 'Agencias' },
  { valor: 'TARIFA', etiqueta: 'Tarifas' },
  { valor: 'PROVEEDOR', etiqueta: 'Proveedores' },
  { valor: 'PAQUETE', etiqueta: 'Paquetes' },
  { valor: 'CATALOGO', etiqueta: 'Catálogo' },
  { valor: 'MARKETING', etiqueta: 'Marketing' },
  { valor: 'ROL_PERMISOS', etiqueta: 'Cambios de permisos' },
  { valor: 'ROL', etiqueta: 'Roles nuevos' },
  { valor: 'ROL_ASIGNADO', etiqueta: 'Roles asignados' },
  { valor: 'ROL_QUITADO', etiqueta: 'Roles retirados' },
  { valor: 'USUARIO', etiqueta: 'Usuarios' },
  { valor: 'SISTEMA', etiqueta: 'Sistema' },
]

/** En pantallas grandes el detalle vive en la columna derecha; en móvil, en drawer. */
function esPantallaGrande(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches
}

export default function NotificacionesPage() {
  const [filtros, setFiltros] = useState<FiltrosNotificaciones>(FILTROS_INICIALES)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [data, setData] = useState<PaginacionNotificaciones<Notificacion> | null>(null)
  const [kpis, setKpis] = useState<KpisNotificaciones | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [confirmarLimpiar, setConfirmarLimpiar] = useState(false)
  const [aEliminar, setAEliminar] = useState<Notificacion | null>(null)
  const [seleccionId, setSeleccionId] = useState<number | null>(null)
  const [drawerAbierto, setDrawerAbierto] = useState(false)
  const yaCargado = useRef(false)
  // Evita que el refresco silencioso vuelva a abrir el panel que el usuario cerró.
  const panelCerrado = useRef(false)
  // Notificaciones ya intentadas en automático: si la API falla no se reintenta
  // en bucle; una selección manual vuelve a habilitar el intento.
  const leidasIntentadas = useRef<Set<number>>(new Set())
  // Clave de la última consulta aplicada: distingue cambio de filtros de un refresco.
  const consultaCargada = useRef<string | null>(null)

  const refrescarContador = useNotificacionesStore((s) => s.refrescar)
  const toast = useToastStore((s) => s.show)
  const navigate = useNavigate()

  const consulta = `${filtros.q}|${filtros.leida}|${filtros.tipo}|${page}|${size}`

  useEffect(() => {
    if (!yaCargado.current) setLoading(true)
    Promise.all([listarNotificacionesPaginadas(filtros, page, size), kpisNotificaciones()])
      .then(([lista, kpi]) => {
        setData(lista)
        setKpis(kpi)
        setError(null)

        const primero = lista.content[0]?.id ?? null
        if (consulta !== consultaCargada.current) {
          // Primera carga o cambio de filtros/página: se abre la primera tarjeta.
          consultaCargada.current = consulta
          panelCerrado.current = false
          setSeleccionId(primero)
        } else {
          // Refresco silencioso: conserva la selección si sigue en la página.
          setSeleccionId((actual) => {
            if (actual !== null && lista.content.some((n) => n.id === actual)) return actual
            return panelCerrado.current ? null : primero
          })
        }
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => {
        yaCargado.current = true
        setLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, refreshKey])

  // Refresco silencioso: las notificaciones nuevas aparecen sin recargar la
  // pagina y sin mostrar de nuevo los esqueletos de carga.
  useEffect(() => {
    const actualizar = () => {
      if (document.visibilityState === 'visible') setRefreshKey((k) => k + 1)
    }
    const timer = setInterval(actualizar, 10000)
    window.addEventListener('focus', actualizar)
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', actualizar)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [])

  const recargar = useCallback(
    (resetPagina = false) => {
      if (resetPagina) setPage(0)
      setRefreshKey((k) => k + 1)
      void refrescarContador()
    },
    [refrescarContador],
  )

  function aplicar() {
    recargar(true)
  }

  function limpiar() {
    setFiltros(FILTROS_INICIALES)
    recargar(true)
  }

  /** Selecciona una tarjeta; en móvil abre el detalle como drawer. */
  function seleccionar(notificacion: Notificacion) {
    panelCerrado.current = false
    // Permite reintentar el marcado automático si antes había fallado.
    if (!notificacion.leida) leidasIntentadas.current.delete(notificacion.id)
    setSeleccionId(notificacion.id)
    if (!esPantallaGrande()) setDrawerAbierto(true)
  }

  /** Cierra el panel derecho; no se reabre con el refresco automático. */
  function cerrarPanel() {
    panelCerrado.current = true
    setDrawerAbierto(false)
    setSeleccionId(null)
  }

  async function marcarLeida(notificacion: Notificacion) {
    if (notificacion.leida) return
    // Optimista: la opacidad cambia al instante y se confirma con la API.
    setData((prev) =>
      prev
        ? {
            ...prev,
            content: prev.content.map((n) =>
              n.id === notificacion.id ? { ...n, leida: true, fechaLeida: new Date().toISOString() } : n,
            ),
          }
        : prev,
    )
    setKpis((prev) =>
      prev
        ? { ...prev, noLeidas: Math.max(0, prev.noLeidas - 1), leidas: prev.leidas + 1 }
        : prev,
    )
    try {
      await marcarNotificacionLeida(notificacion.id)
      recargar(false)
      void refrescarContador()
    } catch (err) {
      recargar(false)
      toast(`No se pudo marcar la notificación: ${extractErrorMessage(err)}`, 'error')
    }
  }

  async function marcarNoLeida(notificacion: Notificacion) {
    if (!notificacion.leida) return
    setData((prev) =>
      prev
        ? {
            ...prev,
            content: prev.content.map((n) =>
              n.id === notificacion.id ? { ...n, leida: false, fechaLeida: null } : n,
            ),
          }
        : prev,
    )
    setKpis((prev) =>
      prev
        ? { ...prev, noLeidas: prev.noLeidas + 1, leidas: Math.max(0, prev.leidas - 1) }
        : prev,
    )
    try {
      await marcarNotificacionNoLeida(notificacion.id)
      recargar(false)
      void refrescarContador()
      toast('Notificación marcada como no leída', 'success')
    } catch (err) {
      recargar(false)
      toast(`No se pudo actualizar la notificación: ${extractErrorMessage(err)}`, 'error')
    }
  }

  async function marcarTodas() {
    if (!kpis?.noLeidas) return
    try {
      const actualizadas = await marcarTodasNotificacionesLeidas()
      recargar(false)
      toast(
        actualizadas > 0
          ? `Se marcaron ${actualizadas} notificaciones como leídas`
          : 'No había notificaciones pendientes',
        'success',
      )
    } catch (err) {
      toast(`No se pudieron marcar las notificaciones: ${extractErrorMessage(err)}`, 'error')
    }
  }

  function irAlModulo(notificacion: Notificacion) {
    setDrawerAbierto(false)
    const destino = accionModulo(notificacion)?.ruta ?? notificacion.enlace
    if (destino) navigate(destino)
  }

  async function eliminar(notificacion: Notificacion): Promise<boolean> {
    try {
      await eliminarNotificacion(notificacion.id)
      recargar(false)
      toast('Notificación eliminada', 'success')
      return true
    } catch (err) {
      toast(`No se pudo eliminar la notificación: ${extractErrorMessage(err)}`, 'error')
      return false
    }
  }

  async function eliminarDesdePanel(notificacion: Notificacion) {
    if (await eliminar(notificacion)) {
      setDrawerAbierto(false)
      // El refresco selecciona la siguiente notificación disponible.
      setSeleccionId(null)
    }
  }

  async function limpiarLeidas() {
    try {
      const eliminadas = await eliminarNotificacionesLeidas()
      recargar(true)
      toast(
        eliminadas > 0
          ? `Se eliminaron ${eliminadas} notificaciones leídas`
          : 'No había notificaciones leídas para eliminar',
        'success',
      )
    } catch (err) {
      toast(`No se pudieron eliminar las notificaciones: ${extractErrorMessage(err)}`, 'error')
    } finally {
      setConfirmarLimpiar(false)
    }
  }

  const hayFiltros = Boolean(filtros.q) || Boolean(filtros.leida) || Boolean(filtros.tipo)
  const desde = data ? data.number * data.size + 1 : 0
  const hasta = data ? Math.min((data.number + 1) * data.size, data.totalElements) : 0
  const sinResultados = !loading && !error && (data?.content.length ?? 0) === 0
  const seleccionada = data?.content.find((n) => n.id === seleccionId) ?? null

  // Abrir una notificación (por clic o por la selección automática inicial) la
  // marca como leída de inmediato, actualizando lista y KPIs de forma optimista.
  const idPendiente = seleccionada && !seleccionada.leida ? seleccionada.id : null

  useEffect(() => {
    if (!seleccionada || idPendiente === null) return
    if (leidasIntentadas.current.has(idPendiente)) return
    leidasIntentadas.current.add(idPendiente)
    void marcarLeida(seleccionada)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idPendiente])

  const cards = [
    {
      etiqueta: 'Total',
      valor: kpis?.total ?? 0,
      color: 'bg-blue-100 text-blue-600',
      Icon: IconMail,
    },
    {
      etiqueta: 'No leídas',
      valor: kpis?.noLeidas ?? 0,
      color: 'bg-rose-100 text-rose-600',
      Icon: IconInfo,
    },
    {
      etiqueta: 'Leídas',
      valor: kpis?.leidas ?? 0,
      color: 'bg-emerald-100 text-emerald-600',
      Icon: IconCheckCircle,
    },
    {
      etiqueta: 'De promociones',
      valor: kpis?.promociones ?? 0,
      color: 'bg-fuchsia-100 text-fuchsia-600',
      Icon: IconStar,
    },
  ]

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        title="Notificaciones"
        description="Historial completo de la actividad del sistema: catálogo, tarifas, paquetes, cotizaciones, ventas, agencias, marketing, promociones y permisos."
        breadcrumb={[{ label: 'Inicio', to: '/' }, { label: 'Notificaciones' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => void marcarTodas()}
              disabled={!kpis?.noLeidas}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconCheckCircle className="h-4 w-4" />
              Marcar todas como leídas
            </button>
            <button
              type="button"
              onClick={() => setConfirmarLimpiar(true)}
              disabled={!kpis?.leidas}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconTrash className="h-4 w-4" />
              Eliminar leídas
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.etiqueta} className="flex items-center gap-2.5 rounded-xl bg-white p-3 shadow-sm">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.color}`}>
              <card.Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-tight text-gray-900">
                <CountUp value={card.valor} />
              </p>
              <p className="truncate text-[11px] text-gray-500">{card.etiqueta}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-white p-3 shadow-sm">
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <IconSearch />
          </span>
          <input
            type="text"
            placeholder="Buscar en título o mensaje..."
            className="w-72 rounded-lg border border-gray-300 py-1.5 pl-9 pr-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand"
            value={filtros.q}
            onChange={(e) => setFiltros((prev) => ({ ...prev, q: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') aplicar()
            }}
          />
        </div>

        <select
          className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand"
          value={filtros.leida}
          onChange={(e) => {
            setFiltros((prev) => ({ ...prev, leida: e.target.value }))
            aplicar()
          }}
        >
          <option value="">Todas</option>
          <option value="false">No leídas</option>
          <option value="true">Leídas</option>
        </select>

        <select
          className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand"
          value={filtros.tipo}
          onChange={(e) => {
            setFiltros((prev) => ({ ...prev, tipo: e.target.value }))
            aplicar()
          }}
        >
          <option value="">Todos los tipos</option>
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </select>

        {hayFiltros && (
          <button
            type="button"
            onClick={limpiar}
            className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {error && <p className="text-[13px] text-red-700">{error}</p>}

      {loading && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[40fr_60fr]">
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-xl bg-white p-3 shadow-sm">
                <div className="skeleton h-9 w-9 shrink-0 rounded-lg" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="skeleton h-3.5 w-1/2" />
                  <div className="skeleton h-3 w-4/5" />
                  <div className="skeleton h-2.5 w-32" />
                </div>
              </div>
            ))}
          </div>
          <div className="hidden flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm xl:flex">
            <div className="skeleton h-24 w-full rounded-xl" />
            <div className="skeleton h-3.5 w-2/3" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-5/6" />
            <div className="skeleton h-20 w-full rounded-xl" />
          </div>
        </div>
      )}

      {sinResultados && (
        <div className="rounded-2xl bg-white shadow-sm">
          <EmptyState
            ilustracion
            title="No hay notificaciones para mostrar"
            description="Aquí llegarán los cambios de catálogo, tarifas, paquetes, ventas, agencias, promociones y permisos de tu cuenta."
          />
        </div>
      )}

      {!loading && !sinResultados && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[40fr_60fr]">
          <div className="flex min-w-0 flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {data?.content.map((n) => {
                const { bg, text, Icon, etiqueta } = estiloTipo(n.tipo)
                const activa = n.id === seleccionId
                return (
                  <li
                    key={n.id}
                    className={`animate-fade-up flex items-start gap-2.5 rounded-xl p-3 shadow-sm ring-1 transition-all duration-300 hover:shadow-md ${
                      activa
                        ? 'bg-blue-50/80 ring-2 ring-brand'
                        : n.leida
                          ? 'bg-white opacity-75 ring-gray-100'
                          : 'nueva-notificacion bg-white opacity-100 ring-brand/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => seleccionar(n)}
                      aria-current={activa ? 'true' : undefined}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                      aria-label={`Ver detalle de ${n.titulo}`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg} ${text}`}>
                        <Icon className="h-4 w-4" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span
                            className={`truncate text-[13px] ${n.leida ? 'font-medium text-gray-700' : 'font-semibold text-gray-900'}`}
                          >
                            {n.titulo}
                          </span>
                          {!n.leida && <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />}
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase text-gray-500">
                            {etiqueta}
                          </span>
                          {n.actorNombre && (
                            <span className="text-[11px] text-gray-400">por {n.actorNombre}</span>
                          )}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block text-[12.5px] leading-relaxed text-gray-600">
                          {n.mensaje}
                        </span>
                        <span className="mt-0.5 block text-[10.5px] text-gray-400">
                          {formatDate(n.fechaCreacion)}
                          {n.fechaLeida ? ` · Leída el ${formatDate(n.fechaLeida)}` : ''}
                          {' · '}
                          <span className="font-medium text-brand">
                            {activa ? 'Mostrando en el panel' : 'Ver detalle'}
                          </span>
                        </span>
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      {!n.leida && (
                        <button
                          type="button"
                          onClick={() => void marcarLeida(n)}
                          className="cursor-pointer rounded-lg p-2 text-gray-400 hover:bg-emerald-50 hover:text-emerald-600"
                          aria-label="Marcar como leída"
                          title="Marcar como leída"
                        >
                          <IconCheckCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAEliminar(n)}
                        className="cursor-pointer rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Eliminar notificación"
                        title="Eliminar"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>

            {(data?.totalElements ?? 0) > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
                <p className="text-[13px] text-gray-500">
                  Mostrando {desde}–{hasta} de {data?.totalElements} notificaciones
                </p>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-[13px] text-gray-500">
                    <span>Filas</span>
                    <select
                      className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-800 focus:outline-none"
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
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={(data?.number ?? 0) <= 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="cursor-pointer rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Página anterior"
                    >
                      <IconChevronLeft />
                    </button>
                    <span className="text-[13px] text-gray-600">
                      Página {(data?.number ?? 0) + 1} de {Math.max(data?.totalPages ?? 1, 1)}
                    </span>
                    <button
                      type="button"
                      disabled={(data?.number ?? 0) + 1 >= (data?.totalPages ?? 1)}
                      onClick={() => setPage((p) => p + 1)}
                      className="cursor-pointer rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Página siguiente"
                    >
                      <IconChevronRight />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {seleccionada && (
            <NotificacionDetallePanel
              variant="panel"
              notificacion={seleccionada}
              onClose={cerrarPanel}
              onMarcarLeida={marcarLeida}
              onMarcarNoLeida={marcarNoLeida}
              onEliminar={eliminarDesdePanel}
              onIrAlModulo={irAlModulo}
              className="hidden xl:flex"
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmarLimpiar}
        tono="danger"
        title="Eliminar notificaciones leídas"
        description="Se borrarán todas las notificaciones que ya marcaste como leídas. Esta acción no se puede deshacer."
        confirmLabel="Eliminar leídas"
        onConfirm={limpiarLeidas}
        onCancel={() => setConfirmarLimpiar(false)}
      />

      <ConfirmDialog
        open={aEliminar !== null}
        tono="danger"
        title="Eliminar notificación"
        description={aEliminar ? `¿Eliminar "${aEliminar.titulo}"?` : ''}
        confirmLabel="Eliminar"
        onConfirm={async () => {
          if (aEliminar) await eliminar(aEliminar)
          setAEliminar(null)
        }}
        onCancel={() => setAEliminar(null)}
      />

      {seleccionada && drawerAbierto && (
        <NotificacionDetallePanel
          variant="drawer"
          notificacion={seleccionada}
          onClose={() => setDrawerAbierto(false)}
          onMarcarLeida={marcarLeida}
          onMarcarNoLeida={marcarNoLeida}
          onEliminar={eliminarDesdePanel}
          onIrAlModulo={irAlModulo}
          className="xl:hidden"
        />
      )}
    </section>
  )
}
