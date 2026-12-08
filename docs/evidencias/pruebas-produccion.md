# Pruebas contra el despliegue en Render

**Fecha:** 2026-12-08, 19:40 UTC.
**Origen de las peticiones:** navegador, desde la app web en `http://localhost:8081`. Así también se verifica que CORS permite a la app llamar a los servicios desplegados.
**Servicios:** autenticación `…-tyye.onrender.com`, gestión `…-1.onrender.com`, reportes `…-2.onrender.com`.

Estas pruebas no necesitan sesión ni datos personales. Los flujos con sesión (CRUD, PDF, OAuth) están en las capturas de esta carpeta.

| # | Prueba | Método y ruta | HTTP | Respuesta |
|---|---|---|---|---|
| 1 | Salud de autenticación | `GET /` | 200 | `{"servicio":"autenticacion","estado":"activo"}` |
| 2 | Salud de gestión | `GET /` | 200 | `{"servicio":"gestion","estado":"activo"}` |
| 3 | Salud de reportes | `GET /` | 200 | `{"servicio":"reportes","estado":"activo"}` |
| 4 | Gestión sin token | `GET /api/usuarios` | 401 | `{"error":"Sesión requerida","detalles":[]}` |
| 5 | Gestión con token inválido | `GET /api/usuarios` | 401 | `{"error":"Token inválido o vencido","detalles":[]}` |
| 6 | Reportes sin token | `GET /api/reportes/personas` | 401 | `{"error":"Sesión requerida","detalles":[]}` |
| 7 | Perfil sin token | `GET /api/auth/perfil` | 401 | `{"error":"Sesión requerida","detalles":[]}` |
| 8 | Registro con correo inválido | `POST /api/auth/registro` | 400 | `{"error":"Correo inválido","detalles":["correo"]}` |
| 9 | Registro con contraseña débil | `POST /api/auth/registro` | 400 | `{"error":"La contraseña requiere 8 caracteres, mayúscula, minúscula y número","detalles":["password"]}` |
| 10 | Login con correo inválido | `POST /api/auth/login` | 400 | `{"error":"Correo inválido","detalles":["correo"]}` |
| 11 | Login con credenciales incorrectas | `POST /api/auth/login` | 401 | `{"error":"Correo o contraseña incorrectos","detalles":[]}` |
| 12 | Verificar con código mal formado | `POST /api/auth/verificar` | 400 | `{"error":"El código debe contener seis dígitos","detalles":["codigo"]}` |
| 13 | Canje OAuth con código inválido | `POST /api/auth/oauth/token` | 400 | `{"error":"Código OAuth inválido, vencido o ya utilizado","detalles":[]}` |
| 14 | OAuth con `redirect_uri` no permitida | `GET /api/auth/google?redirect_uri=…` | 400 | `{"error":"redirect_uri no está permitida…","detalles":["redirect_uri"]}` |
| 15 | JSON mal formado | `POST /api/auth/login` | 400 | `{"error":"El cuerpo debe ser JSON válido","detalles":["body"]}` |
| 16 | Ruta inexistente | `GET /no-existe` (gestión) | 404 | `{"error":"Ruta no encontrada","detalles":[]}` |
| 17 | Inicio OAuth Google con retorno a la app | `GET /api/auth/google?redirect_uri=http://localhost:8081/oauth-callback` | 302 | Redirige a `accounts.google.com` con `state` (verificado el 2026-12-07) |
| 18 | Inicio OAuth Facebook | `GET /api/auth/facebook?redirect_uri=…` | 302 | Redirige al diálogo de inicio de sesión de Facebook |

Resultado: las 18 pruebas devolvieron el código esperado. Todas las respuestas de error tienen el mismo formato `{error, detalles}`.

## Flujos con sesión

- **Ingreso con Google** desde la app web contra Render, verificado el 2026-12-07: la app vuelve con un código de un solo uso, lo canjea por el JWT y abre la pantalla Personas.
- **CRUD, PDF y Facebook** con sesión: se documentan con las capturas 07 a 13 que se listan en `README.txt` de esta carpeta.
