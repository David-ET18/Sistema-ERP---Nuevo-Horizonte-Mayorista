export type EstadoCotizacion =
  | 'PENDIENTE'
  | 'EN_NEGOCIACION'
  | 'ENVIADA'
  | 'CERRADA'
  | 'PERDIDA'
  | 'ANULADA'

export interface CotizacionLista {
  id: number
  numero: string
  agencia: string
  destino: string
  producto: string
  monto: number
  estado: EstadoCotizacion
  fechaCreacion: string
}

export interface CotizacionLinea {
  id: number
  /** Presente cuando la linea es una tarifa; null cuando es un paquete. */
  tarifaId: number | null
  /** Presente cuando la linea es un paquete; null cuando es una tarifa. */
  paqueteId: number | null
  servicio: string
  destino: string
  proveedor: string
  precioUnitario: number
  cantidadPax: number
  monto: number
  moneda: string
  /** Precio de la tarifa antes del descuento (snapshot al cotizar). */
  precioBase: number
  promocionId: number | null
  /** Nombre de la promoción aplicada, si hubo. */
  promocion: string | null
  descuentoPorcentaje: number | null
}

export interface CotizacionHistorial {
  id: number
  estadoAnterior: EstadoCotizacion | null
  estadoNuevo: EstadoCotizacion
  fechaCambio: string
  usuario: string | null
}

export interface Cotizacion {
  id: number
  numero: string
  agenciaId: number
  agencia: string
  rucAgencia: string
  asesor: string | null
  fechaCreacion: string
  fechaEnvio: string | null
  fechaCierre: string | null
  fechaViaje: string | null
  serviciosAdicionales: string | null
  margenPorcentaje: number
  costoBase: number
  margenMonto: number
  precioVenta: number
  estado: EstadoCotizacion
  destino: string
  producto: string
  monto: number
  lineas: CotizacionLinea[]
  historial: CotizacionHistorial[]
}

export interface KpisCotizaciones {
  pendientes: number
  enNegociacion: number
  cerradasMes: number
}

export interface Agencia {
  id: number
  razonSocial: string
  nombreComercial: string | null
  nombre: string
  ruc: string
  activo: boolean
}

export interface Destino {
  id: number
  nombre: string
  pais: string
}

export interface Tarifa {
  id: number
  servicio: string
  destino: string
  destinoId: number
  proveedor: string
  precio: number
  moneda: string
  fechaDesde: string
  fechaHasta: string
  /** Promoción vigente aplicable al servicio, resuelta por el backend. */
  promocionId: number | null
  promocionNombre: string | null
  descuentoPorcentaje: number | null
  /** Precio con el descuento ya aplicado: es el que se usa al cotizar. */
  precioFinal: number
}

export interface Paquete {
  id: number
  nombre: string
  destino: string | null
  /** Precio "desde" efectivo: el manual o el menor de sus opciones. */
  precioDesde: number | null
  moneda: string | null
}

export interface FiltrosCotizaciones {
  q: string
  estado: EstadoCotizacion | ''
  agenciaId: string
  destinoId: string
  desde: string
  hasta: string
}

export interface PaginacionCotizaciones {
  content: CotizacionLista[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface CotizacionLineaRequest {
  /** Exactamente uno de tarifaId / paqueteId debe venir informado. */
  tarifaId: number | null
  paqueteId: number | null
  cantidadPax: number
}

export interface CotizacionRequest {
  agenciaId: number
  fechaEnvio: string | null
  fechaViaje: string | null
  serviciosAdicionales: string
  margenPorcentaje: number
  /** Estado con el que se guarda en la misma operación (p. ej. ENVIADA). */
  estado?: EstadoCotizacion | null
  lineas: CotizacionLineaRequest[]
}