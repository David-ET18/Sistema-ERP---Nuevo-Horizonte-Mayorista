import type { Notificacion } from '../types'

/**
 * Tipo de cambio que representa una notificación. El backend lo envía en
 * `accion` dentro del enlace; cuando un aviso antiguo no lo trae se deduce del
 * título y del detalle.
 */
export type AccionCambio = 'CREADO' | 'ACTUALIZADO' | 'ELIMINADO' | 'NEGATIVO' | 'POSITIVO' | 'NEUTRO'

export interface ContextoCambio {
  /** Id del registro que debe resaltarse y abrirse. */
  id: number | null
  accion: AccionCambio
  tipo: string
  titulo: string
  mensaje: string
  detalle: string
  notifId: number | null
  /** Pestaña interna del módulo, por ejemplo `servicios` o `destinos`. */
  vista: string
  /** true cuando la URL trae contexto suficiente para mostrar el aviso. */
  activo: boolean
}

export interface ValoresCambio {
  antes: string | null
  despues: string | null
}

/** Cambio detectado en un campo concreto del registro. */
export interface CambioCampo {
  /** Etiqueta tal como la envía el backend ("Categoría", "Precio"...). */
  etiqueta: string
  antes: string | null
  despues: string | null
}

/** Estado visual que debe pintarse sobre una fila del detalle. */
export type ResaltadoCampo = 'creado' | 'actualizado' | 'eliminado'

const CLAVES_CONTEXTO = ['destacar', 'accion', 'aviso', 'mensaje', 'detalle', 'tipo', 'notifId', 'vista'] as const

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
}

/** Convierte el texto libre de la notificación en una acción conocida. */
export function normalizarAccion(valor: string | null | undefined): AccionCambio {
  if (!valor) return 'NEUTRO'
  const texto = normalizar(valor)

  if (/\b(CREAD|NUEV|REGISTR|ALT)/.test(texto)) return 'CREADO'
  if (/\b(ACTUALIZ|EDITAD|MODIFIC|CAMBI)/.test(texto)) return 'ACTUALIZADO'
  if (/\b(ELIMIN|BORR|QUIT|ANUL|DESACTIV|VENC|RECHAZ|NEGATIV|FALT|AGOT)/.test(texto)) {
    return 'NEGATIVO'
  }
  if (/\b(REACTIV|ACTIV|POSITIV|RESTAUR|HABILIT)/.test(texto)) return 'POSITIVO'

  return 'NEUTRO'
}

/** Deduce la acción a partir del título/mensaje de una notificación. */
export function accionDesdeNotificacion(notificacion: Notificacion): AccionCambio {
  const titulo = normalizar(notificacion.titulo)
  const directa = normalizarAccion(titulo)
  if (directa !== 'NEUTRO') return directa

  return normalizarAccion(`${notificacion.mensaje} ${notificacion.detalle ?? ''}`)
}

export function esAccionNegativa(accion: AccionCambio): boolean {
  return accion === 'ELIMINADO' || accion === 'NEGATIVO'
}

/** Lee el contexto de cambio que viaja en la URL del módulo. */
export function leerContextoCambio(params: URLSearchParams): ContextoCambio {
  const idTexto = params.get('destacar')
  const id = idTexto && /^\d+$/.test(idTexto) ? Number(idTexto) : null
  const notifTexto = params.get('notifId')
  const notifId = notifTexto && /^\d+$/.test(notifTexto) ? Number(notifTexto) : null

  const titulo = params.get('aviso') ?? ''
  const mensaje = params.get('mensaje') ?? ''
  const detalle = params.get('detalle') ?? ''
  const accionUrl = normalizarAccion(params.get('accion'))
  const accion = accionUrl !== 'NEUTRO' ? accionUrl : normalizarAccion(`${titulo} ${detalle}`)

  return {
    id,
    accion,
    tipo: params.get('tipo') ?? '',
    titulo,
    mensaje,
    detalle,
    notifId,
    vista: params.get('vista') ?? '',
    activo: Boolean(id) || Boolean(titulo) || Boolean(detalle) || Boolean(mensaje),
  }
}

/**
 * Añade a la ruta del módulo el contexto del aviso para que la página pueda
 * resaltar el registro exacto y explicar qué cambió.
 */
export function enlaceConContexto(ruta: string, notificacion: Notificacion): string {
  const [rutaBase, consulta = ''] = ruta.split('?')
  const params = new URLSearchParams(consulta)

  if (!params.has('accion')) {
    const accion = accionDesdeNotificacion(notificacion)
    if (accion !== 'NEUTRO') params.set('accion', accion)
  }
  if (!params.has('aviso')) params.set('aviso', notificacion.titulo)
  if (notificacion.mensaje) params.set('mensaje', notificacion.mensaje)
  if (notificacion.detalle) params.set('detalle', notificacion.detalle)
  if (notificacion.tipo) params.set('tipo', notificacion.tipo)
  params.set('notifId', String(notificacion.id))

  const query = params.toString()
  return query ? `${rutaBase}?${query}` : rutaBase
}

/** Quita el contexto de la URL actual sin recargar la página. */
export function limpiarContextoCambio(params: URLSearchParams): URLSearchParams {
  const siguiente = new URLSearchParams(params)
  CLAVES_CONTEXTO.forEach((clave) => siguiente.delete(clave))
  return siguiente
}

/** Extrae el antes/después del texto libre que arma el backend. */
export function parsearValoresCambio(contexto: ContextoCambio): ValoresCambio {
  const texto = [contexto.detalle, contexto.mensaje].filter(Boolean).join(' · ')
  if (!texto) return { antes: null, despues: null }

  const antesEstado = texto.match(/estado\s+anterior\s*:?\s*([^·(]+)/i)?.[1]?.trim() ?? null
  const despuesEstado =
    texto.match(/estado\s+(?:nuevo|actual)\s*:?\s*([^·(]+)/i)?.[1]?.trim() ?? null

  const antes = antesEstado ?? texto.match(/\(?\s*antes\s*:?\s*([^)·]+)/i)?.[1]?.trim() ?? null

  let despues =
    despuesEstado ??
    texto.match(/(?:precio|valor|monto|ahora|nuevo|estado)\s*:?\s*([^·()]+)/i)?.[1]?.trim() ??
    null

  if (!despues && antes) {
    despues = texto.match(new RegExp(`([^·()]+?)\\s*\\(?\\s*antes\\s*:?\\s*${escaparRegex(antes)}`, 'i'))?.[1]?.trim() ?? null
  }

  if (!despues) {
    const cambio = texto.match(/de\s+([^·]+?)\s+a\s+([^·]+)/i)
    if (cambio) {
      return { antes: cambio[1]?.trim() ?? antes, despues: cambio[2]?.trim() ?? null }
    }
  }

  return {
    antes: antes || null,
    despues: despues && despues !== antes ? despues : null,
  }
}

/** Descripción corta del registro afectado, útil cuando ya no existe. */
export function descripcionAfectada(contexto: ContextoCambio): string | null {
  const titulo = contexto.titulo.trim()
  if (titulo) {
    const partes = titulo.split(':')
    if (partes.length > 1) return partes.slice(1).join(':').trim() || null
  }

  const primeraFrase = contexto.detalle.split('·')[0]?.trim()
  return primeraFrase || null
}

/** Nombres legibles y género gramatical por tipo de notificación. */
const TIPOS: Record<string, { nombre: string; femenino: boolean }> = {
  PAQUETE: { nombre: 'Paquete', femenino: false },
  PROMOCION: { nombre: 'Promoción', femenino: true },
  PROVEEDOR: { nombre: 'Proveedor', femenino: false },
  AGENCIA: { nombre: 'Agencia', femenino: true },
  TARIFA: { nombre: 'Tarifa', femenino: true },
  SERVICIO: { nombre: 'Servicio', femenino: false },
  DESTINO: { nombre: 'Destino', femenino: false },
  VENTA: { nombre: 'Venta', femenino: true },
  COTIZACION: { nombre: 'Cotización', femenino: true },
  CATALOGO: { nombre: 'Registro', femenino: false },
  MARKETING: { nombre: 'Publicación', femenino: true },
  USUARIO: { nombre: 'Usuario', femenino: false },
  USUARIOS: { nombre: 'Usuario', femenino: false },
  ROL: { nombre: 'Rol', femenino: false },
  ROL_PERMISOS: { nombre: 'Rol', femenino: false },
  ROL_ASIGNADO: { nombre: 'Rol', femenino: false },
  ROL_QUITADO: { nombre: 'Rol', femenino: false },
  SISTEMA: { nombre: 'Registro', femenino: false },
}

/** "paquete", "promoción"... a partir del tipo técnico del aviso. */
export function nombreTipo(tipo: string): string {
  return TIPOS[tipo?.toUpperCase()]?.nombre ?? 'Registro'
}

/**
 * Etiqueta del aviso adaptada al módulo y al tipo de cambio:
 * "Paquete creado", "Promoción actualizada", "Tarifa eliminada"...
 * Así nunca se ve el genérico "Elemento actualizado".
 */
export function etiquetaDeAccion(tipo: string, accion: AccionCambio): string {
  const ficha = TIPOS[tipo?.toUpperCase()]
  const nombre = ficha?.nombre ?? 'Registro'
  const sufijo = ficha?.femenino ? 'a' : 'o'

  switch (accion) {
    case 'CREADO':
      return `${nombre} cread${sufijo}`
    case 'ACTUALIZADO':
      return `${nombre} actualizad${sufijo}`
    case 'ELIMINADO':
      return `${nombre} eliminad${sufijo}`
    case 'POSITIVO':
      return `${nombre} reactivad${sufijo}`
    case 'NEGATIVO':
      return `${nombre} con cambio negativo`
    default:
      return `Cambio en ${nombre.toLowerCase()}`
  }
}

function claveCampo(etiqueta: string): string {
  const clave = normalizar(etiqueta)
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  const alias: Record<string, string> = {
    'PRECIO DESDE': 'PRECIO',
    'PRECIO PROMOCIONAL': 'PRECIO PROMOCIONAL',
    'TIPO DE SERVICIO': 'TIPO',
    'TIPO DE TARIFA': 'TIPO',
    'PERSONA DE CONTACTO': 'CONTACTO',
    'NOMBRE COMERCIAL': 'NOMBRE',
    'RAZON SOCIAL': 'RAZON SOCIAL',
    REGISTRADO: 'CREADO',
    REGISTRADA: 'CREADO',
    CREADA: 'CREADO',
    'ULTIMA ACTUALIZACION': 'ACTUALIZACION',
  }

  return alias[clave] ?? clave
}

/**
 * Interpreta el detalle del backend (`Campo: nuevo (antes anterior) · ...`)
 * y devuelve qué campos cambiaron con su valor previo.
 */
export function camposCambiados(contexto: ContextoCambio): Map<string, CambioCampo> {
  const mapa = new Map<string, CambioCampo>()
  const texto = [contexto.detalle, contexto.mensaje].filter(Boolean).join(' · ')
  if (!texto) return mapa

  for (const parte of texto.split('·')) {
    const limpio = parte.trim()
    const coincidencia = limpio.match(/^([^:]{2,48}):\s*(.+)$/)
    if (!coincidencia) continue

    const etiqueta = coincidencia[1].trim()
    const valor = coincidencia[2].trim()
    const previo = valor.match(/\(?\s*antes\s*:?\s*([^)(]+?)\s*\)?\s*$/i)?.[1]?.trim() ?? null
    const actual = previo ? valor.replace(/\(?\s*antes\s*:?\s*[^)(]+?\)?\s*$/i, '').trim() : valor

    mapa.set(claveCampo(etiqueta), { etiqueta, antes: previo, despues: actual || null })
  }

  // Ventas y cotizaciones mandan el estado como par "anterior / nuevo".
  const estadoAnterior = texto.match(/estado\s+anterior\s*:?\s*([^·]+)/i)?.[1]?.trim()
  const estadoNuevo = texto.match(/estado\s+(?:nuevo|actual)\s*:?\s*([^·]+)/i)?.[1]?.trim()
  if (estadoAnterior && estadoNuevo) {
    mapa.set('ESTADO', { etiqueta: 'Estado', antes: estadoAnterior, despues: estadoNuevo })
  }

  return mapa
}

/** Valor previo de un campo para poder alternarlo con el actual. */
export function valorAnteriorDeCampo(contexto: ContextoCambio, etiqueta: string): string | null {
  return camposCambiados(contexto).get(claveCampo(etiqueta))?.antes ?? null
}

/**
 * Resaltado que corresponde a una fila del detalle:
 * verde al crear, ámbar al actualizar y rojo al eliminar o dejar inactivo.
 */
export function resaltadoDeCampo(contexto: ContextoCambio, etiqueta: string): ResaltadoCampo | null {
  if (!contexto.activo) return null
  if (contexto.accion === 'CREADO') return 'creado'

  const campo = camposCambiados(contexto).get(claveCampo(etiqueta))
  // Sin detalle estructurado, una baja tiñe toda la ficha de rojo.
  if (!campo) return contexto.accion === 'ELIMINADO' ? 'eliminado' : null

  if (contexto.accion === 'ELIMINADO' || contexto.accion === 'NEGATIVO') return 'eliminado'
  if (contexto.accion === 'POSITIVO') return 'creado'
  return contexto.accion === 'ACTUALIZADO' ? 'actualizado' : null
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
