package com.example.demo.modulos.cotizaciones.service;

import com.example.demo.exception.BusinessException;
import com.example.demo.exception.NotFoundException;
import com.example.demo.modulos.gestionAgencias.dto.AgenciaDTO;
import com.example.demo.modulos.gestionAgencias.mapper.AgenciaMapper;
import com.example.demo.modulos.gestionAgencias.service.AgenciaService;
import com.example.demo.modulos.notificaciones.service.NotificacionService;
import com.example.demo.modulos.catalogo.service.CatalogoService;
import com.example.demo.modulos.paquetes.dto.PaqueteDTO;
import com.example.demo.modulos.paquetes.entity.Paquete;
import com.example.demo.modulos.paquetes.mapper.PaqueteMapper;
import com.example.demo.modulos.paquetes.service.PaqueteService;
import com.example.demo.modulos.promociones.entity.Promocion;
import com.example.demo.modulos.promociones.service.PromocionService;
import com.example.demo.modulos.tarifas.service.TarifaService;
import com.example.demo.modulos.cotizaciones.dto.CambioEstadoRequest;
import com.example.demo.modulos.cotizaciones.dto.CotizacionDTO;
import com.example.demo.modulos.cotizaciones.dto.CotizacionDetalleDTO;
import com.example.demo.modulos.cotizaciones.dto.CotizacionHistorialDTO;
import com.example.demo.modulos.cotizaciones.dto.CotizacionLineaRequest;
import com.example.demo.modulos.cotizaciones.dto.CotizacionListaDTO;
import com.example.demo.modulos.cotizaciones.dto.CotizacionRequest;
import com.example.demo.modulos.catalogo.dto.DestinoDTO;
import com.example.demo.modulos.cotizaciones.dto.KpiCotizacionesDTO;
import com.example.demo.modulos.tarifas.dto.TarifaDTO;
import com.example.demo.modulos.gestionAgencias.entity.Agencia;
import com.example.demo.modulos.cotizaciones.entity.Cotizacion;
import com.example.demo.modulos.cotizaciones.entity.CotizacionDetalle;
import com.example.demo.modulos.cotizaciones.entity.CotizacionHistorialEstado;
import com.example.demo.modulos.catalogo.entity.Destino;
import com.example.demo.modulos.tarifas.entity.Tarifa;
import com.example.demo.modulos.cotizaciones.repository.CotizacionDetalleRepository;
import com.example.demo.modulos.cotizaciones.repository.CotizacionRepository;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.entity.Usuario;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.repository.UsuarioRepository;
import com.example.demo.util.Cambios;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class CotizacionService {

	private static final Set<String> ESTADOS_VALIDOS = Set.of(
			"PENDIENTE", "EN_NEGOCIACION", "ENVIADA", "CERRADA", "PERDIDA", "ANULADA");

	/** Clave arbitraria del advisory lock que serializa la numeracion de cotizaciones. */
	private static final long CLAVE_NUMERO_COTIZACION = 918_273_645L;

	private final CotizacionRepository cotizacionRepository;
	private final CotizacionDetalleRepository detalleRepository;
	private final AgenciaService agenciaService;
	private final CatalogoService catalogoService;
	private final TarifaService tarifaService;
	private final PromocionService promocionService;
	private final PaqueteService paqueteService;
	private final UsuarioRepository usuarioRepository;
	private final NotificacionService notificacionService;

	public CotizacionService(CotizacionRepository cotizacionRepository,
			CotizacionDetalleRepository detalleRepository,
			AgenciaService agenciaService,
			CatalogoService catalogoService,
			TarifaService tarifaService,
			PromocionService promocionService,
			PaqueteService paqueteService,
			UsuarioRepository usuarioRepository,
			NotificacionService notificacionService) {
		this.cotizacionRepository = cotizacionRepository;
		this.detalleRepository = detalleRepository;
		this.agenciaService = agenciaService;
		this.catalogoService = catalogoService;
		this.tarifaService = tarifaService;
		this.promocionService = promocionService;
		this.paqueteService = paqueteService;
		this.usuarioRepository = usuarioRepository;
		this.notificacionService = notificacionService;
	}

	@Transactional(readOnly = true)
	public Page<CotizacionListaDTO> listar(String q, String estado, Long agenciaId, Long destinoId,
			LocalDateTime desde, LocalDateTime hasta, int page, int size) {
		Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "fechaCreacion"));

		String patron = (q == null || q.isBlank()) ? null : "%" + q.toLowerCase() + "%";
		Specification<Cotizacion> spec = (root, query, cb) -> {
			List<Predicate> predicados = new ArrayList<>();

			if (estado != null && !estado.isBlank()) {
				predicados.add(cb.equal(root.get("estado"), estado));
			}
			if (agenciaId != null) {
				predicados.add(cb.equal(root.get("agencia").get("id"), agenciaId));
			}
			if (desde != null) {
				predicados.add(cb.greaterThanOrEqualTo(root.get("fechaCreacion"), desde));
			}
			if (hasta != null) {
				predicados.add(cb.lessThanOrEqualTo(root.get("fechaCreacion"), hasta));
			}
			if (destinoId != null) {
				predicados.add(existeDetalleConDestino(cb, root, query, destinoId));
			}
			if (patron != null) {
				Join<Cotizacion, Agencia> agencia = root.join("agencia", JoinType.LEFT);
				predicados.add(cb.or(
						cb.like(cb.lower(root.get("numero")), patron),
						cb.like(cb.lower(cb.coalesce(agencia.get("nombreComercial"),
								agencia.get("razonSocial"))), patron),
						existeCoincidenciaEnDetalles(cb, root, query, patron)));
			}

			return cb.and(predicados.toArray(new Predicate[0]));
		};

		Page<Cotizacion> resultado = cotizacionRepository.findAll(spec, pageable);

		List<Long> ids = resultado.getContent().stream().map(Cotizacion::getId).toList();
		Map<Long, List<CotizacionDetalle>> detallePorCotizacion = ids.isEmpty() ? Map.of()
				: detalleRepository.findByCotizacionIdIn(ids).stream()
						.collect(Collectors.groupingBy(d -> d.getCotizacion().getId()));

		List<CotizacionListaDTO> contenido = resultado.getContent().stream()
				.map(c -> toListaDTO(c, detallePorCotizacion.getOrDefault(c.getId(), List.of())))
				.toList();

		return new PageImpl<>(contenido, pageable, resultado.getTotalElements());
	}

	private Predicate existeDetalleConDestino(CriteriaBuilder cb, Root<Cotizacion> root,
			CriteriaQuery<?> query, Long destinoId) {
		Subquery<Long> porTarifa = query.subquery(Long.class);
		Root<CotizacionDetalle> detalleTarifa = porTarifa.from(CotizacionDetalle.class);
		porTarifa.select(cb.literal(1L));
		porTarifa.where(cb.and(
				cb.equal(detalleTarifa.get("cotizacion"), root),
				cb.equal(detalleTarifa.get("tarifa").get("destino").get("id"), destinoId)));

		Subquery<Long> porPaquete = query.subquery(Long.class);
		Root<CotizacionDetalle> detallePaquete = porPaquete.from(CotizacionDetalle.class);
		porPaquete.select(cb.literal(1L));
		porPaquete.where(cb.and(
				cb.equal(detallePaquete.get("cotizacion"), root),
				cb.equal(detallePaquete.get("paquete").get("destino").get("id"), destinoId)));

		return cb.or(cb.exists(porTarifa), cb.exists(porPaquete));
	}

	private Predicate existeCoincidenciaEnDetalles(CriteriaBuilder cb, Root<Cotizacion> root,
			CriteriaQuery<?> query, String patron) {
		Subquery<Long> porTarifa = query.subquery(Long.class);
		Root<CotizacionDetalle> detalleTarifa = porTarifa.from(CotizacionDetalle.class);
		porTarifa.select(cb.literal(1L));
		porTarifa.where(cb.and(
				cb.equal(detalleTarifa.get("cotizacion"), root),
				cb.or(
						cb.like(cb.lower(detalleTarifa.get("tarifa").get("servicio").get("nombre")), patron),
						cb.like(cb.lower(detalleTarifa.get("tarifa").get("destino").get("nombre")), patron))));

		Subquery<Long> porPaquete = query.subquery(Long.class);
		Root<CotizacionDetalle> detallePaquete = porPaquete.from(CotizacionDetalle.class);
		porPaquete.select(cb.literal(1L));
		porPaquete.where(cb.and(
				cb.equal(detallePaquete.get("cotizacion"), root),
				cb.or(
						cb.like(cb.lower(detallePaquete.get("paquete").get("nombre")), patron),
						cb.like(cb.lower(detallePaquete.get("paquete").get("destino").get("nombre")), patron))));

		return cb.or(cb.exists(porTarifa), cb.exists(porPaquete));
	}

	@Transactional(readOnly = true)
	public KpiCotizacionesDTO kpis() {
		return new KpiCotizacionesDTO(
				cotizacionRepository.countByEstado("PENDIENTE"),
				cotizacionRepository.countByEstado("EN_NEGOCIACION"),
				cotizacionRepository.countCerradasEsteMes());
	}

	@Transactional(readOnly = true)
	public CotizacionDTO detalle(Long id) {
		return toDTO(obtenerConRelaciones(id));
	}

	@Transactional
	public CotizacionDTO crear(CotizacionRequest request) {
		validarRequest(request);

		Agencia agencia = agenciaService.obtener(request.agenciaId());
		Usuario asesor = usuarioActual();

		Cotizacion cotizacion = new Cotizacion();
		cotizacion.setNumero(siguienteNumero());
		cotizacion.setAgencia(agencia);
		cotizacion.setAsesor(asesor);
		String estadoInicial = normalizarEstado(request.estado());
		if (estadoInicial == null) {
			estadoInicial = "PENDIENTE";
		}
		cotizacion.setEstado(estadoInicial);
		cotizacion.setFechaCreacion(LocalDateTime.now());
		if (request.fechaEnvio() != null) {
			cotizacion.setFechaEnvio(request.fechaEnvio());
		}
		else if ("ENVIADA".equals(estadoInicial)) {
			cotizacion.setFechaEnvio(LocalDateTime.now());
		}
		if ("CERRADA".equals(estadoInicial)) {
			cotizacion.setFechaCierre(LocalDateTime.now());
		}
		cotizacion.setFechaViaje(request.fechaViaje());
		cotizacion.setServiciosAdicionales(request.serviciosAdicionales());
		cotizacion.setMargenPorcentaje(request.margenPorcentaje() != null ? request.margenPorcentaje() : BigDecimal.ZERO);
		PromocionService.PromocionesVigentes promociones = promocionService.vigentes(LocalDate.now());
		request.lineas().forEach(linea -> agregarLinea(cotizacion, linea, promociones));

		CotizacionHistorialEstado inicial = new CotizacionHistorialEstado();
		inicial.setEstadoAnterior(null);
		inicial.setEstadoNuevo(estadoInicial);
		inicial.setFechaCambio(LocalDateTime.now());
		inicial.setUsuarioCambio(asesor);
		cotizacion.addHistorial(inicial);

		Cotizacion guardada = cotizacionRepository.save(cotizacion);
		notificar(guardada.getId(), "CREADO", "Nueva cotización: " + guardada.getNumero(),
				"Se registró la cotización " + guardada.getNumero() + " para "
						+ AgenciaMapper.nombre(guardada.getAgencia()) + ".",
				new Cambios()
						.addForzado("Agencia", null, AgenciaMapper.nombre(guardada.getAgencia()))
						.addForzado("Estado", null, estadoInicial)
						.addForzado("Fecha de viaje", null, guardada.getFechaViaje())
						.addForzado("Margen", null, guardada.getMargenPorcentaje() + "%")
						.addForzado("Líneas", null, guardada.getDetalles().size())
						.toString());
		return toDTO(guardada);
	}

	@Transactional
	public CotizacionDTO actualizar(Long id, CotizacionRequest request) {
		validarRequest(request);
		Cotizacion cotizacion = obtenerConRelaciones(id);

		// Valores previos para el antes/después de la vista previa.
		String agenciaAnterior = AgenciaMapper.nombre(cotizacion.getAgencia());
		Object viajeAnterior = cotizacion.getFechaViaje();
		Object margenAnterior = cotizacion.getMargenPorcentaje();
		int lineasAnterior = cotizacion.getDetalles().size();

		if (request.agenciaId() != null) {
			cotizacion.setAgencia(agenciaService.obtener(request.agenciaId()));
		}
		if (request.fechaEnvio() != null) {
			cotizacion.setFechaEnvio(request.fechaEnvio());
		}
		cotizacion.setFechaViaje(request.fechaViaje());
		cotizacion.setServiciosAdicionales(request.serviciosAdicionales());
		if (request.margenPorcentaje() != null) {
			cotizacion.setMargenPorcentaje(request.margenPorcentaje());
		}

		// Se actualizan las lineas existentes en lugar de borrarlas y recrearlas:
		// asi se conserva el precio con el que se cotizo (tarifa.getPrecio() pudo
		// cambiar) y la promocion aplicada, y solo se eliminan las lineas que ya
		// no vienen en el request.
		Map<String, CotizacionDetalle> existentes = cotizacion.getDetalles().stream()
				.collect(Collectors.toMap(this::clave, detalle -> detalle, (a, b) -> a));

		// Las promociones vigentes se resuelven una sola vez para todas las lineas
		// nuevas. Las lineas existentes conservan su precio y promocion guardados.
		PromocionService.PromocionesVigentes promociones = promocionService.vigentes(LocalDate.now());
		for (CotizacionLineaRequest linea : request.lineas()) {
			CotizacionDetalle detalle = existentes.remove(clave(linea));
			if (detalle == null) {
				cotizacion.addDetalle(construirDetalle(linea, promociones));
			} else {
				detalle.setCantidadPax(cantidadPax(linea.cantidadPax()));
			}
		}

		// Las lineas que ya no estan en el request se borran (orphanRemoval).
		existentes.values().forEach(cotizacion.getDetalles()::remove);

		String estadoAnterior = cotizacion.getEstado();
		String estadoSolicitado = normalizarEstado(request.estado());
		boolean cambioEstado = estadoSolicitado != null && !estadoSolicitado.equals(estadoAnterior);
		if (cambioEstado) {
			cotizacion.setEstado(estadoSolicitado);
			if ("ENVIADA".equals(estadoSolicitado) && cotizacion.getFechaEnvio() == null) {
				cotizacion.setFechaEnvio(LocalDateTime.now());
			}
			if ("CERRADA".equals(estadoSolicitado)) {
				cotizacion.setFechaCierre(LocalDateTime.now());
			}

			CotizacionHistorialEstado historial = new CotizacionHistorialEstado();
			historial.setEstadoAnterior(estadoAnterior);
			historial.setEstadoNuevo(estadoSolicitado);
			historial.setFechaCambio(LocalDateTime.now());
			historial.setUsuarioCambio(usuarioActual());
			cotizacion.addHistorial(historial);
		}

		String estadoFinal = cambioEstado ? estadoSolicitado : estadoAnterior;
		String detalle = new Cambios()
				.add("Agencia", agenciaAnterior, AgenciaMapper.nombre(cotizacion.getAgencia()))
				.add("Fecha de viaje", viajeAnterior, cotizacion.getFechaViaje())
				.add("Margen", margenAnterior, cotizacion.getMargenPorcentaje())
				.add("Líneas", lineasAnterior, cotizacion.getDetalles().size())
				.add("Estado", estadoAnterior, estadoFinal)
				.toString();
		// Una sola notificación por actualización, incluso si en la misma
		// operación cambian datos y estado (antes se duplicaban los avisos).
		notificar(cotizacion.getId(), "ACTUALIZADO", "Cotización actualizada: " + cotizacion.getNumero(),
				"Se actualizaron los datos de la cotización " + cotizacion.getNumero()
						+ (cambioEstado ? " y su estado ahora es " + estadoSolicitado : "")
						+ ".",
				detalle.isBlank() ? "No se detectaron cambios visibles." : detalle);
		return toDTO(cotizacion);
	}

	@Transactional
	public CotizacionDTO cambiarEstado(Long id, CambioEstadoRequest request) {
		String nuevoEstado = request.estado();
		if (nuevoEstado == null || !ESTADOS_VALIDOS.contains(nuevoEstado)) {
			throw new BusinessException("Estado no valido. Estados permitidos: " + ESTADOS_VALIDOS);
		}

		Cotizacion cotizacion = obtenerConRelaciones(id);
		String estadoAnterior = cotizacion.getEstado();

		if (estadoAnterior.equals(nuevoEstado)) {
			return toDTO(cotizacion);
		}

		cotizacion.setEstado(nuevoEstado);
		if ("ENVIADA".equals(nuevoEstado) && cotizacion.getFechaEnvio() == null) {
			cotizacion.setFechaEnvio(LocalDateTime.now());
		}
		if ("CERRADA".equals(nuevoEstado)) {
			cotizacion.setFechaCierre(LocalDateTime.now());
		}

		CotizacionHistorialEstado historial = new CotizacionHistorialEstado();
		historial.setEstadoAnterior(estadoAnterior);
		historial.setEstadoNuevo(nuevoEstado);
		historial.setFechaCambio(LocalDateTime.now());
		historial.setUsuarioCambio(usuarioActual());
		cotizacion.addHistorial(historial);

		boolean estadoNegativo = "RECHAZADA".equals(nuevoEstado) || "ANULADA".equals(nuevoEstado);
		String detalle = new Cambios()
				.add("Estado", estadoAnterior, nuevoEstado)
				.toString();
		notificar(cotizacion.getId(), estadoNegativo ? "NEGATIVO" : "ACTUALIZADO",
				"Cotización " + cotizacion.getNumero() + ": " + nuevoEstado,
				"La cotización " + cotizacion.getNumero() + " cambió de " + estadoAnterior
						+ " a " + nuevoEstado + ".",
				detalle);
		return toDTO(cotizacion);
	}

	@Transactional(readOnly = true)
	public List<AgenciaDTO> agencias() {
		return agenciaService.listarActivasRef();
	}

	@Transactional(readOnly = true)
	public List<DestinoDTO> destinos() {
		return catalogoService.listarDestinos();
	}

	@Transactional(readOnly = true)
	public List<TarifaDTO> tarifasVigentes() {
		return tarifaService.listarVigentes();
	}

	@Transactional(readOnly = true)
	public List<PaqueteDTO> paquetes() {
		return paqueteService.listarActivos();
	}

	private String normalizarEstado(String estado) {
		if (estado == null || estado.isBlank()) {
			return null;
		}
		String normalizado = estado.trim().toUpperCase(Locale.ROOT);
		if (!ESTADOS_VALIDOS.contains(normalizado)) {
			throw new BusinessException("Estado no valido. Estados permitidos: " + ESTADOS_VALIDOS);
		}
		return normalizado;
	}

	private void validarRequest(CotizacionRequest request) {
		if (request.agenciaId() == null) {
			throw new BusinessException("Debe seleccionar una agencia");
		}
		if (request.lineas() == null || request.lineas().isEmpty()) {
			throw new BusinessException("Debe agregar al menos un producto a la cotizacion");
		}
	}

	private void agregarLinea(Cotizacion cotizacion, CotizacionLineaRequest linea,
			PromocionService.PromocionesVigentes promociones) {
		cotizacion.addDetalle(construirDetalle(linea, promociones));
	}

	/**
	 * Construye una linea de tarifa o de paquete. La tarifa aplica la promocion
	 * de su servicio; el paquete usa su precio propio "desde" y no participa en
	 * promociones porque no tiene un servicio del catalogo asociado.
	 */
	private CotizacionDetalle construirDetalle(CotizacionLineaRequest linea,
			PromocionService.PromocionesVigentes promociones) {
		if ((linea.tarifaId() == null) == (linea.paqueteId() == null)) {
			throw new BusinessException("Cada linea debe indicar una tarifa o un paquete");
		}

		CotizacionDetalle detalle = new CotizacionDetalle();
		detalle.setCantidadPax(cantidadPax(linea.cantidadPax()));

		if (linea.paqueteId() != null) {
			Paquete paquete = paqueteService.obtener(linea.paqueteId());
			BigDecimal precio = PaqueteMapper.precioDesdeEfectivo(paquete);
			if (precio == null) {
				throw new BusinessException("El paquete " + paquete.getNombre() + " no tiene precio configurado");
			}
			detalle.setPaquete(paquete);
			detalle.setPrecioUnitario(precio);
			return detalle;
		}

		Tarifa tarifa = tarifaService.obtener(linea.tarifaId());
		Promocion promocion = promociones.para(tarifa.getServicio().getId());
		detalle.setTarifa(tarifa);
		detalle.setPrecioUnitario(conDescuento(tarifa.getPrecio(), promocion));
		detalle.setIdPromocion(promocion != null ? promocion.getId() : null);
		return detalle;
	}

	/** Clave estable para conciliar las lineas de una cotizacion en edicion. */
	private String clave(CotizacionDetalle detalle) {
		return detalle.getTarifa() != null
				? "T:" + detalle.getTarifa().getId()
				: "P:" + detalle.getPaquete().getId();
	}

	private String clave(CotizacionLineaRequest linea) {
		return linea.tarifaId() != null ? "T:" + linea.tarifaId() : "P:" + linea.paqueteId();
	}

	/** Precio de tarifa con el descuento de la promocion, ya redondeado. */
	private BigDecimal conDescuento(BigDecimal precio, Promocion promocion) {
		return promocion != null ? promocion.precioConDescuento(precio) : precio;
	}

	/**
	 * Reconstruye el precio de tarifa a partir del precio final guardado y el
	 * descuento de la promocion. Asi el ahorro mostrado sigue siendo correcto
	 * aunque la tarifa cambie de precio despues de cotizar.
	 */
	private BigDecimal precioBase(BigDecimal precioFinal, Promocion promocion) {
		if (promocion == null || promocion.getDescuentoPorcentaje() == null) {
			return precioFinal;
		}
		BigDecimal factor = BigDecimal.valueOf(100).subtract(promocion.getDescuentoPorcentaje());
		if (factor.signum() <= 0) {
			return precioFinal;
		}
		return precioFinal.multiply(BigDecimal.valueOf(100))
				.divide(factor, 2, RoundingMode.HALF_UP);
	}

	private int cantidadPax(Integer cantidadPax) {
		return cantidadPax != null && cantidadPax > 0 ? cantidadPax : 1;
	}

	private Cotizacion obtenerConRelaciones(Long id) {
		return cotizacionRepository.findDetalleConRelaciones(id)
				.orElseThrow(() -> new NotFoundException("Cotizacion no encontrada con id " + id));
	}

	private Usuario usuarioActual() {
		String username = SecurityContextHolder.getContext().getAuthentication().getName();
		return usuarioRepository.findByUsername(username)
				.orElseThrow(() -> new NotFoundException("Usuario no identificado: " + username));
	}

	private void notificar(String titulo, String mensaje, String detalle) {
		notificacionService.crearParaUsuariosActivos(titulo, mensaje,
				NotificacionService.TIPO_COTIZACION, "/cotizaciones",
				notificacionService.actorActual(), detalle);
	}

	/** Variante que abre y resalta la cotizacion exacta en el modulo. */
	private void notificar(Long id, String accion, String titulo, String mensaje, String detalle) {
		String enlace = "/cotizaciones?destacar=" + id + "&accion=" + accion;
		notificacionService.crearParaUsuariosActivos(titulo, mensaje,
				NotificacionService.TIPO_COTIZACION, enlace,
				notificacionService.actorActual(), detalle);
	}

	/**
	 * Genera el siguiente numero de cotizacion de forma segura entre transacciones
	 * concurrentes. El lock de Postgres se libera solo al terminar la transaccion;
	 * sin el, dos altas simultaneas calculaban el mismo COT-XXXX y una fallaba por
	 * la restriccion unique de la columna numero.
	 */
	private String siguienteNumero() {
		cotizacionRepository.bloquearGeneracionDeNumero(CLAVE_NUMERO_COTIZACION);
		int siguiente = cotizacionRepository.maxSecuenciaNumero() + 1;
		return String.format("COT-%04d", siguiente);
	}

	private CotizacionListaDTO toListaDTO(Cotizacion c, List<CotizacionDetalle> lineas) {
		Set<String> productos = new LinkedHashSet<>();
		String destino = "";
		BigDecimal costoBase = BigDecimal.ZERO;
		for (CotizacionDetalle d : lineas) {
			productos.add(nombreProducto(d));
			if (destino.isBlank()) {
				destino = nombreDestino(d);
			}
			costoBase = costoBase.add(d.getPrecioUnitario().multiply(BigDecimal.valueOf(d.getCantidadPax())));
		}
		BigDecimal precioVenta = calcularPrecioVenta(costoBase, c.getMargenPorcentaje());
		return new CotizacionListaDTO(c.getId(), c.getNumero(), nombreAgencia(c.getAgencia()),
				destino, String.join(" + ", productos), precioVenta, c.getEstado(), c.getFechaCreacion());
	}

	private CotizacionDTO toDTO(Cotizacion c) {
		Map<Long, Promocion> promociones = promocionService.porIds(c.getDetalles().stream()
				.map(CotizacionDetalle::getIdPromocion)
				.filter(Objects::nonNull)
				.collect(Collectors.toSet()));
		List<CotizacionDetalleDTO> lineas = c.getDetalles().stream().map(d -> {
			BigDecimal montoLinea = d.getPrecioUnitario().multiply(BigDecimal.valueOf(d.getCantidadPax()));
			if (d.getTarifa() == null) {
				// Linea de paquete: no tiene servicio, proveedor ni promocion.
				return new CotizacionDetalleDTO(d.getId(), null,
						d.getPaquete() != null ? d.getPaquete().getId() : null,
						nombreProducto(d), nombreDestino(d), "",
						d.getPrecioUnitario(), d.getCantidadPax(), montoLinea,
						d.getPaquete() != null && d.getPaquete().getMoneda() != null
								? d.getPaquete().getMoneda()
								: "PEN",
						d.getPrecioUnitario(), null, null, null);
			}
			Promocion promocion = d.getIdPromocion() != null ? promociones.get(d.getIdPromocion()) : null;
			Tarifa tarifa = d.getTarifa();
			return new CotizacionDetalleDTO(d.getId(), tarifa.getId(), null,
					tarifa.getServicio().getNombre(),
					tarifa.getDestino().getNombre(),
					tarifa.getProveedor().getNombreComercial() != null
							&& !tarifa.getProveedor().getNombreComercial().isBlank()
									? tarifa.getProveedor().getNombreComercial()
									: tarifa.getProveedor().getRazonSocial(),
					d.getPrecioUnitario(), d.getCantidadPax(), montoLinea,
					tarifa.getMoneda(),
					precioBase(d.getPrecioUnitario(), promocion),
					promocion != null ? promocion.getId() : d.getIdPromocion(),
					promocion != null ? promocion.getNombre() : null,
					promocion != null ? promocion.getDescuentoPorcentaje() : null);
		}).toList();
		BigDecimal costoBase = lineas.stream()
				.map(CotizacionDetalleDTO::monto)
				.reduce(BigDecimal.ZERO, BigDecimal::add);
		BigDecimal margenPct = c.getMargenPorcentaje() != null ? c.getMargenPorcentaje() : BigDecimal.ZERO;
		BigDecimal margenMonto = calcularMargen(costoBase, margenPct);
		BigDecimal precioVenta = costoBase.add(margenMonto);

		Set<String> productos = new LinkedHashSet<>();
		c.getDetalles().forEach(d -> productos.add(nombreProducto(d)));
		String destino = c.getDetalles().isEmpty() ? "" : nombreDestino(c.getDetalles().get(0));

		List<CotizacionHistorialDTO> historial = c.getHistorial().stream()
				.map(h -> new CotizacionHistorialDTO(h.getId(),
						h.getEstadoAnterior(), h.getEstadoNuevo(),
						h.getFechaCambio(),
						h.getUsuarioCambio() != null ? h.getUsuarioCambio().getUsername() : null))
				.toList();

		return new CotizacionDTO(c.getId(), c.getNumero(),
				c.getAgencia().getId(), nombreAgencia(c.getAgencia()), c.getAgencia().getRuc(),
				c.getAsesor() != null ? c.getAsesor().getUsername() : null,
				c.getFechaCreacion(), c.getFechaEnvio(), c.getFechaCierre(),
				c.getFechaViaje(), c.getServiciosAdicionales(),
				margenPct, costoBase, margenMonto, precioVenta,
				c.getEstado(), destino, String.join(" + ", productos), precioVenta, lineas, historial);
	}

	private BigDecimal calcularMargen(BigDecimal costoBase, BigDecimal margenPorcentaje) {
		return costoBase.multiply(margenPorcentaje)
				.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
	}

	private BigDecimal calcularPrecioVenta(BigDecimal costoBase, BigDecimal margenPorcentaje) {
		return costoBase.add(calcularMargen(costoBase, margenPorcentaje));
	}

	/** Nombre del producto de una linea, sea tarifa o paquete. */
	private String nombreProducto(CotizacionDetalle detalle) {
		if (detalle.getTarifa() != null) {
			return detalle.getTarifa().getServicio().getNombre();
		}
		return detalle.getPaquete() != null ? detalle.getPaquete().getNombre() : "Producto eliminado";
	}

	/** Destino de una linea, sea tarifa o paquete. */
	private String nombreDestino(CotizacionDetalle detalle) {
		if (detalle.getTarifa() != null) {
			return detalle.getTarifa().getDestino().getNombre();
		}
		Paquete paquete = detalle.getPaquete();
		return paquete != null && paquete.getDestino() != null ? paquete.getDestino().getNombre() : "";
	}

	private String nombreAgencia(Agencia agencia) {
		if (agencia.getNombreComercial() != null && !agencia.getNombreComercial().isBlank()) {
			return agencia.getNombreComercial();
		}
		return agencia.getRazonSocial();
	}
}