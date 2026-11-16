package com.example.demo.modulos.tarifas.repository;

import com.example.demo.modulos.proveedores.entity.Proveedor;
import com.example.demo.modulos.tarifas.entity.Tarifa;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface TarifaRepository extends JpaRepository<Tarifa, Long>, JpaSpecificationExecutor<Tarifa> {

	/**
	 * Tarifas que se pueden cotizar: las no vencidas. Se alinea con el estado
	 * "VIGENTE" del modulo Tarifas, que solo mira fechaHasta; asi una tarifa de
	 * una temporada futura tambien se puede cotizar desde hoy.
	 */
	@Query("""
			select t from Tarifa t
			join fetch t.proveedor
			join fetch t.servicio
			join fetch t.destino
			where t.fechaHasta >= current_date
			order by t.servicio.nombre, t.destino.nombre, t.fechaDesde
			""")
	List<Tarifa> findVigentes();

	@Query("select count(t) from Tarifa t where t.fechaHasta < :hoy")
	long countVencidas(@Param("hoy") LocalDate hoy);

	@Query("select count(t) from Tarifa t where t.fechaHasta >= :hoy and t.fechaHasta <= :limite")
	long countPorVencer(@Param("hoy") LocalDate hoy, @Param("limite") LocalDate limite);

	@Query("select count(t) from Tarifa t where t.fechaHasta > :limite")
	long countVigentes(@Param("limite") LocalDate limite);

	@Query("select distinct t.tipoTarifa from Tarifa t where t.tipoTarifa is not null and trim(t.tipoTarifa) <> '' order by t.tipoTarifa")
	List<String> findTiposTarifa();

	/**
	 * Precio vigente mas bajo por servicio. Lo usa el formulario de promociones
	 * para proponer el precio original (catalogo.servicio no guarda precio).
	 * Se toma la misma regla que {@link #findVigentes()}: no vencida.
	 */
	@Query("""
			select t.servicio.id as servicioId, min(t.precio) as precio
			from Tarifa t
			where t.fechaHasta >= current_date
			group by t.servicio.id
			""")
	List<PrecioMinimoServicio> findPrecioMinimoVigentePorServicio();

	interface PrecioMinimoServicio {
		Long getServicioId();

		BigDecimal getPrecio();
	}

	/** Consumido por el modulo de Reportes. */
	@Query("select t.proveedor as proveedor, count(t) as cantidad from Tarifa t "
			+ "where t.fechaHasta >= :hoy and t.fechaHasta <= :limite group by t.proveedor order by cantidad desc")
	List<TarifasPorProveedor> porVencerAgrupadoPorProveedor(@Param("hoy") LocalDate hoy,
			@Param("limite") LocalDate limite, Pageable pageable);

	interface TarifasPorProveedor {
		Proveedor getProveedor();

		long getCantidad();
	}
}
