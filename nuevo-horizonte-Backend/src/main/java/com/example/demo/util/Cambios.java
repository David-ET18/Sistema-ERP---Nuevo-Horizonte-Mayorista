package com.example.demo.util;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Objects;

/**
 * Construye el detalle de una notificación de cambio con el formato
 * {@code Campo: valor nuevo (antes valor anterior) · ...}.
 *
 * <p>El frontend interpreta ese texto para resaltar en la vista previa los
 * campos que cambiaron y alternar el valor anterior con el nuevo.</p>
 */
public final class Cambios {

	private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

	private final StringBuilder texto = new StringBuilder();

	/** Agrega el campo solo si su valor realmente cambió. */
	public Cambios add(String etiqueta, Object anterior, Object nuevo) {
		if (Objects.equals(anterior, nuevo)) {
			return this;
		}
		return addForzado(etiqueta, anterior, nuevo);
	}

	/** Agrega el campo aunque no exista un valor anterior (altas). */
	public Cambios addForzado(String etiqueta, Object anterior, Object nuevo) {
		if (texto.length() > 0) {
			texto.append(" · ");
		}
		texto.append(etiqueta).append(": ").append(valor(nuevo));
		if (anterior != null) {
			texto.append(" (antes ").append(valor(anterior)).append(")");
		}
		return this;
	}

	public boolean vacio() {
		return texto.length() == 0;
	}

	@Override
	public String toString() {
		return texto.toString();
	}

	/** Texto legible de cualquier valor de entidad. */
	public static String valor(Object dato) {
		if (dato == null) {
			return "-";
		}
		if (dato instanceof BigDecimal decimal) {
			return decimal.stripTrailingZeros().toPlainString();
		}
		if (dato instanceof LocalDate fecha) {
			return fecha.format(FECHA);
		}
		if (dato instanceof LocalDateTime fechaHora) {
			return fechaHora.format(FECHA);
		}
		if (dato instanceof Boolean booleano) {
			return booleano ? "Sí" : "No";
		}
		String cadena = String.valueOf(dato).trim();
		return cadena.isEmpty() ? "-" : cadena;
	}

	/** Precio con su moneda, listo para el detalle. */
	public static String precio(String moneda, BigDecimal monto) {
		if (monto == null) {
			return "-";
		}
		String codigo = moneda == null || moneda.isBlank() ? "" : moneda + " ";
		return codigo + monto.setScale(2, java.math.RoundingMode.HALF_UP).toPlainString();
	}
}
