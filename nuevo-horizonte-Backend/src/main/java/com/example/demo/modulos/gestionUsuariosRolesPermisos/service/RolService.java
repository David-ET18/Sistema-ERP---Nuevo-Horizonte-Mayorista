package com.example.demo.modulos.gestionUsuariosRolesPermisos.service;

import com.example.demo.modulos.ModuloCatalogo;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.dto.PermisoRequest;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.dto.RolDTO;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.dto.RolRequest;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.entity.Rol;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.entity.RolPermiso;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.entity.UsuarioRol;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.mapper.RolMapper;
import com.example.demo.modulos.gestionUsuariosRolesPermisos.repository.RolRepository;
import com.example.demo.modulos.notificaciones.service.NotificacionService;
import com.example.demo.exception.BusinessException;
import com.example.demo.exception.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class RolService {

	private static final List<String> PALETA = Arrays.asList(
			"#2563eb", "#7c3aed", "#059669", "#d97706", "#0ea5e9", "#dc2626");

	private final RolRepository rolRepository;
	private final NotificacionService notificacionService;

	public RolService(RolRepository rolRepository, NotificacionService notificacionService) {
		this.rolRepository = rolRepository;
		this.notificacionService = notificacionService;
	}

	@Transactional(readOnly = true)
	public List<RolDTO> listar() {
		return rolRepository.findAll().stream()
				.map(RolMapper::toDTO)
				.toList();
	}

	@Transactional(readOnly = true)
	public RolDTO obtener(Long id) {
		return RolMapper.toDTO(obtenerRol(id));
	}

	@Transactional
	public RolDTO crear(RolRequest request) {
		if (rolRepository.existsByNombre(request.nombre())) {
			throw new BusinessException("El rol ya existe");
		}

		Rol rol = new Rol();
		rol.setNombre(request.nombre());
		rol.setDescripcion(request.descripcion());
		rol.setColor(normalizarColor(request.color(), request.nombre()));
		rol.setActivo(request.activo() == null || request.activo());
		rol.setFechaCreacion(LocalDateTime.now());
		rol.setFechaActualizacion(LocalDateTime.now());

		cargarPermisos(rol, request);
		Rol guardado = rolRepository.save(rol);
		List<String> modulos = guardado.getRolPermisos().stream()
				.map(RolPermiso::getModulo)
				.sorted()
				.toList();
		notificacionService.crearParaUsuariosActivos(
				"Nuevo rol creado",
				"Se creó el rol \u00AB" + guardado.getNombre() + "\u00BB.",
				NotificacionService.TIPO_ROL,
				"/gestion-usuarios-roles-permisos/roles",
				notificacionService.actorActual(),
				"Rol: " + guardado.getNombre()
						+ " · Módulos: " + (modulos.isEmpty() ? "ninguno" : String.join(", ", modulos)));
		return RolMapper.toDTO(guardado);
	}

	@Transactional
	public RolDTO actualizar(Long id, RolRequest request) {
		Rol rol = obtenerRol(id);

		rolRepository.findByNombre(request.nombre()).ifPresent(existente -> {
			if (!existente.getId().equals(id)) {
				throw new BusinessException("El rol ya existe");
			}
		});

		rol.setNombre(request.nombre());
		rol.setDescripcion(request.descripcion());
		if (request.color() != null && !request.color().isBlank()) {
			rol.setColor(request.color());
		}
		if (request.activo() != null) {
			if (rol.isEsSistema() && !request.activo()) {
				throw new BusinessException("No se puede desactivar un rol del sistema");
			}
			rol.setActivo(request.activo());
		}
		rol.setFechaActualizacion(LocalDateTime.now());

		Map<String, String> antesPermisos = null;
		boolean cambioPermisos = false;
		if (request.permisos() != null) {
			antesPermisos = snapshotPermisos(rol.getRolPermisos());
			rol.getRolPermisos().clear();
			cargarPermisos(rol, request);
			cambioPermisos = !antesPermisos.equals(snapshotPermisos(rol.getRolPermisos()));
		}
		else {
			rol.getRolPermisos().clear();
			cargarPermisos(rol, request);
		}

		RolDTO dto = RolMapper.toDTO(rol);
		// Solo avisamos a los usuarios que tienen este rol: son quien se ve
		// afectado por el cambio de permisos (ver "solo ver las actualizaciones
		// a las personas con el rol modificado").
		if (cambioPermisos && !rol.getUsuarioRoles().isEmpty()) {
			notificacionService.crearParaUsuarios(
					rol.getUsuarioRoles().stream().map(UsuarioRol::getUsuario).toList(),
					"Permisos actualizados",
					"Se actualizaron los permisos del rol \u00AB" + rol.getNombre() + "\u00BB",
					NotificacionService.TIPO_PERMISOS,
					null,
					notificacionService.actorActual(),
					describirCambios(antesPermisos, snapshotPermisos(rol.getRolPermisos())));
		}
		return dto;
	}

	@Transactional
	public void eliminar(Long id) {
		Rol rol = obtenerRol(id);
		if (rol.isEsSistema()) {
			throw new BusinessException("No se puede eliminar un rol del sistema");
		}
		if (!rol.getUsuarioRoles().isEmpty()) {
			throw new BusinessException("No se puede eliminar un rol asignado a usuarios");
		}
		rolRepository.delete(rol);
	}

	private Rol obtenerRol(Long id) {
		return rolRepository.findById(id)
				.orElseThrow(() -> new NotFoundException("Rol no encontrado con id " + id));
	}

	/**
	 * Carga los permisos del rol validando cada "modulo" contra el catalogo real
	 * de la aplicacion ({@link ModuloCatalogo}), no texto libre: un modulo
	 * inexistente o mal escrito aqui es la misma vulnerabilidad que dejar que
	 * cualquiera escriba a mano la clave que protege rutas y endpoints (ver
	 * PermisoEvaluator). Tambien rechaza modulos repetidos: dos filas para el
	 * mismo modulo en un rol son ambiguas (PermisoEvaluator.anyMatch dejaria
	 * ganar la mas permisiva sin que sea obvio para quien edita el rol).
	 */
	private void cargarPermisos(Rol rol, RolRequest request) {
		if (request.permisos() == null) {
			return;
		}
		Set<String> modulosVistos = new HashSet<>();
		for (PermisoRequest permiso : request.permisos()) {
			if (permiso == null || permiso.modulo() == null || permiso.modulo().isBlank()) {
				continue;
			}
			String modulo = permiso.modulo().trim();
			if (!ModuloCatalogo.existe(modulo)) {
				throw new BusinessException("El modulo '" + modulo + "' no existe en el catalogo del sistema");
			}
			if (!modulosVistos.add(modulo)) {
				throw new BusinessException("El modulo '" + modulo + "' esta duplicado en los permisos del rol");
			}

			RolPermiso rolPermiso = new RolPermiso();
			rolPermiso.setRol(rol);
			rolPermiso.setModulo(modulo);
			rolPermiso.setPuedeLeer(Boolean.TRUE.equals(permiso.puedeLeer()));
			rolPermiso.setPuedeCrear(Boolean.TRUE.equals(permiso.puedeCrear()));
			rolPermiso.setPuedeActualizar(Boolean.TRUE.equals(permiso.puedeActualizar()));
			rolPermiso.setPuedeEliminar(Boolean.TRUE.equals(permiso.puedeEliminar()));
			rol.getRolPermisos().add(rolPermiso);
		}
	}

	/**
	 * Representa cada permiso del rol como modulo + acciones legibles. Sirve
	 * para comparar los permisos antes y despues de una edicion, notificar solo
	 * cuando realmente cambiaron y describir el antes/despues.
	 */
	private Map<String, String> snapshotPermisos(Collection<RolPermiso> permisos) {
		Map<String, String> mapa = new LinkedHashMap<>();
		for (RolPermiso rp : permisos) {
			mapa.put(rp.getModulo(), describirPermiso(rp));
		}
		return mapa;
	}

	private String describirPermiso(RolPermiso rp) {
		List<String> acciones = new ArrayList<>();
		if (rp.isPuedeLeer()) {
			acciones.add("ver");
		}
		if (rp.isPuedeCrear()) {
			acciones.add("crear");
		}
		if (rp.isPuedeActualizar()) {
			acciones.add("editar");
		}
		if (rp.isPuedeEliminar()) {
			acciones.add("eliminar");
		}
		return acciones.isEmpty() ? "sin acciones" : String.join(", ", acciones);
	}

	private String describirCambios(Map<String, String> antes, Map<String, String> despues) {
		if (antes == null || despues == null) {
			return null;
		}
		List<String> cambios = new ArrayList<>();
		for (Map.Entry<String, String> entrada : despues.entrySet()) {
			String previo = antes.get(entrada.getKey());
			if (previo == null) {
				cambios.add("Se agregó el módulo \u00AB" + entrada.getKey() + "\u00BB ("
						+ entrada.getValue() + ")");
			}
			else if (!previo.equals(entrada.getValue())) {
				cambios.add("En \u00AB" + entrada.getKey() + "\u00BB ahora puede " + entrada.getValue());
			}
		}
		for (String modulo : antes.keySet()) {
			if (!despues.containsKey(modulo)) {
				cambios.add("Se quitó el módulo \u00AB" + modulo + "\u00BB");
			}
		}
		return cambios.isEmpty() ? null : String.join(". ", cambios) + ".";
	}

	private String normalizarColor(String color, String nombre) {
		if (color != null && !color.isBlank()) {
			return color;
		}
		int indice = Math.abs(nombre.hashCode()) % PALETA.size();
		return PALETA.get(indice);
	}
}