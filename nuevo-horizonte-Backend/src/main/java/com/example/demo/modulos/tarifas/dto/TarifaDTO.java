package com.example.demo.modulos.tarifas.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TarifaDTO(
		Long id,
		String servicio,
		String destino,
		Long destinoId,
		String proveedor,
		BigDecimal precio,
		String moneda,
		LocalDate fechaDesde,
		LocalDate fechaHasta,
		Long promocionId,
		String promocionNombre,
		BigDecimal descuentoPorcentaje,
		BigDecimal precioFinal) {

	/**
	 * Compatibilidad con el mapeo sin promocion: si no hay descuento, el precio
	 * final coincide con el precio de la tarifa.
	 */
	public TarifaDTO(Long id, String servicio, String destino, Long destinoId, String proveedor,
			BigDecimal precio, String moneda, LocalDate fechaDesde, LocalDate fechaHasta) {
		this(id, servicio, destino, destinoId, proveedor, precio, moneda, fechaDesde, fechaHasta,
				null, null, null, precio);
	}
}
