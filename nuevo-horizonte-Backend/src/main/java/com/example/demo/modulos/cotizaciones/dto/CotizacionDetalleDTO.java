package com.example.demo.modulos.cotizaciones.dto;

import java.math.BigDecimal;

public record CotizacionDetalleDTO(
		Long id,
		Long tarifaId,
		Long paqueteId,
		String servicio,
		String destino,
		String proveedor,
		BigDecimal precioUnitario,
		Integer cantidadPax,
		BigDecimal monto,
		String moneda,
		BigDecimal precioBase,
		Long promocionId,
		String promocion,
		BigDecimal descuentoPorcentaje) {
}
