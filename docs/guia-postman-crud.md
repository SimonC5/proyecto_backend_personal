# Guía de pruebas CRUD en Postman

Base URL de Gestión:

```text
https://proyecto-backend-personal-1.onrender.com
```

En Postman, abre la colección **Backend gestión de personal SENA**. Antes de probar estos endpoints, ejecuta **Autenticación → Login** para que las solicitudes protegidas usen la variable `token`. Usa IDs que devuelvan las solicitudes de creación; no asumas que los IDs de ejemplo existen.

## Personas

En **Gestión - Personas**:

| Acción | Solicitud en la colección | Método y URL |
|---|---|---|
| Listar | Listar personas | `GET https://proyecto-backend-personal-1.onrender.com/api/usuarios` |
| Crear | Crear persona | `POST https://proyecto-backend-personal-1.onrender.com/api/usuarios` |
| Consultar una persona | Detalle persona | `GET https://proyecto-backend-personal-1.onrender.com/api/usuarios/{personaId}` |
| Actualizar | Actualizar persona | `PUT https://proyecto-backend-personal-1.onrender.com/api/usuarios/{personaId}` |
| Consultar datos para el PDF | Datos completos para reporte | `GET https://proyecto-backend-personal-1.onrender.com/api/usuarios/reporte` |
| Eliminar lógicamente | Eliminar persona (borrado lógico) | `DELETE https://proyecto-backend-personal-1.onrender.com/api/usuarios/{personaId}` |

## Teléfonos

En **Gestión - Teléfonos**:

| Acción | Solicitud en la colección | Método y URL |
|---|---|---|
| Listar | Listar teléfonos | `GET https://proyecto-backend-personal-1.onrender.com/api/telefonos` |
| Listar por persona | Teléfonos por persona | `GET https://proyecto-backend-personal-1.onrender.com/api/telefonos/usuario/{personaId}` |
| Crear | Crear teléfono | `POST https://proyecto-backend-personal-1.onrender.com/api/telefonos` |
| Actualizar | Actualizar teléfono | `PUT https://proyecto-backend-personal-1.onrender.com/api/telefonos/{telefonoId}` |
| Eliminar | Eliminar teléfono | `DELETE https://proyecto-backend-personal-1.onrender.com/api/telefonos/{telefonoId}` |

## Redes sociales

En **Gestión - Redes sociales**:

| Acción | Solicitud en la colección | Método y URL |
|---|---|---|
| Listar | Listar redes sociales | `GET https://proyecto-backend-personal-1.onrender.com/api/redes-sociales` |
| Crear | Crear red social | `POST https://proyecto-backend-personal-1.onrender.com/api/redes-sociales` |
| Actualizar | Actualizar red social | `PUT https://proyecto-backend-personal-1.onrender.com/api/redes-sociales/{redSocialId}` |
| Eliminar | Eliminar red social | `DELETE https://proyecto-backend-personal-1.onrender.com/api/redes-sociales/{redSocialId}` |

## Perfiles sociales

En **Gestión - Perfiles sociales**:

| Acción | Solicitud en la colección | Método y URL |
|---|---|---|
| Listar | Listar perfiles sociales | `GET https://proyecto-backend-personal-1.onrender.com/api/perfiles-sociales` |
| Listar por persona | Perfiles por persona | `GET https://proyecto-backend-personal-1.onrender.com/api/perfiles-sociales/usuario/{personaId}` |
| Crear | Crear perfil social | `POST https://proyecto-backend-personal-1.onrender.com/api/perfiles-sociales` |
| Actualizar | Actualizar perfil social | `PUT https://proyecto-backend-personal-1.onrender.com/api/perfiles-sociales/{redSocialId}/{personaId}` |
| Eliminar | Eliminar perfil social | `DELETE https://proyecto-backend-personal-1.onrender.com/api/perfiles-sociales/{redSocialId}/{personaId}` |

## Orden recomendado

1. En **Gestión - Personas**, crea una persona y guarda su ID como `personaId`.
2. En **Gestión - Teléfonos**, crea un teléfono asociado a `personaId`.
3. En **Gestión - Redes sociales**, crea una red y guarda su ID como `redSocialId`.
4. En **Gestión - Perfiles sociales**, crea un perfil con `personaId` y `redSocialId`.
5. Prueba las solicitudes de consulta y actualización correspondientes.

Las operaciones **Eliminar** modifican datos reales en Render. No las ejecutes salvo que quieras eliminar los registros de prueba. No compartas contraseñas, códigos, tokens ni respuestas que incluyan datos personales.
