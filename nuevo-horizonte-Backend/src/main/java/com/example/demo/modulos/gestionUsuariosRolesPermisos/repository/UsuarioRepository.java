package com.example.demo.modulos.gestionUsuariosRolesPermisos.repository;

import com.example.demo.modulos.gestionUsuariosRolesPermisos.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

	List<Usuario> findByActivoTrue();

	/**
	 * Usuarios activos que pertenecen a un rol concreto. Se usa para dirigir
	 * avisos sensibles (por ejemplo, la creación de usuarios) a administración.
	 */
	@Query("select distinct u from Usuario u "
			+ "join u.usuarioRoles ur join ur.rol r "
			+ "where u.activo = true and r.activo = true and r.nombre = :nombre")
	List<Usuario> findActivosPorRol(@org.springframework.data.repository.query.Param("nombre") String nombre);

	/**
	 * Alternativa cuando el rol de administración fue renombrado: usuarios
	 * activos con algún permiso sobre el módulo indicado.
	 */
	@Query("select distinct u from Usuario u "
			+ "join u.usuarioRoles ur join ur.rol r join r.rolPermisos rp "
			+ "where u.activo = true and r.activo = true and rp.modulo = :modulo "
			+ "and (rp.puedeLeer = true or rp.puedeCrear = true "
			+ "or rp.puedeActualizar = true or rp.puedeEliminar = true)")
	List<Usuario> findActivosConPermisoModulo(@org.springframework.data.repository.query.Param("modulo") String modulo);

	Optional<Usuario> findByUsername(String username);

	Optional<Usuario> findByEmail(String email);

	boolean existsByUsername(String username);

	boolean existsByEmail(String email);
}