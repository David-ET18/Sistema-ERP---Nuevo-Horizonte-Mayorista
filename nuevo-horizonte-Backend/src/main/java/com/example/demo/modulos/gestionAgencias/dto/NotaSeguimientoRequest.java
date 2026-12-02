package com.example.demo.modulos.gestionAgencias.dto;

import jakarta.validation.constraints.NotBlank;

public record NotaSeguimientoRequest(
		@NotBlank String tipo,
		@NotBlank String notas) {
}
