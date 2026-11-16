package com.example.demo.modulos.gestionAgencias.service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.modulos.gestionAgencias.dto.AgenciaDTO;
import com.example.demo.modulos.gestionAgencias.dto.AgenciaDetalleDTO;
import com.example.demo.modulos.gestionAgencias.dto.AgenciaListaDTO;
import com.example.demo.modulos.gestionAgencias.dto.AgenciaRequest;
import com.example.demo.modulos.gestionAgencias.dto.KpiAgenciasDTO;
import com.example.demo.modulos.gestionAgencias.entity.Agencia;
import com.example.demo.modulos.gestionAgencias.mapper.AgenciaMapper;
import com.example.demo.modulos.gestionAgencias.repository.AgenciaRepository;
import com.example.demo.modulos.notificaciones.service.NotificacionService;
import com.example.demo.util.Cambios;
import com.example.demo.util.Specifications;

import jakarta.persistence.criteria.Predicate;

@Service
@Transactional(readOnly = true)
public class AgenciaService {

	private static final List<String> CAMPOS_BUSQUEDA =
			List.of("razonSocial", "nombreComercial", "ruc", "contactoNombre");

	private final AgenciaRepository agenciaRepository;
	private final NotificacionService notificacionService;

	public AgenciaService(AgenciaRepository agenciaRepository, NotificacionService notificacionService) {
		this.agenciaRepository = agenciaRepository;
		this.notificacionService = notificacionService;
	}

	public Page<AgenciaListaDTO> listar(String q, String categoria, Boolean activo,
	                                    Boolean soloPrioritarias, Pageable pageable) {
		Specification<Agencia> spec = construirFiltros(q, categoria, activo, soloPrioritarias);
		return agenciaRepository.findAll(spec, pageable).map(AgenciaMapper::toListaDTO);
	}

	public KpiAgenciasDTO kpis() {
		return new KpiAgenciasDTO(
				agenciaRepository.count(),
				agenciaRepository.countByActivoTrue(),
				agenciaRepository.countByEsPrioritariaTrue(),
				agenciaRepository.countRegistradasEsteMes());
	}

	public List<String> categorias() {
		return agenciaRepository.findCategorias();
	}

	public List<AgenciaListaDTO> listarActivas() {
		return agenciaRepository.findByActivoTrueOrderByNombreComercialAsc().stream()
				.map(AgenciaMapper::toListaDTO)
				.toList();
	}

	/**
	 * Version resumida que consumen cotizaciones y ventas.
	 */
	public List<AgenciaDTO> listarActivasRef() {
		return agenciaRepository.findByActivoTrueOrderByNombreComercialAsc().stream()
				.map(AgenciaMapper::toRefDTO)
				.toList();
	}

	public AgenciaDetalleDTO detalle(Long id) {
		return AgenciaMapper.toDetalleDTO(obtener(id));
	}

	/**
	 * Entidad completa, para que otros modulos resuelvan la relacion sin
	 * conocer la tabla de agencias.
	 */
	public Agencia obtener(Long id) {
		return agenciaRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
						"Agencia no encontrada"));
	}

	@Transactional
	public AgenciaDetalleDTO crear(AgenciaRequest request) {
		validarRuc(request.ruc(), null);
		Agencia agencia = new Agencia();
		AgenciaMapper.aplicar(agencia, request);
		Agencia guardada = agenciaRepository.save(agencia);
		notificar(guardada.getId(), "CREADO", "Nueva agencia: " + AgenciaMapper.nombre(guardada),
				"Se registró la agencia " + AgenciaMapper.nombre(guardada) + ".",
				detalleAlta(guardada));
		return AgenciaMapper.toDetalleDTO(guardada);
	}

	@Transactional
	public AgenciaDetalleDTO actualizar(Long id, AgenciaRequest request) {
		validarRuc(request.ruc(), id);
		Agencia agencia = obtener(id);

		String razonSocialAnterior = agencia.getRazonSocial();
		String nombreComercialAnterior = agencia.getNombreComercial();
		String rucAnterior = agencia.getRuc();
		String categoriaAnterior = agencia.getCategoria();
		String contactoAnterior = agencia.getContactoNombre();
		String telefonoAnterior = agencia.getContactoTelefono();
		String correoAnterior = agencia.getContactoEmail();
		String ciudadAnterior = agencia.getCiudad();
		String ejecutivoAnterior = agencia.getEjecutivoAsignado();
		boolean prioritariaAnterior = agencia.isEsPrioritaria();
		boolean activaAnterior = agencia.isActivo();

		AgenciaMapper.aplicar(agencia, request);
		Agencia guardada = agenciaRepository.save(agencia);

		String detalle = new Cambios()
				.add("Razón social", razonSocialAnterior, guardada.getRazonSocial())
				.add("Nombre comercial", nombreComercialAnterior, guardada.getNombreComercial())
				.add("RUC", rucAnterior, guardada.getRuc())
				.add("Categoría", categoriaAnterior, guardada.getCategoria())
				.add("Persona de contacto", contactoAnterior, guardada.getContactoNombre())
				.add("Teléfono", telefonoAnterior, guardada.getContactoTelefono())
				.add("Email", correoAnterior, guardada.getContactoEmail())
				.add("Ciudad", ciudadAnterior, guardada.getCiudad())
				.add("Ejecutivo asignado", ejecutivoAnterior, guardada.getEjecutivoAsignado())
				.add("Prioritaria", prioritariaAnterior, guardada.isEsPrioritaria())
				.add("Estado", activaAnterior ? "Activa" : "Inactiva", guardada.isActivo() ? "Activa" : "Inactiva")
				.toString();

		notificar(guardada.getId(), "ACTUALIZADO", "Agencia actualizada: " + AgenciaMapper.nombre(guardada),
				"Se actualizaron los datos de la agencia " + AgenciaMapper.nombre(guardada) + ".",
				detalle.isBlank() ? "No se detectaron cambios visibles." : detalle);
		return AgenciaMapper.toDetalleDTO(guardada);
	}

	/**
	 * Baja logica: una agencia con cotizaciones o ventas no se puede borrar
	 * fisicamente sin romper esos registros (igual que proveedores).
	 */
	@Transactional
	public void eliminar(Long id) {
		Agencia agencia = obtener(id);
		agencia.setActivo(false);
		agenciaRepository.save(agencia);
		notificar(id, "NEGATIVO", "Agencia desactivada: " + AgenciaMapper.nombre(agencia),
				"La agencia " + AgenciaMapper.nombre(agencia) + " fue desactivada.",
				"Estado: Inactiva (antes Activa) · RUC: " + agencia.getRuc());
	}

	@Transactional
	public void activar(Long id) {
		Agencia agencia = obtener(id);
		agencia.setActivo(true);
		agenciaRepository.save(agencia);
		notificar(id, "POSITIVO", "Agencia reactivada: " + AgenciaMapper.nombre(agencia),
				"La agencia " + AgenciaMapper.nombre(agencia) + " volvió a estar activa.",
				"Estado: Activa (antes Inactiva) · RUC: " + agencia.getRuc());
	}

	/** Detalle de un alta: todos los campos con su valor actual. */
	private String detalleAlta(Agencia agencia) {
		return new Cambios()
				.addForzado("Razón social", null, agencia.getRazonSocial())
				.addForzado("Nombre comercial", null, agencia.getNombreComercial())
				.addForzado("RUC", null, agencia.getRuc())
				.addForzado("Categoría", null, agencia.getCategoria())
				.addForzado("Persona de contacto", null, agencia.getContactoNombre())
				.addForzado("Teléfono", null, agencia.getContactoTelefono())
				.addForzado("Email", null, agencia.getContactoEmail())
				.addForzado("Ciudad", null, agencia.getCiudad())
				.addForzado("Ejecutivo asignado", null, agencia.getEjecutivoAsignado())
				.addForzado("Prioritaria", null, agencia.isEsPrioritaria())
				.addForzado("Estado", null, agencia.isActivo() ? "Activa" : "Inactiva")
				.toString();
	}

	@Transactional
	public void actualizarLogo(Long id, MultipartFile archivo) {
		Agencia agencia = obtener(id);
		try {
			agencia.setLogo(archivo.getBytes());
			agencia.setLogoContentType(archivo.getContentType());
			agencia.setLogoNombre(archivo.getOriginalFilename());
			agenciaRepository.save(agencia);
		} catch (IOException e) {
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
					"Error al procesar el archivo del logo", e);
		}
	}

	private void notificar(String titulo, String mensaje, String detalle) {
		notificacionService.crearParaUsuariosActivos(titulo, mensaje,
				NotificacionService.TIPO_AGENCIA, "/gestion-agencias",
				notificacionService.actorActual(), detalle);
	}

	/** Variante que abre y resalta la agencia exacta en el modulo. */
	private void notificar(Long id, String accion, String titulo, String mensaje, String detalle) {
		String enlace = "/gestion-agencias?destacar=" + id + "&accion=" + accion;
		notificacionService.crearParaUsuariosActivos(titulo, mensaje,
				NotificacionService.TIPO_AGENCIA, enlace,
				notificacionService.actorActual(), detalle);
	}

	private void validarRuc(String ruc, Long idExcluido) {
		boolean existe = (idExcluido == null)
				? agenciaRepository.existsByRuc(ruc)
				: agenciaRepository.existsByRucAndIdNot(ruc, idExcluido);
		if (existe) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
					"Ya existe una agencia registrada con el RUC " + ruc);
		}
	}

	private Specification<Agencia> construirFiltros(String q, String categoria, Boolean activo,
	                                                Boolean soloPrioritarias) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();

			if (StringUtils.hasText(q)) {
				predicates.add(Specifications.algunoContiene(cb, root, q, CAMPOS_BUSQUEDA));
			}
			if (StringUtils.hasText(categoria)) {
				predicates.add(cb.equal(cb.lower(root.get("categoria")),
						categoria.trim().toLowerCase(Locale.ROOT)));
			}
			if (activo != null) {
				predicates.add(cb.equal(root.get("activo"), activo));
			}
			if (Boolean.TRUE.equals(soloPrioritarias)) {
				predicates.add(cb.isTrue(root.get("esPrioritaria")));
			}

			return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
		};
	}
}