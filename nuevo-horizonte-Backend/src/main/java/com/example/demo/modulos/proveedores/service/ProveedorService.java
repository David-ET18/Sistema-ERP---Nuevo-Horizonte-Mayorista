package com.example.demo.modulos.proveedores.service;

import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.modulos.catalogo.dto.DestinoDTO;
import com.example.demo.modulos.catalogo.entity.Destino;
import com.example.demo.modulos.catalogo.mapper.DestinoMapper;
import com.example.demo.modulos.catalogo.repository.DestinoRepository;
import com.example.demo.modulos.catalogo.repository.ServicioRepository;
import com.example.demo.modulos.notificaciones.service.NotificacionService;
import com.example.demo.modulos.proveedores.dto.KpiProveedoresDTO;
import com.example.demo.modulos.proveedores.dto.ProveedorDTO;
import com.example.demo.modulos.proveedores.dto.ProveedorDetalleDTO;
import com.example.demo.modulos.proveedores.dto.ProveedorListaDTO;
import com.example.demo.modulos.proveedores.dto.ProveedorRequest;
import com.example.demo.modulos.proveedores.entity.Proveedor;
import com.example.demo.modulos.proveedores.mapper.ProveedorMapper;
import com.example.demo.modulos.proveedores.repository.ProveedorRepository;
import com.example.demo.util.Cambios;
import com.example.demo.util.Specifications;

import jakarta.persistence.criteria.Predicate;

@Service
@Transactional(readOnly = true)
public class ProveedorService {

	private static final List<String> CAMPOS_BUSQUEDA =
			List.of("razonSocial", "nombreComercial", "ruc", "contactoNombre");

	private final ProveedorRepository proveedorRepository;
	private final DestinoRepository destinoRepository;
	private final ServicioRepository servicioRepository;
	private final NotificacionService notificacionService;

	public ProveedorService(ProveedorRepository proveedorRepository, DestinoRepository destinoRepository,
			ServicioRepository servicioRepository, NotificacionService notificacionService) {
		this.proveedorRepository = proveedorRepository;
		this.destinoRepository = destinoRepository;
		this.servicioRepository = servicioRepository;
		this.notificacionService = notificacionService;
	}

	public Page<ProveedorListaDTO> listar(String q, String tipoProveedor, Boolean activo, Long destinoId,
			Pageable pageable) {
		Specification<Proveedor> spec = construirFiltros(q, tipoProveedor, activo, destinoId);
		return proveedorRepository.findAll(spec, pageable).map(ProveedorMapper::toListaDTO);
	}

	public KpiProveedoresDTO kpis() {
		return new KpiProveedoresDTO(
				proveedorRepository.countByActivoTrue(),
				proveedorRepository.countRegistradosEsteMes(),
				proveedorRepository.countSinTarifas());
	}

	/**
	 * Categorias de servicio activas del catalogo, mas los tipos que ya usan
	 * proveedores existentes (para no perder valores historicos).
	 */
	public List<String> tiposServicio() {
		TreeSet<String> tipos = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
		tipos.addAll(servicioRepository.findCategoriasActivas());
		tipos.addAll(proveedorRepository.findTiposServicio());
		return new ArrayList<>(tipos);
	}

	public List<String> condicionesComerciales() {
		return ProveedorMapper.CONDICIONES_COMERCIALES;
	}

	public List<DestinoDTO> destinos() {
		return destinoRepository.findByActivoTrueOrderByNombreAsc().stream()
				.map(DestinoMapper::toDTO)
				.toList();
	}

	public List<ProveedorDTO> listarActivos() {
		return proveedorRepository.findByActivoTrueOrderByRazonSocialAsc().stream()
				.map(ProveedorMapper::toRefDTO)
				.toList();
	}

	public ProveedorDetalleDTO detalle(Long id) {
		return ProveedorMapper.toDetalleDTO(obtener(id));
	}

	/**
	 * Entidad completa, para que otros modulos (tarifas) resuelvan la relacion
	 * sin conocer la tabla de proveedores.
	 */
	public Proveedor obtener(Long id) {
		return proveedorRepository.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
						"Proveedor no encontrado"));
	}

	@Transactional
	public ProveedorDetalleDTO crear(ProveedorRequest request) {
		validarRuc(request.ruc(), null);
		Proveedor proveedor = new Proveedor();
		ProveedorMapper.aplicar(proveedor, request, resolverDestino(request.destinoId()));
		Proveedor guardado = proveedorRepository.save(proveedor);
		notificar(guardado.getId(), "CREADO", "Nuevo proveedor: " + ProveedorMapper.nombre(guardado),
				"Se registró el proveedor " + ProveedorMapper.nombre(guardado) + ".",
				detalleAlta(guardado));
		return ProveedorMapper.toDetalleDTO(guardado);
	}

	@Transactional
	public ProveedorDetalleDTO actualizar(Long id, ProveedorRequest request) {
		validarRuc(request.ruc(), id);
		Proveedor proveedor = obtener(id);

		String razonSocialAnterior = proveedor.getRazonSocial();
		String nombreComercialAnterior = proveedor.getNombreComercial();
		String rucAnterior = proveedor.getRuc();
		String tipoAnterior = proveedor.getTipoProveedor();
		String contactoAnterior = proveedor.getContactoNombre();
		String telefonoAnterior = proveedor.getContactoTelefono();
		String correoAnterior = proveedor.getContactoEmail();
		String destinoAnterior = nombreDestino(proveedor);
		String condicionesAnterior = proveedor.getCondicionesComerciales();
		boolean activoAnterior = proveedor.isActivo();

		ProveedorMapper.aplicar(proveedor, request, resolverDestino(request.destinoId()));
		Proveedor guardado = proveedorRepository.save(proveedor);

		String detalle = new Cambios()
				.add("Razón social", razonSocialAnterior, guardado.getRazonSocial())
				.add("Nombre comercial", nombreComercialAnterior, guardado.getNombreComercial())
				.add("RUC", rucAnterior, guardado.getRuc())
				.add("Tipo", tipoAnterior, guardado.getTipoProveedor())
				.add("Persona de contacto", contactoAnterior, guardado.getContactoNombre())
				.add("Teléfono", telefonoAnterior, guardado.getContactoTelefono())
				.add("Correo", correoAnterior, guardado.getContactoEmail())
				.add("Destino", destinoAnterior, nombreDestino(guardado))
				.add("Condiciones comerciales", condicionesAnterior, guardado.getCondicionesComerciales())
				.add("Estado", activoAnterior ? "Activo" : "Inactivo", guardado.isActivo() ? "Activo" : "Inactivo")
				.toString();

		notificar(guardado.getId(), "ACTUALIZADO", "Proveedor actualizado: " + ProveedorMapper.nombre(guardado),
				"Se actualizaron los datos del proveedor " + ProveedorMapper.nombre(guardado) + ".",
				detalle.isBlank() ? "No se detectaron cambios visibles." : detalle);
		return ProveedorMapper.toDetalleDTO(guardado);
	}

	/**
	 * Baja logica: un proveedor con tarifas (historicas o vigentes) no se puede
	 * borrar fisicamente sin romper esos registros, asi que "eliminar" solo lo
	 * desactiva. Mismo criterio que UsuarioService.desactivar.
	 */
	@Transactional
	public void eliminar(Long id) {
		Proveedor proveedor = obtener(id);
		proveedor.setActivo(false);
		proveedorRepository.save(proveedor);
		notificar(id, "NEGATIVO", "Proveedor desactivado: " + ProveedorMapper.nombre(proveedor),
				"El proveedor " + ProveedorMapper.nombre(proveedor) + " fue desactivado.",
				"Estado: Inactivo (antes Activo) · RUC: " + proveedor.getRuc());
	}

	@Transactional
	public void activar(Long id) {
		Proveedor proveedor = obtener(id);
		proveedor.setActivo(true);
		proveedorRepository.save(proveedor);
		notificar(id, "POSITIVO", "Proveedor reactivado: " + ProveedorMapper.nombre(proveedor),
				"El proveedor " + ProveedorMapper.nombre(proveedor) + " volvió a estar activo.",
				"Estado: Activo (antes Inactivo) · RUC: " + proveedor.getRuc());
	}

	/** Detalle de un alta: todos los campos con su valor actual. */
	private String detalleAlta(Proveedor proveedor) {
		return new Cambios()
				.addForzado("Razón social", null, proveedor.getRazonSocial())
				.addForzado("Nombre comercial", null, proveedor.getNombreComercial())
				.addForzado("RUC", null, proveedor.getRuc())
				.addForzado("Tipo", null, proveedor.getTipoProveedor())
				.addForzado("Persona de contacto", null, proveedor.getContactoNombre())
				.addForzado("Teléfono", null, proveedor.getContactoTelefono())
				.addForzado("Correo", null, proveedor.getContactoEmail())
				.addForzado("Destino", null, nombreDestino(proveedor))
				.addForzado("Condiciones comerciales", null, proveedor.getCondicionesComerciales())
				.addForzado("Estado", null, proveedor.isActivo() ? "Activo" : "Inactivo")
				.toString();
	}

	private String nombreDestino(Proveedor proveedor) {
		return proveedor.getDestino() != null ? proveedor.getDestino().getNombre() : null;
	}

	private Destino resolverDestino(Long destinoId) {
		if (destinoId == null) {
			return null;
		}
		return destinoRepository.findById(destinoId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
						"Destino no encontrado"));
	}

	private void notificar(String titulo, String mensaje, String detalle) {
		notificacionService.crearParaUsuariosActivos(titulo, mensaje,
				NotificacionService.TIPO_PROVEEDOR, "/proveedores",
				notificacionService.actorActual(), detalle);
	}

	/** Variante que abre y resalta el proveedor exacto en el modulo. */
	private void notificar(Long id, String accion, String titulo, String mensaje, String detalle) {
		String enlace = "/proveedores?destacar=" + id + "&accion=" + accion;
		notificacionService.crearParaUsuariosActivos(titulo, mensaje,
				NotificacionService.TIPO_PROVEEDOR, enlace,
				notificacionService.actorActual(), detalle);
	}

	private void validarRuc(String ruc, Long idExcluido) {
		boolean existe = (idExcluido == null)
				? proveedorRepository.existsByRuc(ruc)
				: proveedorRepository.existsByRucAndIdNot(ruc, idExcluido);
		if (existe) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
					"Ya existe un proveedor registrado con el RUC " + ruc);
		}
	}

	private Specification<Proveedor> construirFiltros(String q, String tipoProveedor, Boolean activo,
			Long destinoId) {
		return (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();

			if (StringUtils.hasText(q)) {
				predicates.add(Specifications.algunoContiene(cb, root, q, CAMPOS_BUSQUEDA));
			}
			if (StringUtils.hasText(tipoProveedor)) {
				predicates.add(Specifications.igual(cb, root.get("tipoProveedor"), tipoProveedor));
			}
			if (activo != null) {
				predicates.add(cb.equal(root.get("activo"), activo));
			}
			if (destinoId != null) {
				predicates.add(cb.equal(root.get("destino").get("id"), destinoId));
			}

			return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new Predicate[0]));
		};
	}
}
