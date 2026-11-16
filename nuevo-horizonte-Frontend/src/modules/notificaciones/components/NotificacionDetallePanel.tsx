import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  IconCheckCircle,
  IconChevronRight,
  IconClock,
  IconExpand,
  IconInfo,
  IconMail,
  IconMinimize,
  IconTrash,
  IconUsers,
  IconX,
} from '@/components/icons'
import { formatDate } from '@/utils/format'
import type { Notificacion } from '../types'
import { estiloTipo, nombreModulo, tiempoRelativo } from '../utils/formato'
import type { IconoTipo } from '../utils/formato'
import { accionModulo, datosClave } from '../utils/resumen'

interface Props {
  notificacion: Notificacion
  onClose: () => void
  /** Marca la notificacion como leida; el padre actualiza su estado. */
  onMarcarLeida?: (notificacion: Notificacion) => void | Promise<void>
  /** Vuelve a marcar la notificacion como no leida. */
  onMarcarNoLeida?: (notificacion: Notificacion) => void | Promise<void>
  onEliminar?: (notificacion: Notificacion) => void | Promise<void>
  /** Navega al modulo relacionado. Si no se pasa, usa la ruta contextual. */
  onIrAlModulo?: (notificacion: Notificacion) => void
  /**
   * `drawer`: modal flotante sobre la pagina (comportamiento histórico del
   * modal de notificaciones). `panel`: columna sticky dentro de la vista
   * maestro-detalle, sin bloquear scroll ni robar el foco.
   */
  variant?: 'drawer' | 'panel'
  className?: string
}

export default function NotificacionDetallePanel({
  notificacion,
  onClose,
  onMarcarLeida,
  onMarcarNoLeida,
  onEliminar,
  onIrAlModulo,
  variant = 'drawer',
  className = '',
}: Props) {
  const esDrawer = variant === 'drawer'
  const estilo = estiloTipo(notificacion.tipo)
  const modulo = nombreModulo(notificacion.enlace)
  const accion = accionModulo(notificacion)
  const tituloId = useId()
  const cerrarRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const [ocupado, setOcupado] = useState(false)
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false)
  const [pantallaCompleta, setPantallaCompleta] = useState(false)
  const navegar = useNavigate()

  // Mantiene fresca la referencia sin re-ejecutar el bloqueo de scroll ni el
  // enfoque del boton cerrar en cada render del padre.
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Al cambiar de notificacion se descartan la confirmacion y la vista ampliada.
  useEffect(() => {
    setConfirmandoEliminar(false)
    setPantallaCompleta(false)
  }, [notificacion.id])

  const bloqueaScroll = esDrawer || pantallaCompleta

  // El drawer y el modal ampliado bloquean el scroll de la pagina; el panel
  // convive con la vista maestro-detalle y no debe interrumpirla.
  useEffect(() => {
    if (!bloqueaScroll) return
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    cerrarRef.current?.focus()

    function alPresionarTecla(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      // Escape primero contrae la vista ampliada; un segundo Escape cierra.
      if (pantallaCompleta) setPantallaCompleta(false)
      else onCloseRef.current()
    }
    window.addEventListener('keydown', alPresionarTecla)

    return () => {
      document.body.style.overflow = overflowAnterior
      window.removeEventListener('keydown', alPresionarTecla)
    }
  }, [bloqueaScroll, pantallaCompleta])

  async function ejecutar(accion?: (n: Notificacion) => void | Promise<void>) {
    if (!accion || ocupado) return
    setOcupado(true)
    try {
      await accion(notificacion)
    } finally {
      setOcupado(false)
    }
  }

  function irAlModulo() {
    if (onIrAlModulo) {
      onIrAlModulo(notificacion)
      return
    }
    if (accion) navegar(accion.ruta)
  }

  const detalle = notificacion.detalle?.trim()
  const mostrarDetalle = Boolean(detalle) && detalle !== notificacion.mensaje
  const claves = datosClave(notificacion)

  const encabezado = (
    <header
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br px-5 pt-5 pb-7 text-white sm:px-6 sm:pt-6 ${estilo.gradiente}`}
    >
      {/* Formas decorativas del encabezado corporativo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-white/10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-24 -bottom-24 h-48 w-48 rounded-full bg-white/5"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-14 h-36 w-36 rounded-full border border-white/10"
      />

      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase ring-1 ring-white/20 ring-inset">
          <estilo.Icon width={12} height={12} />
          Detalle de la notificación
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPantallaCompleta((valor) => !valor)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
            aria-label={pantallaCompleta ? 'Contraer detalle' : 'Ver en pantalla completa'}
            title={pantallaCompleta ? 'Contraer' : 'Pantalla completa'}
          >
            {pantallaCompleta ? <IconMinimize width={14} height={14} /> : <IconExpand width={14} height={14} />}
            <span className="hidden sm:inline">{pantallaCompleta ? 'Contraer' : 'Pantalla completa'}</span>
          </button>

          <button
            ref={cerrarRef}
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
            aria-label="Cerrar panel de detalle"
            title="Cerrar"
          >
            <IconX />
          </button>
        </div>
      </div>

      <div className="relative mt-5 flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-lg ring-1 ring-white/30 ring-inset sm:h-16 sm:w-16">
          <estilo.Icon width={28} height={28} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ring-1 ring-white/20 ring-inset">
              {estilo.etiqueta}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ${
                notificacion.leida ? 'bg-white/20 text-white' : 'bg-white text-gray-900 shadow-sm'
              }`}
            >
              {notificacion.leida ? 'Leída' : 'Nueva'}
            </span>
            {modulo && (
              <span className="rounded-full border border-white/25 px-2.5 py-1 text-[10px] font-medium text-white/85">
                {modulo}
              </span>
            )}
          </div>
          <h2 id={tituloId} className="mt-3 text-[19px] leading-snug font-semibold tracking-tight sm:text-[20px]">
            {notificacion.titulo}
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/75">{estilo.descripcion}</p>
        </div>
      </div>
    </header>
  )

  const bloqueDescripcion = (
    <section className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm sm:p-6">
      <TituloSeccion Icon={IconInfo} color={estilo.text}>
        Descripción
      </TituloSeccion>
      <p className="mt-3 text-[14.5px] leading-relaxed whitespace-pre-line text-gray-700">
        {notificacion.mensaje}
      </p>
    </section>
  )

  const bloqueDetalle = mostrarDetalle ? (
    <section className={`rounded-2xl border p-5 shadow-sm ring-1 ring-inset sm:p-6 ${estilo.bg} ${estilo.ring}`}>
      <TituloSeccion Icon={estilo.Icon} color={estilo.text}>
        Detalle del cambio
      </TituloSeccion>
      <p className="mt-3 text-[13.5px] leading-relaxed whitespace-pre-line text-gray-700">{detalle}</p>
    </section>
  ) : null

  const bloqueDatos = (dosColumnas: boolean) => (
    <section className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TituloSeccion Icon={estilo.Icon} color={estilo.text}>
          Datos clave
        </TituloSeccion>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${estilo.bg} ${estilo.text}`}
        >
          <estilo.Icon width={11} height={11} />
          {estilo.etiqueta}
        </span>
      </div>
      <dl className={`mt-4 grid grid-cols-1 gap-2.5 ${dosColumnas ? 'sm:grid-cols-2' : ''}`}>
        {claves.map((dato) => (
          <div
            key={dato.etiqueta}
            className="rounded-xl border border-gray-100 bg-gray-50/80 px-3.5 py-3 shadow-sm"
          >
            <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">{dato.etiqueta}</dt>
            <dd className="mt-1 text-[13.5px] leading-snug font-semibold break-words text-gray-800">
              {dato.valor}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )

  const bloqueInfo = (dosColumnas: boolean) => (
    <section className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm sm:p-6">
      <TituloSeccion Icon={IconClock} color={estilo.text}>
        Información del aviso
      </TituloSeccion>
      <dl
        className={`mt-4 grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-gray-50/70 p-4 ${dosColumnas ? 'sm:grid-cols-2' : ''}`}
      >
        <Dato Icon={IconUsers} etiqueta="Generado por">
          {notificacion.actorNombre || 'Sistema (automático)'}
        </Dato>
        <Dato Icon={IconClock} etiqueta="Fecha y hora exacta">
          {formatDate(notificacion.fechaCreacion)}
          <span className="ml-1 font-normal text-gray-400">· {tiempoRelativo(notificacion.fechaCreacion)}</span>
        </Dato>
        <Dato Icon={IconCheckCircle} etiqueta="Estado de lectura">
          {notificacion.leida ? 'Leída' : 'Sin leer'}
          {notificacion.leida && notificacion.fechaLeida && (
            <span className="ml-1 font-normal text-gray-400">· {formatDate(notificacion.fechaLeida)}</span>
          )}
        </Dato>
        <Dato Icon={IconInfo} etiqueta="Módulo relacionado">
          {modulo ?? 'Sin módulo asociado'}
        </Dato>
      </dl>
    </section>
  )

  const botonesAccion = (
    <>
      {accion && (
        <button
          type="button"
          onClick={irAlModulo}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2.5 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          {accion.etiqueta}
          <IconChevronRight width={15} height={15} />
        </button>
      )}

      {notificacion.leida
        ? onMarcarNoLeida && (
            <button
              type="button"
              onClick={() => void ejecutar(onMarcarNoLeida)}
              disabled={ocupado}
              className={botonSecundario}
            >
              <IconMail width={14} height={14} />
              Marcar como no leída
            </button>
          )
        : onMarcarLeida && (
            <button
              type="button"
              onClick={() => void ejecutar(onMarcarLeida)}
              disabled={ocupado}
              className={botonSecundario}
            >
              <IconCheckCircle width={14} height={14} />
              Marcar como leída
            </button>
          )}

      {onEliminar && (
        <button
          type="button"
          onClick={() => setConfirmandoEliminar(true)}
          disabled={ocupado}
          className="col-span-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-[12px] font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 md:col-span-1"
        >
          <IconTrash width={14} height={14} />
          Eliminar notificación
        </button>
      )}
    </>
  )

  const confirmacionEliminar = (
    <div className="rounded-xl border border-red-200 bg-red-50 p-3">
      <p className="text-[12px] font-semibold text-red-800">¿Eliminar esta notificación?</p>
      <p className="mt-0.5 text-[11px] leading-snug text-red-700/80">Esta acción no se puede deshacer.</p>
      <div className="mt-2.5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setConfirmandoEliminar(false)}
          disabled={ocupado}
          className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-[11.5px] font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => void ejecutar(onEliminar)}
          disabled={ocupado}
          className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {ocupado ? 'Eliminando…' : 'Sí, eliminar'}
        </button>
      </div>
    </div>
  )

  const cuerpoPanel = (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-5">
        {bloqueDescripcion}
        {bloqueDetalle}
        {bloqueDatos(false)}
        {bloqueInfo(false)}
      </div>
    </div>
  )

  const piePanel = (
    <footer className="shrink-0 border-t border-gray-100 bg-white px-5 py-4 sm:px-6">
      {confirmandoEliminar ? (
        confirmacionEliminar
      ) : (
        <div className="flex flex-col gap-2">{botonesAccion}</div>
      )}
    </footer>
  )

  const panel = (
    <aside
      role="complementary"
      aria-labelledby={tituloId}
      className={`sticky top-48 max-h-[calc(100vh-13rem)] flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm ${className}`}
    >
      {encabezado}
      {cuerpoPanel}
      {piePanel}
    </aside>
  )

  /**
   * Vista ampliada: una barra lateral estrecha con el resumen y las acciones,
   * y el contenido en una columna central amplia. Asi los botones no restan
   * espacio a la informacion y nada queda comprimido.
   */
  const cuerpoCompleto = (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col gap-3 border-b border-gray-100 bg-gray-50/70 p-4 md:w-60 md:overflow-y-auto md:border-b-0 md:border-r md:p-5">
        <div className="hidden rounded-xl border border-gray-200/70 bg-white p-4 shadow-sm md:block">
          <p className="text-[10px] font-semibold tracking-[0.08em] text-gray-400 uppercase">Resumen</p>
          <dl className="mt-3 flex flex-col gap-3 text-[12px]">
            <div>
              <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Tipo</dt>
              <dd className="mt-0.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${estilo.bg} ${estilo.text}`}
                >
                  <estilo.Icon width={10} height={10} />
                  {estilo.etiqueta}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Estado</dt>
              <dd className="mt-0.5 font-semibold text-gray-800">{notificacion.leida ? 'Leída' : 'Sin leer'}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Módulo</dt>
              <dd className="mt-0.5 font-semibold break-words text-gray-800">{modulo ?? 'Sin módulo'}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Generado por</dt>
              <dd className="mt-0.5 font-semibold break-words text-gray-800">
                {notificacion.actorNombre || 'Sistema'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Fecha</dt>
              <dd className="mt-0.5 font-semibold text-gray-800">{formatDate(notificacion.fechaCreacion)}</dd>
            </div>
          </dl>
        </div>

        {confirmandoEliminar ? (
          confirmacionEliminar
        ) : (
          <div className="grid grid-cols-2 gap-2 md:flex md:flex-col">{botonesAccion}</div>
        )}

        <p className="mt-auto hidden text-[10.5px] leading-relaxed text-gray-400 md:block">
          Este aviso se marca como leído automáticamente al abrirlo.
        </p>
      </aside>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 sm:gap-6">
          {bloqueDescripcion}
          {bloqueDetalle}
          {bloqueDatos(true)}
          {bloqueInfo(true)}
        </div>
      </div>
    </div>
  )

  if (pantallaCompleta) {
    return (
      <div
        className="fixed inset-0 z-[120] flex items-center justify-center bg-gray-900/60 p-3 backdrop-blur-sm sm:p-6"
        onClick={() => setPantallaCompleta(false)}
        role="presentation"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={tituloId}
          className="animate-modal-pop flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10"
          onClick={(event) => event.stopPropagation()}
        >
          {encabezado}
          {cuerpoCompleto}
        </div>
      </div>
    )
  }

  if (!esDrawer) return panel

  return (
    <div
      className={`fixed inset-0 z-[100] flex justify-end bg-gray-900/45 backdrop-blur-[1px] ${className}`}
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="animate-panel-in flex h-full w-[760px] max-w-full flex-col bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {encabezado}
        {cuerpoPanel}
        {piePanel}
      </aside>
    </div>
  )
}

const botonSecundario =
  'inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[12px] font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50'

function TituloSeccion({
  Icon,
  color,
  children,
}: {
  Icon: IconoTipo
  color: string
  children: ReactNode
}) {
  return (
    <h3 className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase ${color}`}>
      <Icon width={13} height={13} />
      {children}
    </h3>
  )
}

function Dato({
  Icon,
  etiqueta,
  children,
}: {
  Icon: IconoTipo
  etiqueta: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-400 ring-1 ring-gray-200">
        <Icon width={15} height={15} />
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">{etiqueta}</dt>
        <dd className="text-[13px] leading-snug font-medium break-words text-gray-800">{children}</dd>
      </div>
    </div>
  )
}
