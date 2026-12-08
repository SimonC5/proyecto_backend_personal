
# Backend de gestión de personal — SENA ADSO

Solución Node.js/Express organizada en tres microservicios independientes:
- `srv-autenticacion` (puerto 3001): cuentas, verificación de correo, JWT y puntos de integración OAuth.
- `srv-gestion` (puerto 3000): personas, teléfonos, redes sociales y perfiles sociales.
- `srv-reportes` (puerto 3002): PDF generado con PDFKit; obtiene datos por HTTPS desde gestión.

> **Estado de entrega:** los tres servicios están desplegados en Render con la base de datos en Supabase, y la app móvil/web los consume. Las pruebas en producción, con fecha y resultados, están en [docs/evidencias/pruebas-produccion.md](docs/evidencias/pruebas-produccion.md); las capturas, en [docs/evidencias/](docs/evidencias/).

| Servicio | Rama | URL pública |
|---|---|---|
| Autenticación | `srv-autenticacion` | https://proyecto-backend-personal-tyye.onrender.com |
| Gestión de personal | `srv-gestion` | https://proyecto-backend-personal-1.onrender.com |
| Reportes PDF | `srv-reportes` | https://proyecto-backend-personal-2.onrender.com |
| App React Native / web | `app-mobile` | se ejecuta con Expo (ver la rama) |

Consulta [docs/cobertura-rubrica.md](docs/cobertura-rubrica.md) para ver cómo se cumple cada criterio de la rúbrica.

## Arquitectura

```mermaid
flowchart LR
  RN[React Native / Postman] -->|HTTPS + Bearer JWT| A[Autenticación]
  RN -->|HTTPS + Bearer JWT| G[Gestión de personal]
  RN -->|HTTPS + Bearer JWT| R[Reportes PDF]
  A --> DB1[(Supabase PostgreSQL\nschema authentication)]
  G --> DB2[(Supabase PostgreSQL\nschema personal_management)]
  R -->|HTTPS + reenvío JWT| G
  A --> E[EmailJS]
  A <--> O[Google / Facebook OAuth]
```

## Requisitos

- Node.js 20.12 o superior.
- PostgreSQL en Supabase.
- Cuenta EmailJS y conexión de correo.
- Credenciales OAuth de Google y Meta/Facebook.
- Git y cuenta de Render o Vercel.

## Estructura y ramas

El repositorio tiene una rama por microservicio. Cada rama de servicio contiene **solo** ese microservicio en la raíz y es la que despliega Render. `main` contiene únicamente la documentación, el SQL, la colección de Postman y las evidencias.

| Rama | Contenido |
|---|---|
| `main` | `README.md`, `parametrization/` (SQL), `postman/`, `docs/` (cobertura de la rúbrica y evidencias) |
| `srv-autenticacion` | microservicio de autenticación (`package.json`, `.env.example`, `src/`, `test/`) |
| `srv-gestion` | microservicio de gestión de personal |
| `srv-reportes` | microservicio de reportes PDF |
| `app-mobile` | app Expo / React Native que consume los tres servicios |

```text
main
├── README.md
├── parametrization/
│   ├── authentication.sql
│   └── personal_management.sql
├── postman/
│   └── backend_personal.postman_collection.json
└── docs/
    ├── cobertura-rubrica.md
    ├── guia-postman-crud.md
    └── evidencias/
```

Cada servicio tiene capas separadas: `routes/` → `controllers/` → `services/` → `repositories/` o `strategies/` / `clients/`, con `middleware/` para JWT y el manejador central de errores.

## Base de datos Supabase

1. Cree un proyecto Supabase.
2. Abra **Connect** y copie host, usuario del pooler y contraseña.
3. Ejecute `parametrization/authentication.sql` y `parametrization/personal_management.sql` en el SQL Editor.
4. Configure cada servicio con su propia cadena `DATABASE_URL`, usando SSL.
5. El servicio de autenticación utiliza únicamente el esquema `authentication`; gestión utiliza únicamente `personal_management`. Reportes no tiene conexión a base de datos.

Los scripts SQL son idempotentes (se pueden ejecutar más de una vez). Además, el servicio de autenticación aplica al arrancar las migraciones menores de su esquema (`src/migrations.js`).

## Instalación local

Clone cada rama en su propia carpeta:

```bash
git clone -b srv-autenticacion https://github.com/SimonC5/proyecto_backend_personal srv-autenticacion
git clone -b srv-gestion       https://github.com/SimonC5/proyecto_backend_personal srv-gestion
git clone -b srv-reportes      https://github.com/SimonC5/proyecto_backend_personal srv-reportes
git clone -b app-mobile        https://github.com/SimonC5/proyecto_backend_personal app-mobile
```

En cada carpeta de servicio:

```bash
npm install
cp .env.example .env   # en Windows: copiar y renombrar
npm test
npm start
```

Orden recomendado: autenticación (3001), gestión (3000) y reportes (3002, con `GESTION_URL=http://localhost:3000`). Pruebe `GET /` en los tres.

## Variables de entorno

Revise cada `.env.example`. Variables importantes:
- `DATABASE_URL`: conexión PostgreSQL del esquema correspondiente.
- `JWT_SECRET`: el mismo valor secreto aleatorio en los tres servicios.
- `JWT_EXPIRES_IN`: duración del JWT.
- `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`.
- `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_CALLBACK_URL`.
- `APP_REDIRECT_URL`: URL de retorno predeterminada con el código de un solo uso.
- `APP_REDIRECT_ALLOWLIST`: direcciones adicionales permitidas como `redirect_uri`, separadas por comas. Si no se define se permiten `appmobile://`, `exp://`, `http://localhost:8081` y `http://localhost:19006`; agregue la URL de la app web si la publica en Vercel.

Al arrancar, autenticación aplica migraciones idempotentes de su esquema (`src/migrations.js`), por lo que no hace falta ejecutar SQL a mano después de actualizar.
- `GESTION_URL`: dirección HTTPS pública de gestión en producción.
- `GESTION_TIMEOUT_MS`: tiempo máximo de espera de Reportes para Gestión (10 000 ms por defecto).

Genere secretos largos y aleatorios. Nunca escriba credenciales reales en el repositorio.

## EmailJS

Cree una plantilla que use `{{to_email}}` como destinatario y `{{codigo}}` en el contenido. Active en EmailJS las solicitudes desde aplicaciones que no son navegador. El backend envía el correo; la aplicación móvil no debe conocer la clave privada.

## OAuth

Registre exactamente las URLs de callback de cada servicio en Google Cloud Console y Meta for Developers. En modo desarrollo de Facebook, agregue la cuenta como persona con rol de prueba. Configure las credenciales solo en el entorno del servicio.

El flujo OAuth está implementado: cada inicio genera y persiste un estado de un solo uso, valida la respuesta del proveedor y redirige a `APP_REDIRECT_URL` con un código de sesión de un solo uso (vigencia de 5 minutos). La aplicación cliente debe canjearlo mediante `POST /api/auth/oauth/token` con `{ "codigo": "..." }`. Los estados vencen a los 10 minutos. Si faltan credenciales, el servicio responde con un error claro; complete las credenciales y registre las URLs callback antes de probarlo con Google o Facebook. Las pruebas locales no sustituyen esa verificación externa.

**Retorno configurable (app móvil):** el inicio acepta `?redirect_uri=...`. El valor se valida contra `APP_REDIRECT_URL` y los prefijos de `APP_REDIRECT_ALLOWLIST` (por ejemplo `appmobile://,exp://`) y se guarda junto al `state`. Al volver del proveedor se redirige a esa dirección con `?codigo=...` o, si el usuario canceló, Facebook no entregó correo o el proveedor falló, con `?error=mensaje`. Así la app muestra el error en vez de quedarse en una página JSON. Si ya existe una cuenta con el mismo correo, la identidad se vincula a ella (no se duplica).

Si EmailJS falla durante el registro, la cuenta queda creada y pendiente de verificación; el servicio devuelve `503`. Configure EmailJS y solicite un nuevo código con `/api/auth/reenviar-verificacion`.

## Patrones de diseño implementados

Los tres patrones evaluados están en el flujo real de cada servicio (no son ejemplos aislados):

| # | Patrón | Dónde | Problema que resuelve | Cómo se usa en el flujo |
|---|---|---|---|---|
| 1 | **Strategy** (con fábrica) | autenticación `src/strategies/loginStrategies.js` | Hay tres formas de ingresar (correo, Google, Facebook) con pasos distintos; sin el patrón, `authService` tendría `if/else` por proveedor y cada proveedor nuevo obligaría a modificarlo. | `login()` pide `LoginStrategyFactory.create('email')`; `startOAuth()` y `completeOAuth()` piden la estrategia `google` o `facebook`, que construye la URL de autorización y canjea el código. Todas exponen `authenticate()` y devuelven una identidad normalizada. |
| 2 | **Repository** | gestión `src/repositories/` | El SQL mezclado en los controladores dificultaba probar y cambiar la persistencia. | `personRepository`, `phoneRepository`, `networkRepository` y `profileRepository` heredan de `BaseRepository` y concentran todo el SQL parametrizado. `services/personalService.js` aplica las reglas y los controladores solo traducen HTTP. |
| 3 | **Facade** | reportes `src/services/reportService.js` | Generar el PDF exige consultar Gestión por HTTPS, validar los datos, componer y paginar el documento. | El controlador solo llama `generarReporte()`; la fachada usa `clients/gestionClient.js` (timeout y validación) y PDFKit. |

Patrones de apoyo (además de los tres evaluados):

| Patrón | Servicio / archivo | Uso |
|---|---|---|
| **Factory Method** | autenticación `src/strategies/loginStrategies.js` (`LoginStrategyFactory.create`) | Crea la estrategia según el tipo pedido (`email`, `google`, `facebook`) sin que `authService` conozca las clases concretas. |
| **Adapter** | autenticación `GoogleLoginStrategy` / `FacebookLoginStrategy` | Convierten los perfiles de Google y Facebook a un mismo formato `{providerId, correo, nombre}`. |

Adicionalmente, `src/db.js` de autenticación y gestión aplica **Singleton** (un único pool de conexiones por proceso); se menciona como apoyo, no como uno de los tres patrones evaluados.

## Endpoints

### Autenticación — `/api/auth`
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/registro` | Registra cuenta y envía código |
| POST | `/verificar` | Verifica `{correo,codigo}` |
| POST | `/reenviar-verificacion` | Genera y envía otro código |
| POST | `/login` | Devuelve JWT |
| GET | `/perfil` | Perfil de la sesión |
| GET | `/google?redirect_uri=...` y `/google/callback` | Inicio y callback Google |
| GET | `/facebook?redirect_uri=...` y `/facebook/callback` | Inicio y callback Facebook |
| POST | `/oauth/token` | Cambia código de un solo uso por JWT |
| GET | `/oauth/resultado` | Página sencilla para inspeccionar el código |

### Gestión — todas las rutas `/api` requieren `Authorization: Bearer <token>`
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | `/api/usuarios` | Listar / crear personas |
| GET/PUT/DELETE | `/api/usuarios/:id` | Detalle / actualizar / borrado lógico |
| GET/POST | `/api/telefonos` | Listar / crear |
| GET | `/api/telefonos/usuario/:usuarioId` | Teléfonos de una persona |
| PUT/DELETE | `/api/telefonos/:id` | Actualizar / eliminar |
| GET/POST | `/api/redes-sociales` | Listar / crear redes |
| PUT/DELETE | `/api/redes-sociales/:id` | Actualizar / eliminar red |
| GET | `/api/perfiles-sociales` | Listar perfiles |
| GET | `/api/perfiles-sociales/usuario/:usuarioId` | Perfiles de una persona |
| POST | `/api/perfiles-sociales` | Crear perfil |
| PUT/DELETE | `/api/perfiles-sociales/:redSocialId/:usuarioId` | Actualizar / eliminar perfil |
| GET | `/api/usuarios/reporte` | Datos completos para reportes |

### Reportes
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/reportes/personas` | Descarga PDF, requiere JWT |

## Formato de errores

Todos los servicios responden errores JSON con la forma:

```json
{ "error": "Descripción del error", "detalles": [] }
```

Códigos principales: 400 validación, 401 token/credenciales, 403 cuenta no verificada, 404 inexistente, 409 duplicado/relación, 500 error interno, 502/503 dependencia no disponible.

## App móvil (React Native / Expo)

La app vive en la rama `app-mobile` (no es un microservicio, por eso no está en `main`). Consume los tres servicios: registro, verificación, login, Google/Facebook, CRUD completo y descarga del PDF. Funciona en Android/iOS con Expo y en el navegador (`npm run web`). Instrucciones en el README de esa rama.

## Postman

Importe `postman/backend_personal.postman_collection.json`. Las URL iniciales apuntan a Render; para pruebas locales cambie `authUrl`, `gestionUrl` y `reportesUrl` a `http://localhost:3001`, `http://localhost:3000` y `http://localhost:3002`. Configure `correoPrueba` y `passwordPrueba` con una cuenta propia. Ejecute **Registrar**, copie el código recibido por correo a `codigoVerificacion` y ejecute **Verificar correo**; después ejecute **Login**, que guarda el JWT en `token`. Las carpetas de Gestión y Reportes usan ese token como Bearer. La colección incluye listado y operaciones CRUD de personas, teléfonos, redes sociales y perfiles sociales, además del endpoint de reporte y descarga del PDF.

Para descargar el PDF, ejecute **Reportes → Descargar PDF** con una sesión vigente y guarde la respuesta como archivo desde Postman. Los inicios de OAuth deben completarse en un navegador; si el flujo entrega un código de un solo uso, introdúzcalo en `codigoOauth` y ejecute **Canjear código OAuth**. No comparta ni suba tokens, códigos, contraseñas o datos personales.

## Despliegue en Render

Cree un Web Service por rama. Para cada uno:
- Build Command: `npm install`
- Start Command: `npm start`
- Configure variables del `.env.example` en **Environment**.
- Seleccione la rama correspondiente.
- Compruebe la URL HTTPS y `GET /`.

Para reportes, `GESTION_URL` debe ser la URL pública HTTPS de gestión. En los tres servicios configure el mismo `JWT_SECRET`. No use URLs de preview protegidas por autenticación de la plataforma.

## Pruebas y evidencias

- Pruebas automatizadas: `npm test` en cada rama de servicio (autenticación 8, gestión 5, reportes 7).
- Prueba de punta a punta de la app contra los tres servicios: `npm run test:e2e` en la rama `app-mobile` (31 comprobaciones).
- Pruebas contra el despliegue en Render: [docs/evidencias/pruebas-produccion.md](docs/evidencias/pruebas-produccion.md).
- Capturas y PDF de ejemplo: [docs/evidencias/](docs/evidencias/). No se suben tokens, claves ni datos personales reales.
