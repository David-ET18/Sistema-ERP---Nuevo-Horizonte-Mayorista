import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import type { Destino, PaqueteOpcion, PaquetePayload, PaqueteVuelo } from '../types'
import {
  actualizarPaquete,
  crearPaquete,
  detallePaquete,
  listarAerolineasSugeridas,
  listarCategorias,
  listarDestinos,
  listarMonedas,
  listarOpcionesIncluye,
} from '../services/paqueteService'
import { extractErrorMessage } from '@/api/http'
import PageHeader from '@/components/PageHeader'
import {
  IconBriefcase,
  IconCheckCircle,
  IconHandshake,
  IconInfo,
  IconMoney,
  IconPlus,
  IconSave,
  IconSend,
  IconTrash,
  IconX,
} from '@/components/icons'
import { useToastStore } from '@/store/toastStore'
import { soloTexto } from '@/utils/validacion'

const VUELO_VACIO: PaqueteVuelo = {
  aerolinea: '',
  origen: '',
  destino: '',
  fechaSalida: '',
  fechaLlegada: '',
}

const OPCION_VACIA: PaqueteOpcion = {
  hotelServicio: '',
  fechaDesde: '',
  fechaHasta: '',
  incluye: '',
  precioSimple: 0,
  precioDoble: 0,
  precioTriple: 0,
  precioNino: 0,
}

const CATEGORIAS_SUGERIDAS = ['Nacional', 'Internacional', 'Aéreo', 'Terrestre', 'Crucero', 'Premium']

const PRECIOS = [
  { campo: 'precioSimple', etiqueta: 'Simple' },
  { campo: 'precioDoble', etiqueta: 'Doble' },
  { campo: 'precioTriple', etiqueta: 'Triple' },
  { campo: 'precioNino', etiqueta: 'Niño' },
] as const

export default function PaqueteFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const editando = Boolean(id)

  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [destinoId, setDestinoId] = useState('')
  const [fechaInicioViaje, setFechaInicioViaje] = useState('')
  const [fechaFinViaje, setFechaFinViaje] = useState('')
  const [fechaCierreVenta, setFechaCierreVenta] = useState('')
  const [categoria, setCategoria] = useState('')
  const [moneda, setMoneda] = useState('PEN')
  const [precioDesde, setPrecioDesde] = useState('')
  const [duracionTexto, setDuracionTexto] = useState('')
  const [destacado, setDestacado] = useState(false)
  const [aliados, setAliados] = useState<string[]>([])
  const [vuelos, setVuelos] = useState<PaqueteVuelo[]>([])
  const [opciones, setOpciones] = useState<PaqueteOpcion[]>([])

  const [destinos, setDestinos] = useState<Destino[]>([])
  const [categorias, setCategorias] = useState<string[]>([])
  const [monedas, setMonedas] = useState<string[]>(['PEN', 'USD', 'EUR'])
  const [opcionesIncluye, setOpcionesIncluye] = useState<string[]>([])
  const [aerolineasSugeridas, setAerolineasSugeridas] = useState<string[]>([])

  const [cargando, setCargando] = useState(editando)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toast = useToastStore((s) => s.show)

  useEffect(() => {
    listarDestinos().then(setDestinos).catch(() => undefined)
    listarCategorias().then(setCategorias).catch(() => undefined)
    listarMonedas().then(setMonedas).catch(() => undefined)
    listarOpcionesIncluye().then(setOpcionesIncluye).catch(() => undefined)
    listarAerolineasSugeridas().then(setAerolineasSugeridas).catch(() => undefined)
  }, [])

  useEffect(() => {
    if (!id) return
    setCargando(true)
    detallePaquete(Number(id))
      .then((p) => {
        setNombre(p.nombre)
        setDescripcion(p.descripcion ?? '')
        setDestinoId(p.destinoId ? String(p.destinoId) : '')
        setFechaInicioViaje(p.fechaInicioViaje ?? '')
        setFechaFinViaje(p.fechaFinViaje ?? '')
        setFechaCierreVenta(p.fechaCierreVenta ?? '')
        setCategoria(p.categoria ?? '')
        setMoneda(p.moneda ?? 'PEN')
        setPrecioDesde(p.precioDesde != null ? String(p.precioDesde) : '')
        setDuracionTexto(p.duracionTexto ?? '')
        setDestacado(p.destacado)
        setAliados(p.aliados ?? [])
        setVuelos(p.vuelos ?? [])
        setOpciones(p.opciones ?? [])
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setCargando(false))
  }, [id])

  function toggleAliado(nombreAerolinea: string) {
    setAliados((prev) =>
      prev.includes(nombreAerolinea) ? prev.filter((a) => a !== nombreAerolinea) : [...prev, nombreAerolinea],
    )
  }

  function agregarVuelo() {
    setVuelos((prev) => [...prev, { ...VUELO_VACIO }])
  }

  function actualizarVuelo<K extends keyof PaqueteVuelo>(index: number, campo: K, valor: PaqueteVuelo[K]) {
    setVuelos((prev) => prev.map((v, i) => (i === index ? { ...v, [campo]: valor } : v)))
  }

  function quitarVuelo(index: number) {
    setVuelos((prev) => prev.filter((_, i) => i !== index))
  }

  function agregarOpcion() {
    setOpciones((prev) => [...prev, { ...OPCION_VACIA }])
  }

  function actualizarOpcion<K extends keyof PaqueteOpcion>(index: number, campo: K, valor: PaqueteOpcion[K]) {
    setOpciones((prev) => prev.map((o, i) => (i === index ? { ...o, [campo]: valor } : o)))
  }

  function quitarOpcion(index: number) {
    setOpciones((prev) => prev.filter((_, i) => i !== index))
  }

  function validar(): string | null {
    if (!nombre.trim()) return 'El nombre del paquete es obligatorio.'
    if (!destinoId) return 'Selecciona el destino del paquete.'
    if (fechaInicioViaje && fechaFinViaje && fechaFinViaje < fechaInicioViaje) {
      return 'La fecha de fin de viaje no puede ser anterior a la fecha de inicio.'
    }
    return null
  }

  async function guardar(estado: 'BORRADOR' | 'ACTIVO') {
    const problema = validar()
    if (problema) {
      setError(problema)
      return
    }

    setGuardando(true)
    setError(null)
    try {
      const payload: PaquetePayload = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        destinoId: Number(destinoId),
        fechaInicioViaje: fechaInicioViaje || null,
        fechaFinViaje: fechaFinViaje || null,
        fechaCierreVenta: fechaCierreVenta || null,
        categoria: categoria || null,
        moneda,
        precioDesde: precioDesde ? Number(precioDesde) : null,
        duracionTexto: duracionTexto.trim() || null,
        destacado,
        estado,
        aliados,
        vuelos,
        opciones,
      }

      if (editando && id) {
        await actualizarPaquete(Number(id), payload)
      } else {
        await crearPaquete(payload)
      }
      toast(
        editando
          ? `Paquete "${nombre.trim()}" actualizado correctamente`
          : `Paquete "${nombre.trim()}" creado correctamente (${estado === 'BORRADOR' ? 'borrador' : 'activo'})`,
        'success',
      )
      navigate('/paquetes')
    } catch (err) {
      setError(extractErrorMessage(err))
      toast('No se pudo guardar el paquete', 'error')
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) {
    return (
      <section className="flex flex-col gap-4">
        <PageHeader
          icon={<IconBriefcase className="h-5 w-5" />}
          title="Editar producto turístico"
          description="Cargando la información del paquete…"
          breadcrumb={[
            { label: 'Inicio', to: '/' },
            { label: 'Paquetes', to: '/paquetes' },
            { label: 'Editar' },
          ]}
        />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-72 animate-pulse rounded-2xl border border-gray-200/70 bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-gray-200/70 bg-white" />
        </div>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        icon={<IconBriefcase className="h-5 w-5" />}
        title={editando ? 'Editar producto turístico' : 'Nuevo producto turístico'}
        description="Define la información comercial, el itinerario y las tarifas del paquete que verán las agencias."
        breadcrumb={[
          { label: 'Inicio', to: '/' },
          { label: 'Paquetes', to: '/paquetes' },
          { label: editando ? 'Editar' : 'Nuevo' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => guardar('BORRADOR')}
              disabled={guardando}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[12.5px] font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconSave width={15} height={15} /> Guardar borrador
            </button>
            <button
              type="button"
              onClick={() => guardar('ACTIVO')}
              disabled={guardando}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              <IconSend width={15} height={15} /> {guardando ? 'Guardando…' : 'Publicar'}
            </button>
          </div>
        }
      />

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700"
        >
          <IconInfo className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* ---- Columna principal ---- */}
        <div className="flex min-w-0 flex-col gap-5">
          <Seccion
            icono={<IconInfo className="h-5 w-5" />}
            titulo="Información general"
            descripcion="Datos que identifican el paquete en el catálogo y en la vitrina comercial."
          >
            <Campo label="Nombre del paquete" obligatorio ayuda="Es el título que verán las agencias en el catálogo.">
              <input
                type="text"
                className={inputClase}
                value={nombre}
                onChange={(e) => setNombre(soloTexto(e.target.value))}
                placeholder="Ej: Maravillas de Europa 15 días"
              />
            </Campo>

            <Campo
              label="Descripción comercial"
              ayuda="Resumen breve y atractivo que aparece en la tarjeta del paquete."
            >
              <textarea
                className={`${inputClase} min-h-[96px] resize-y`}
                value={descripcion}
                onChange={(e) => setDescripcion(soloTexto(e.target.value))}
                placeholder="Ej: Recorre las ciudades más emblemáticas de Europa con guías locales y alojamiento incluido."
              />
            </Campo>

            <Campo label="Destino principal" obligatorio ayuda="Ciudad, región o país donde se desarrolla el viaje.">
              <select className={inputClase} value={destinoId} onChange={(e) => setDestinoId(e.target.value)}>
                <option value="">Seleccionar destino</option>
                {destinos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nombre} ({d.pais})
                  </option>
                ))}
              </select>
            </Campo>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Campo label="Inicio del viaje" ayuda="Fecha de salida.">
                <input
                  type="date"
                  className={inputClase}
                  value={fechaInicioViaje}
                  onChange={(e) => setFechaInicioViaje(e.target.value)}
                />
              </Campo>
              <Campo label="Fin del viaje" ayuda="Fecha de regreso.">
                <input
                  type="date"
                  className={inputClase}
                  value={fechaFinViaje}
                  onChange={(e) => setFechaFinViaje(e.target.value)}
                />
              </Campo>
              <Campo label="Cierre de venta" ayuda="Última fecha en que se puede vender.">
                <input
                  type="date"
                  className={inputClase}
                  value={fechaCierreVenta}
                  onChange={(e) => setFechaCierreVenta(e.target.value)}
                />
              </Campo>
            </div>
          </Seccion>

          <Seccion
            icono={<IconSend className="h-5 w-5" />}
            titulo="Itinerario de vuelos"
            descripcion="Registra cada tramo aéreo incluido. Si el paquete no incluye vuelos, puedes dejarlo vacío."
            accion={
              <button type="button" onClick={agregarVuelo} className={botonSeccion}>
                <IconPlus width={15} height={15} /> Agregar vuelo
              </button>
            }
          >
            {vuelos.length === 0 ? (
              <EstadoVacio
                titulo="Sin vuelos registrados"
                texto="Agrega los tramos del itinerario si el paquete incluye transporte aéreo."
              />
            ) : (
              vuelos.map((v, i) => (
                <div key={i} className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-gray-700">
                      <IconSend width={14} height={14} className="text-brand" />
                      Vuelo {i + 1}
                    </span>
                    <button type="button" onClick={() => quitarVuelo(i)} className={botonQuitar}>
                      <IconTrash width={13} height={13} /> Quitar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <Campo label="Aerolínea">
                      <input
                        type="text"
                        className={inputClase}
                        value={v.aerolinea}
                        onChange={(e) => actualizarVuelo(i, 'aerolinea', soloTexto(e.target.value))}
                        placeholder="Ej: LATAM"
                      />
                    </Campo>
                    <Campo label="Origen">
                      <input
                        type="text"
                        className={inputClase}
                        value={v.origen}
                        onChange={(e) => actualizarVuelo(i, 'origen', soloTexto(e.target.value))}
                        placeholder="Ej: Lima"
                      />
                    </Campo>
                    <Campo label="Destino">
                      <input
                        type="text"
                        className={inputClase}
                        value={v.destino}
                        onChange={(e) => actualizarVuelo(i, 'destino', soloTexto(e.target.value))}
                        placeholder="Ej: Cusco"
                      />
                    </Campo>
                    <Campo label="Salida">
                      <input
                        type="datetime-local"
                        className={inputClase}
                        value={v.fechaSalida}
                        onChange={(e) => actualizarVuelo(i, 'fechaSalida', e.target.value)}
                      />
                    </Campo>
                    <Campo label="Llegada">
                      <input
                        type="datetime-local"
                        className={inputClase}
                        value={v.fechaLlegada}
                        onChange={(e) => actualizarVuelo(i, 'fechaLlegada', e.target.value)}
                      />
                    </Campo>
                  </div>
                </div>
              ))
            )}
          </Seccion>

          <Seccion
            icono={<IconMoney className="h-5 w-5" />}
            titulo="Opciones y tarifas"
            descripcion="Cada opción agrupa un alojamiento o servicio con sus precios según la ocupación."
            accion={
              <button type="button" onClick={agregarOpcion} className={botonSeccion}>
                <IconPlus width={15} height={15} /> Agregar opción
              </button>
            }
          >
            {opciones.length === 0 ? (
              <EstadoVacio
                titulo="Sin opciones registradas"
                texto="Agrega al menos una opción con hotel o servicio y sus precios por ocupación."
              />
            ) : (
              opciones.map((o, i) => (
                <div key={i} className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-gray-700">
                      <IconMoney width={14} height={14} className="text-brand" />
                      Opción {i + 1}
                    </span>
                    <button type="button" onClick={() => quitarOpcion(i)} className={botonQuitar}>
                      <IconTrash width={13} height={13} /> Quitar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Campo label="Hotel o servicio" ayuda="Alojamiento o servicio que incluye esta opción.">
                      <input
                        type="text"
                        className={inputClase}
                        value={o.hotelServicio}
                        onChange={(e) => actualizarOpcion(i, 'hotelServicio', soloTexto(e.target.value))}
                        placeholder="Ej: Hotel Paracas Resort"
                      />
                    </Campo>
                    <Campo label="Incluye" ayuda="Plan o régimen del servicio.">
                      <select
                        className={inputClase}
                        value={o.incluye}
                        onChange={(e) => actualizarOpcion(i, 'incluye', e.target.value)}
                      >
                        <option value="">Seleccionar plan</option>
                        {opcionesIncluye.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                    </Campo>
                    <Campo label="Vigencia desde">
                      <input
                        type="date"
                        className={inputClase}
                        value={o.fechaDesde}
                        onChange={(e) => actualizarOpcion(i, 'fechaDesde', e.target.value)}
                      />
                    </Campo>
                    <Campo label="Vigencia hasta">
                      <input
                        type="date"
                        className={inputClase}
                        value={o.fechaHasta}
                        onChange={(e) => actualizarOpcion(i, 'fechaHasta', e.target.value)}
                      />
                    </Campo>
                  </div>

                  <div className="mt-4 rounded-lg border border-gray-200 bg-white p-3.5">
                    <p className="mb-3 text-[11px] font-semibold tracking-[0.08em] text-gray-500 uppercase">
                      Precio por persona según ocupación
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {PRECIOS.map(({ campo, etiqueta }) => (
                        <Campo key={campo} label={etiqueta}>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            className={inputClase}
                            value={o[campo]}
                            onChange={(e) => actualizarOpcion(i, campo, Number(e.target.value))}
                            placeholder="0.00"
                          />
                        </Campo>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </Seccion>
        </div>

        {/* ---- Columna lateral ---- */}
        <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-44 lg:self-start">
          <SeccionLight
            icono={<IconCheckCircle className="h-5 w-5" />}
            titulo="Publicación"
            descripcion="Decide cómo guardar el paquete antes de salir de esta pantalla."
          >
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => guardar('ACTIVO')}
                disabled={guardando}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                <IconSend width={16} height={16} />
                {guardando ? 'Guardando…' : editando ? 'Guardar y publicar' : 'Publicar paquete'}
              </button>
              <button
                type="button"
                onClick={() => guardar('BORRADOR')}
                disabled={guardando}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <IconSave width={16} height={16} /> Guardar como borrador
              </button>
              <button
                type="button"
                onClick={() => navigate('/paquetes')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <IconX width={14} height={14} /> Cancelar y volver
              </button>
            </div>
            <p className="rounded-lg bg-gray-50 px-3 py-2 text-[11.5px] leading-relaxed text-gray-500">
              El borrador no se muestra a las agencias. Al publicar, el paquete queda activo en el catálogo.
            </p>
          </SeccionLight>

          <SeccionLight
            icono={<IconBriefcase className="h-5 w-5" />}
            titulo="Configuración comercial"
            descripcion="Ajustes de presentación y precio referencial."
          >
            <Campo label="Categoría" ayuda="Agrupa el paquete en el catálogo.">
              <select className={inputClase} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Sin categoría</option>
                {[...new Set([...categorias, ...CATEGORIAS_SUGERIDAS])].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Campo>

            <div className="grid grid-cols-2 gap-3">
              <Campo label="Moneda">
                <select className={inputClase} value={moneda} onChange={(e) => setMoneda(e.target.value)}>
                  {monedas.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Precio desde" ayuda="Referencial.">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={inputClase}
                  value={precioDesde}
                  onChange={(e) => setPrecioDesde(e.target.value)}
                  placeholder="0.00"
                />
              </Campo>
            </div>

            <Campo label="Duración" ayuda="Texto visible en la tarjeta del paquete.">
              <input
                type="text"
                className={inputClase}
                value={duracionTexto}
                onChange={(e) => setDuracionTexto(e.target.value)}
                placeholder="Ej: 5 días / 4 noches"
              />
            </Campo>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-gray-700">Destacar en inicio</p>
                <p className="text-[11px] text-gray-400">Muestra el paquete en la sección de destacados.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={destacado}
                aria-label="Destacar en inicio"
                onClick={() => setDestacado((v) => !v)}
                className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                  destacado ? 'bg-brand' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                    destacado ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          </SeccionLight>

          <SeccionLight
            icono={<IconHandshake className="h-5 w-5" />}
            titulo="Aerolíneas aliadas"
            descripcion="Selecciona las aerolíneas con las que se comercializa este paquete."
          >
            {aerolineasSugeridas.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 px-3 py-4 text-center text-[12px] text-gray-400">
                No hay aerolíneas configuradas.
              </p>
            ) : (
              <div className="flex max-h-56 flex-col gap-1 overflow-y-auto pr-1">
                {aerolineasSugeridas.map((aerolinea) => (
                  <label
                    key={aerolinea}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] text-gray-700 transition hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 cursor-pointer accent-[var(--color-brand)]"
                      checked={aliados.includes(aerolinea)}
                      onChange={() => toggleAliado(aerolinea)}
                    />
                    {aerolinea}
                  </label>
                ))}
              </div>
            )}
          </SeccionLight>
        </div>
      </div>
    </section>
  )
}

const inputClase =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 shadow-sm transition focus:border-brand focus:ring-2 focus:ring-brand/25 focus:outline-none'

const botonSeccion =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[12.5px] font-semibold text-gray-700 transition hover:bg-gray-50'

const botonQuitar =
  'inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-gray-400 transition hover:bg-red-50 hover:text-red-600'

function Seccion({
  icono,
  titulo,
  descripcion,
  accion,
  children,
}: {
  icono: ReactNode
  titulo: string
  descripcion?: string
  accion?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm sm:p-6">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            {icono}
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-gray-900">{titulo}</h2>
            {descripcion && <p className="mt-0.5 text-[12.5px] leading-relaxed text-gray-500">{descripcion}</p>}
          </div>
        </div>
        {accion}
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

/** Tarjeta compacta para la columna lateral. */
function SeccionLight({
  icono,
  titulo,
  descripcion,
  children,
}: {
  icono: ReactNode
  titulo: string
  descripcion?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm">
      <header className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          {icono}
        </span>
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold text-gray-900">{titulo}</h2>
          {descripcion && <p className="mt-0.5 text-[12px] leading-relaxed text-gray-500">{descripcion}</p>}
        </div>
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

function Campo({
  label,
  obligatorio,
  ayuda,
  children,
}: {
  label: string
  obligatorio?: boolean
  ayuda?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12.5px] font-semibold text-gray-700">
        {label}
        {obligatorio && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {ayuda && <span className="text-[11.5px] leading-snug text-gray-400">{ayuda}</span>}
    </label>
  )
}

function EstadoVacio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-4 py-8 text-center">
      <p className="text-[13px] font-semibold text-gray-600">{titulo}</p>
      <p className="max-w-sm text-[12px] leading-relaxed text-gray-400">{texto}</p>
    </div>
  )
}
