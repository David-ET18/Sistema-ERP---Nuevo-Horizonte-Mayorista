import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { Agencia } from '../types'
import type { AgenciaFichaResumen, HistorialComercialItem, NotaSeguimiento, ResumenComercial } from '../ficha-types'
import {
  crearNotaSeguimiento,
  detalleAgenciaFicha,
  historialComercial as cargarHistorial,
  listarFicha,
  notasSeguimiento as cargarNotas,
  resumenComercial as cargarResumen,
} from '../services/agenciaFichaService'
import { logoAgenciaUrl } from '../services/agenciaService'
import { extractErrorMessage } from '@/api/http'
import { formatDate } from '@/utils/format'
import PageHeader from '@/components/PageHeader'
import ModalMarca from '@/components/ModalMarca'
import { useToastStore } from '@/store/toastStore'
import {
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconHandshake,
  IconInfo,
  IconMail,
  IconMoney,
  IconPhone,
  IconPlus,
  IconSearch,
  IconStar,
  IconUsers,
  IconX,
} from '@/components/icons'

const TIPOS_NOTA = [
  { valor: 'NOTA', etiqueta: 'Nota' },
  { valor: 'LLAMADA', etiqueta: 'Llamada' },
  { valor: 'EMAIL', etiqueta: 'Correo' },
  { valor: 'REUNION', etiqueta: 'Reunión' },
]

export default function AgenciaFichaPage() {
  const [q, setQ] = useState('')
  const [lista, setLista] = useState<AgenciaFichaResumen[]>([])
  const [loadingLista, setLoadingLista] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [seleccionadaId, setSeleccionadaId] = useState<number | null>(null)
  const [agencia, setAgencia] = useState<Agencia | null>(null)
  const [resumen, setResumen] = useState<ResumenComercial | null>(null)
  const [historial, setHistorial] = useState<HistorialComercialItem[]>([])
  const [notas, setNotas] = useState<NotaSeguimiento[]>([])
  const [loadingDetalle, setLoadingDetalle] = useState(false)

  const [notaModalAbierto, setNotaModalAbierto] = useState(false)
  const [notaTipo, setNotaTipo] = useState('NOTA')
  const [notaTexto, setNotaTexto] = useState('')
  const [guardandoNota, setGuardandoNota] = useState(false)
  const toast = useToastStore((s) => s.show)

  function recargarLista() {
    setLoadingLista(true)
    listarFicha(q)
      .then((data) => {
        setLista(data)
        setError(null)
        if (!seleccionadaId && data.length > 0) {
          setSeleccionadaId(data[0].id)
        }
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoadingLista(false))
  }

  useEffect(() => {
    recargarLista()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!seleccionadaId) return
    setLoadingDetalle(true)
    Promise.all([
      detalleAgenciaFicha(seleccionadaId),
      cargarResumen(seleccionadaId),
      cargarHistorial(seleccionadaId),
      cargarNotas(seleccionadaId),
    ])
      .then(([a, r, h, n]) => {
        setAgencia(a)
        setResumen(r)
        setHistorial(h)
        setNotas(n)
        setError(null)
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoadingDetalle(false))
  }, [seleccionadaId])

  function buscar() {
    recargarLista()
  }

  function limpiarFiltros() {
    setQ('')
    setLoadingLista(true)
    listarFicha('')
      .then((data) => {
        setLista(data)
        setError(null)
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoadingLista(false))
  }

  function abrirModalNota() {
    setNotaTipo('NOTA')
    setNotaTexto('')
    setNotaModalAbierto(true)
  }

  async function guardarNota() {
    if (!seleccionadaId || !notaTexto.trim()) return
    setGuardandoNota(true)
    try {
      const nueva = await crearNotaSeguimiento(seleccionadaId, notaTipo, notaTexto.trim())
      setNotas((prev) => [nueva, ...prev])
      setNotaModalAbierto(false)
      toast('Nota registrada', 'success')
    } catch (err) {
      toast(extractErrorMessage(err), 'error')
    } finally {
      setGuardandoNota(false)
    }
  }

  function formatMoneda(valor: number) {
    return `S/ ${valor.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const nombreVisible = agencia ? agencia.nombreComercial || agencia.razonSocial : ''
  const logo = agencia ? logoAgenciaUrl(agencia.id, agencia.logoUrl) : null

  return (
    <section className="flex flex-col gap-4">
      <PageHeader
        icon={<IconBuilding className="h-5 w-5" />}
        title={
          <span className="inline-flex items-center gap-2">
            <span className="bg-gradient-to-r from-brand via-blue-700 to-sky-500 bg-clip-text text-transparent">
              Panel comercial 360
            </span>
            <span className="hidden rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-brand uppercase sm:inline">
              360°
            </span>
          </span>
        }
        description="Ficha completa por agencia: contacto, historial de cotizaciones y ventas, compras acumuladas y notas de seguimiento."
        breadcrumb={[
          { label: 'Inicio', to: '/' },
          { label: 'Gestión de agencias', to: '/gestion-agencias' },
          { label: 'Panel comercial' },
        ]}
        actions={
          <Link
            to="/gestion-agencias"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Ver listado de agencias
          </Link>
        }
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[270px_minmax(0,1fr)_310px] 2xl:grid-cols-[300px_minmax(0,1fr)_340px]">
        {/* ---- Lista de agencias ---- */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-4 py-3.5">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                <IconBuilding className="h-4 w-4 text-brand" />
                Agencias
              </h3>
              <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                {lista.length}
              </span>
            </div>

            <div className="relative mt-3">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <IconSearch />
              </span>
              <input
                type="text"
                placeholder="Buscar agencia..."
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-[13px] text-gray-800 transition-colors placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-brand/30 focus:outline-none"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') buscar()
                }}
              />
              {q && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-600"
                >
                  <IconX className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex max-h-[calc(100vh-20rem)] flex-col gap-1.5 overflow-y-auto p-2">
            {loadingLista &&
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2.5 rounded-xl p-2.5">
                  <div className="skeleton h-10 w-10 shrink-0 rounded-xl" />
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="skeleton h-3 w-2/3" />
                    <div className="skeleton h-2.5 w-1/2" />
                  </div>
                </div>
              ))}

            {!loadingLista && lista.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                  <IconBuilding />
                </span>
                <p className="text-[12.5px] text-gray-500">No hay agencias que coincidan</p>
              </div>
            )}

            {!loadingLista &&
              lista.map((a) => {
                const logoItem = agencia ? logoAgenciaUrl(agencia.id, agencia.logoUrl) : null
                const activa = seleccionadaId === a.id
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSeleccionadaId(a.id)}
                    aria-current={activa ? 'true' : undefined}
                    className={`group relative flex w-full cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                      activa
                        ? 'border-brand/40 bg-brand/5 shadow-sm ring-1 ring-brand/15'
                        : 'border-transparent hover:border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {activa && (
                      <span className="absolute inset-y-2.5 left-0 w-0.5 rounded-full bg-brand" />
                    )}

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-700 to-blue-900 text-[12px] font-semibold text-white ring-1 ring-blue-900/10">
                      {logoItem ? (
                        <img src={logoItem} alt="" className="h-full w-full object-cover" />
                      ) : (
                        a.nombre.slice(0, 2).toUpperCase()
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-semibold text-gray-900">
                          {a.nombre}
                        </span>
                        {a.esPrioritaria && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-700">
                            <IconStar className="h-2.5 w-2.5" />
                            Top
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1 text-[10.5px] text-gray-400">
                          <IconClock className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {a.ultimaInteraccion ? formatDate(a.ultimaInteraccion) : 'Sin registros'}
                          </span>
                        </span>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 text-[10px] font-medium ${
                            a.activo ? 'text-emerald-600' : 'text-gray-400'
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {a.activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
          </div>
        </div>

        {/* ---- Detalle de la agencia ---- */}
        {loadingDetalle ? (
          <div className="grid gap-5 xl:col-span-2 xl:grid-cols-[minmax(0,1fr)_310px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex flex-col gap-5">
              <div className="skeleton h-56 w-full rounded-2xl" />
              <div className="skeleton h-64 w-full rounded-2xl" />
            </div>
            <div className="flex flex-col gap-5">
              <div className="skeleton h-48 w-full rounded-2xl" />
              <div className="skeleton h-56 w-full rounded-2xl" />
            </div>
          </div>
        ) : !agencia ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center shadow-sm xl:col-span-2">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <IconBuilding />
            </span>
            <div>
              <p className="text-base font-semibold text-gray-900">Selecciona una agencia</p>
              <p className="mt-1 max-w-sm text-[13px] text-gray-500">
                Elige una agencia de la lista para ver su ficha comercial completa: contacto, historial y
                compras acumuladas.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex min-w-0 flex-col gap-5">
              {/* Tarjeta principal */}
              <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm">
                <div className="relative h-20 overflow-hidden bg-gradient-to-r from-brand via-blue-700 to-sky-500">
                  <span className="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-white/10" />
                  <span className="absolute -bottom-14 right-20 h-32 w-32 rounded-full bg-white/10" />
                  <span className="absolute -top-10 left-1/3 h-28 w-28 rounded-full bg-white/5" />
                  <span className="absolute top-3 left-5 inline-flex items-center gap-1.5 text-[10.5px] font-medium tracking-wide text-white/80 uppercase">
                    <IconBuilding className="h-3.5 w-3.5" />
                    Ficha de agencia
                  </span>
                </div>

                <div className="px-5 pb-5">
                  <div className="-mt-8 flex items-end gap-4">
                    <div className="relative z-10 flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white text-lg font-semibold text-blue-900 shadow-md ring-1 ring-gray-200/70">
                      {logo ? (
                        <img src={logo} alt="" className="h-full w-full object-cover" />
                      ) : (
                        nombreVisible.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pb-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-lg font-semibold text-gray-900">{nombreVisible}</h2>
                        {agencia.esPrioritaria && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            <IconStar className="h-3 w-3" />
                            Prioritaria
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            agencia.activo
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {agencia.activo ? 'Activa' : 'Inactiva'}
                        </span>
                        {agencia.categoria && (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-600/10 ring-inset">
                            {agencia.categoria}
                          </span>
                        )}
                      </div>
                      {agencia.nombreComercial && (
                        <p className="mt-0.5 truncate text-[12.5px] text-gray-500">{agencia.razonSocial}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {agencia.contactoEmail ? (
                      <a
                        href={`mailto:${agencia.contactoEmail}`}
                        className="inline-flex max-w-full cursor-pointer items-center gap-1.5 overflow-hidden rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[11.5px] text-gray-600 transition-colors hover:border-brand/30 hover:text-brand"
                      >
                        <IconMail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{agencia.contactoEmail}</span>
                      </a>
                    ) : null}
                    {agencia.contactoTelefono ? (
                      <a
                        href={`tel:${agencia.contactoTelefono}`}
                        className="inline-flex max-w-full cursor-pointer items-center gap-1.5 overflow-hidden rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[11.5px] text-gray-600 transition-colors hover:border-brand/30 hover:text-brand"
                      >
                        <IconPhone className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{agencia.contactoTelefono}</span>
                      </a>
                    ) : null}
                    {agencia.contactoNombre && (
                      <span className="inline-flex max-w-full items-center gap-1.5 overflow-hidden rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[11.5px] text-gray-600">
                        <IconUsers className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{agencia.contactoNombre}</span>
                      </span>
                    )}
                    {!agencia.contactoEmail && !agencia.contactoTelefono && !agencia.contactoNombre && (
                      <span className="text-[11.5px] text-gray-400">Sin datos de contacto registrados</span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <DatoFicha Icon={IconInfo} label="RUC" valor={agencia.ruc} />
                    <DatoFicha Icon={IconBuilding} label="Ciudad" valor={agencia.ciudad || '-'} />
                    <DatoFicha
                      Icon={IconCalendar}
                      label="Fecha de registro"
                      valor={formatDate(agencia.fechaCreacion)}
                    />
                    <DatoFicha
                      Icon={IconUsers}
                      label="Ejecutivo asignado"
                      valor={agencia.ejecutivoAsignado || '-'}
                    />
                  </div>
                </div>
              </div>

              {/* Historial comercial */}
              <div className="rounded-2xl border border-gray-200/70 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-5 py-3.5">
                  <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <IconBriefcase className="h-4 w-4 text-brand" />
                    Historial comercial
                  </h3>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                    {historial.length} {historial.length === 1 ? 'movimiento' : 'movimientos'}
                  </span>
                </div>

                <div className="p-4">
                  {historial.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 py-8 text-center">
                      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-400 ring-1 ring-gray-200">
                        <IconBriefcase className="h-4 w-4" />
                      </span>
                      <p className="mt-2 text-[12.5px] font-medium text-gray-600">
                        Sin movimientos comerciales
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-gray-400">
                        Aquí aparecerán las cotizaciones y ventas cerradas de esta agencia.
                      </p>
                    </div>
                  ) : (
                    <ol className="flex flex-col gap-2">
                      {historial.map((h, i) => {
                        const esVenta = h.tipo === 'VENTA'
                        return (
                          <li
                            key={`${h.tipo}-${h.numero}-${i}`}
                            className="flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-3 transition-colors hover:border-gray-200 hover:bg-gray-50/60"
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                esVenta
                                  ? 'bg-emerald-100 text-emerald-600'
                                  : 'bg-blue-100 text-blue-600'
                              }`}
                            >
                              {esVenta ? (
                                <IconCheckCircle className="h-4 w-4" />
                              ) : (
                                <IconHandshake className="h-4 w-4" />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[13px] font-semibold text-gray-900">
                                  {esVenta ? 'Venta cerrada' : `Cotización ${h.numero}`}
                                </p>
                                <ChipEstado estado={h.estado} />
                                <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-gray-400">
                                  <IconCalendar className="h-3 w-3" />
                                  {formatDate(h.fecha)}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[12.5px] text-gray-500" title={h.titulo}>
                                {h.titulo}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-5">
              {/* Resumen comercial */}
              <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <IconMoney className="h-4 w-4 text-brand" />
                  Resumen comercial
                </h3>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <Estadistica
                    Icon={IconMoney}
                    label="Compras acumuladas"
                    valor={formatMoneda(resumen?.comprasAcumuladas ?? 0)}
                    color="bg-emerald-100 text-emerald-600"
                  />
                  <Estadistica
                    Icon={IconHandshake}
                    label="Cotizaciones"
                    valor={String(resumen?.cotizaciones ?? 0)}
                    color="bg-blue-100 text-blue-600"
                  />
                  <Estadistica
                    Icon={IconBriefcase}
                    label="Ventas cerradas"
                    valor={String(resumen?.ventasCerradas ?? 0)}
                    color="bg-indigo-100 text-indigo-600"
                  />
                  <Estadistica
                    Icon={IconCalendar}
                    label="Última compra"
                    valor={resumen?.ultimaCompra ? formatDate(resumen.ultimaCompra) : '-'}
                    color="bg-amber-100 text-amber-600"
                  />
                </div>
              </div>

              {/* Notas de seguimiento */}
              <div className="rounded-2xl border border-gray-200/70 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <IconInfo className="h-4 w-4 text-brand" />
                    Notas de seguimiento
                  </h3>
                  <button
                    type="button"
                    onClick={abrirModalNota}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand/10 px-2.5 py-1.5 text-[11px] font-medium text-brand transition-colors hover:bg-brand/15"
                  >
                    <IconPlus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                </div>

                {notas.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 py-6 text-center">
                    <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-400 ring-1 ring-gray-200">
                      <IconInfo className="h-4 w-4" />
                    </span>
                    <p className="mt-2 text-[12.5px] font-medium text-gray-600">Sin notas registradas</p>
                    <p className="mt-0.5 text-[11.5px] text-gray-400">
                      Registra llamadas, correos, reuniones o notas con el botón "Agregar".
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {notas.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 transition-colors hover:border-gray-200"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold tracking-wide text-brand uppercase ring-1 ring-gray-200">
                            {n.tipo.toLowerCase()}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-gray-400">
                            <IconClock className="h-3 w-3" />
                            {formatDate(n.fecha)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-gray-700">
                          {n.notas || 'Sin detalle adicional'}
                        </p>
                        {n.usuario && (
                          <p className="mt-1 text-[10.5px] text-gray-400">Registrada por {n.usuario}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {notaModalAbierto && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setNotaModalAbierto(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="animate-modal-pop w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMarca />
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                    <IconInfo className="h-5 w-5" />
                  </span>
                  <div className="pt-1">
                    <h3 className="text-[15px] font-semibold text-gray-900">Nueva nota de seguimiento</h3>
                    <p className="mt-1 text-[13px] text-gray-500">
                      Registra una llamada, correo, reunión o nota para {nombreVisible}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotaModalAbierto(false)}
                  aria-label="Cerrar"
                  className="cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                >
                  <IconX className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <div>
                  <label className="text-[12px] font-semibold text-gray-600">Tipo</label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TIPOS_NOTA.map((t) => (
                      <button
                        key={t.valor}
                        type="button"
                        onClick={() => setNotaTipo(t.valor)}
                        className={`cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                          notaTipo === t.valor
                            ? 'bg-brand text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {t.etiqueta}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-gray-600">Detalle</label>
                  <textarea
                    autoFocus
                    rows={4}
                    value={notaTexto}
                    onChange={(e) => setNotaTexto(e.target.value)}
                    placeholder="Escribe el detalle de la interacción..."
                    className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-[13px] text-gray-800 placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNotaModalAbierto(false)}
                  disabled={guardandoNota}
                  className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void guardarNota()}
                  disabled={guardandoNota || !notaTexto.trim()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {guardandoNota && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {guardandoNota ? 'Guardando…' : 'Guardar nota'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function DatoFicha({
  Icon,
  label,
  valor,
}: {
  Icon: typeof IconBuilding
  label: string
  valor: string
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
      <div className="flex items-center gap-1.5 text-gray-400">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-[10px] font-semibold tracking-wider uppercase">{label}</span>
      </div>
      <p className="mt-1.5 truncate text-[12.5px] font-semibold text-gray-800" title={valor}>
        {valor}
      </p>
    </div>
  )
}

function Estadistica({
  Icon,
  label,
  valor,
  color,
}: {
  Icon: typeof IconBuilding
  label: string
  valor: string
  color: string
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
      <div className="flex items-center gap-1.5">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${color}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">{label}</span>
      </div>
      <p className="mt-2 text-[14px] leading-tight font-bold break-words text-gray-900">{valor}</p>
    </div>
  )
}

const ESTADOS_CHIP: Record<string, string> = {
  PENDIENTE: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  PENDIENTE_PAGO: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  ENVIADA: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  CONFIRMADA: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  PAGADA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  ACEPTADA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  CULMINADA: 'bg-teal-50 text-teal-700 ring-teal-600/15',
  ANULADA: 'bg-red-50 text-red-700 ring-red-600/15',
  RECHAZADA: 'bg-red-50 text-red-700 ring-red-600/15',
  VENCIDA: 'bg-gray-100 text-gray-600 ring-gray-400/15',
}

function etiquetaEstado(estado: string) {
  const limpio = estado.split('_').join(' ').toLowerCase()
  return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

function ChipEstado({ estado }: { estado: string }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold tracking-wide uppercase ring-1 ring-inset ${
        ESTADOS_CHIP[estado] ?? 'bg-gray-100 text-gray-600 ring-gray-400/15'
      }`}
    >
      {etiquetaEstado(estado)}
    </span>
  )
}
