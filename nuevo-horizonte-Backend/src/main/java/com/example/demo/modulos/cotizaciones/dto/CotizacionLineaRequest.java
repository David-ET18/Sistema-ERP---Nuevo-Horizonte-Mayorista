package com.example.demo.modulos.cotizaciones.dto;

/**
 * Linea de cotizacion. Viene con tarifaId o con paqueteId (exactamente uno):
 * los paquetes tienen precio propio y no pasan por promociones de servicio.
 */
public record CotizacionLineaRequest(Long tarifaId, Long paqueteId, Integer cantidadPax) {
}
