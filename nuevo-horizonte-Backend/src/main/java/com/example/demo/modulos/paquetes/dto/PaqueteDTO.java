package com.example.demo.modulos.paquetes.dto;

import java.math.BigDecimal;

/**
 * Version resumida del paquete que consumen otros modulos (ventas,
 * cotizaciones). Incluye el precio "desde" efectivo para que el formulario
 * pueda autocompletar el monto al elegirlo.
 */
public record PaqueteDTO(
		Long id,
		String nombre,
		String destino,
		BigDecimal precioDesde,
		String moneda) {
}
