import type { Notificacion } from '../types'
import { enlaceConContexto } from './cambio'
import { nombreModulo } from './formato'

export interface DatoClave {
  etiqueta: string
  valor: string
}

export interface AccionModulo {
  etiqueta: string
  ruta: string
}

/** Rutas de respaldo cuando la notificación no trae un enlace explícito. */
const RUTAS_MODULO: Record<string, string> = {
  PROMOCION: '/promociones',
  COTIZACION: '/cotizaciones',
  VENTA: '/ventas',
  AGENCIA: '/gestion-agencias',
  TARIFA: '/tarifas',
  PROVEEDOR: '/proveedores',
  PAQUETE: '/paquetes',
  CATALOGO: '/catalogo',
  MARKETING: '/marketing',
  ROL_PERMISOS: '/gestion-usuarios-roles-permisos/roles',
  ROL_ASIGNADO: '/gestion-usuarios-roles-permisos/roles',
  ROL_QUITADO: '/gestion-usuarios-roles-permisos/roles',
  USUARIO: '/gestion-usuarios-roles-permisos/usuarios',
  USUARIOS: '/gestion-usuarios-roles-permisos/usuarios',
}

const ETIQUETAS_ACCION: Record<string, string> = {
  PROMOCION: 'Ver promoción',
  COTIZACION: 'Ir a cotización',
  VENTA: 'Revisar venta',
  AGENCIA: 'Ver agencia',
  TARIFA: 'Ver tarifas',
  PROVEEDOR: 'Ver proveedor',
  PAQUETE: 'Ver paquete',
  CATALOGO: 'Ver catálogo',
  MARKETING: 'Ver publicación',
  ROL_PERMISOS: 'Revisar roles y permisos',
  ROL_ASIGNADO: 'Revisar roles',
  ROL_QUITADO: 'Revisar roles',
  USUARIO: 'Ver usuario',
  USUARIOS: 'Ver usuario',
}

/** Prefijos de documento que suele incluir el detalle de cada módulo. */
const PREFIJOS_CODIGO = 'COT|COTI|VEN|VTA|TAR|PAQ|PRO|PRV|PROM|AG|AGN|ROL|USR|FAC'

/** Estados conocidos del ERP, de más específico a más general. */
const ESTADOS_CONOCIDOS = [
  'PENDIENTE DE PAGO',
  'POR VENCER',
  'CONFIRMADA',
  'CULMINADA',
  'PROGRAMADA',
  'RECHAZADA',
  'APROBADA',
  'ASIGNADO',
  'RETIRADO',
  'INACTIVA',
  'INACTIVO',
  'ACTIVA',
  'ACTIVO',
  'ANULADA',
  'VENCIDA',
  'VIGENTE',
  'PAGADA',
  'ENVIADA',
]

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
}

function deduplicar(valores: string[]): string[] {
  return [...new Set(valores.map((v) => v.trim()).filter(Boolean))]
}

function extraerCodigo(texto: string): string | null {
  const especifico = texto.match(
    new RegExp(`\\b(${PREFIJOS_CODIGO})[-_ ]?(\\d{2,})\\b`, 'i'),
  )
  if (especifico) return `${especifico[1].toUpperCase()}-${especifico[2]}`

  const generico = texto.match(/\b[A-Z]{2,6}-\d{2,}\b/)
  return generico?.[0] ?? null
}

function extraerEstados(texto: string): string[] {
  const plano = normalizar(texto)
  const encontrados: string[] = []

  for (const estado of ESTADOS_CONOCIDOS) {
    const patron = new RegExp(`\\b${estado.replace(/ /g, '\\s+')}\\b`)
    if (patron.test(plano)) encontrados.push(estado)
  }

  return deduplicar(encontrados).slice(0, 4)
}

/**
 * Extrae los datos más relevantes del texto de la notificación para mostrarlos
 * en la tarjeta resumen del panel: códigos, estados, descuentos, montos, etc.
 */
export function datosClave(notificacion: Notificacion): DatoClave[] {
  const texto = [notificacion.titulo, notificacion.mensaje, notificacion.detalle]
    .filter(Boolean)
    .join('\n')

  const datos: DatoClave[] = []

  const codigo = extraerCodigo(texto)
  if (codigo) datos.push({ etiqueta: 'Código', valor: codigo })

  const estados = extraerEstados(texto)
  if (estados.length > 0) {
    datos.push({
      etiqueta: estados.length > 1 ? 'Estados' : 'Estado',
      valor: estados.join(' · '),
    })
  }

  const porcentajes = deduplicar(
    [...texto.matchAll(/(\d{1,3}(?:[.,]\d+)?)\s*%/g)].map((m) => `${m[1].replace(',', '.')}%`),
  ).slice(0, 3)
  if (porcentajes.length > 0) {
    datos.push({ etiqueta: 'Descuento', valor: porcentajes.join(' · ') })
  }

  const montos = deduplicar(
    [...texto.matchAll(/(?:S\/\.?|US\$|\$)\s?\d[\d.,]*/gi)].map((m) => m[0].trim()),
  ).slice(0, 2)
  if (montos.length > 0) {
    datos.push({ etiqueta: montos.length > 1 ? 'Montos' : 'Monto', valor: montos.join(' · ') })
  }

  const fechas = deduplicar(
    [...texto.matchAll(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g)].map((m) => m[0]),
  ).slice(0, 2)
  if (fechas.length > 0) {
    datos.push({ etiqueta: 'Fecha clave', valor: fechas.join(' · ') })
  }

  if (normalizar(notificacion.tipo) === 'AGENCIA') {
    const ruc = texto.match(/\b\d{11}\b/)?.[0]
    if (ruc) datos.push({ etiqueta: 'RUC', valor: ruc })
  }

  if (datos.length === 0) {
    datos.push({
      etiqueta: 'Módulo',
      valor: nombreModulo(notificacion.enlace) ?? 'Sistema',
    })
    datos.push({ etiqueta: 'Registro', valor: `Aviso #${notificacion.id}` })
  }

  return datos.slice(0, 6)
}

/** Acción contextual del pie del panel, con su ruta de destino. */
export function accionModulo(notificacion: Notificacion): AccionModulo | null {
  const ruta = notificacion.enlace ?? RUTAS_MODULO[notificacion.tipo]
  if (!ruta) return null

  const etiqueta =
    ETIQUETAS_ACCION[notificacion.tipo] ??
    (nombreModulo(notificacion.enlace) ? `Ir a ${nombreModulo(notificacion.enlace)}` : 'Abrir módulo')

  return { etiqueta, ruta: enlaceConContexto(ruta, notificacion) }
}
