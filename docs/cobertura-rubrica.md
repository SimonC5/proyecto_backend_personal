# Cobertura de la rúbrica

Estado actualizado con las pruebas locales ejecutadas, las URLs públicas verificadas y las pruebas de producción que el aprendiz confirmó. Las evidencias visuales disponibles están en `docs/evidencias/`; las confirmaciones sin captura se identifican explícitamente.

| Criterio | Estado actual | Evidencia o pendiente |
|---|---|---|
| A1. Tres servicios y capas | Implementado | Servicios independientes con rutas, controladores, servicios, middleware y persistencia según corresponda. |
| A2. Separación de datos | Implementado | Autenticación solo usa el esquema `authentication`; gestión solo usa `personal_management`; reportes no tiene base de datos y consulta a gestión. Cada servicio verifica el JWT por su cuenta. `main` ya no contiene código de servicios. |
| A3. Rama por microservicio | Implementado | `main` solo tiene README, SQL, Postman y evidencias. `srv-autenticacion`, `srv-gestion` y `srv-reportes` tienen solo su microservicio en la raíz y son las ramas que despliega Render. La app está en su propia rama, `app-mobile`. |
| A4. Despliegue funcional | Verificado en Render | Los tres servicios responden en sus URL públicas con la base en Supabase. Hay 18 pruebas en producción en `docs/evidencias/pruebas-produccion.md`, y el ingreso con Google y la descarga del PDF funcionaron desde la app desplegada. |
| A5. Comunicación entre servicios | Verificado en Render | Reportes llama a Gestión por HTTPS con `GESTION_URL` y reenvía el JWT. El timeout es configurable y responde 504 por demora o 502 por caída o datos incompletos. Los otros dos servicios aceptan el token emitido por autenticación. |
| B1. Registro y verificación | Implementado; EmailJS probado por el aprendiz | Código almacenado como hash, vigencia de 15 minutos, límite de intentos, uso único y reenvío. El aprendiz confirmó que recibió el correo; no se adjunta captura por privacidad. |
| B2. Login y JWT | Verificado en producción | El login autenticado permitió descargar el PDF protegido. Implementa bcrypt y JWT con expiración. |
| B3. OAuth Google | Implementado (Strategy) | `state` de un solo uso (10 min) con dirección de retorno validada; crea o vincula la cuenta por correo; vuelve con código de un solo uso (5 min) y nunca con el JWT; la cancelación vuelve a la app con `?error=`. Probar en Render con credenciales reales. |
| B4. OAuth Facebook | Implementado (Strategy) | Igual que B3; si Facebook no entrega correo no se crea la cuenta y se vuelve con un mensaje claro. Probar en Render con una cuenta de prueba de Meta. |
| C1. Personas | CRUD implementado y probado localmente | Borrado lógico, edad calculada y detalle con teléfonos/perfiles; smoke test CRUD local contra Supabase aprobado. |
| C2. Teléfonos | CRUD implementado y probado localmente | Consulta por persona, tipos controlados y booleano validado; smoke test CRUD local aprobado. |
| C3. Redes y perfiles | CRUD implementado y probado localmente | Relaciones y conflictos de duplicados/FK con respuesta `409`; smoke test CRUD local aprobado. |
| C4. Protección JWT | Verificada en producción | Gestión y Reportes devolvieron `401` sin token; el PDF protegido se descargó con sesión autenticada. |
| D1. Obtención de datos | Verificada en producción | La descarga exitosa del reporte confirma la obtención de datos a través de Gestión. |
| D2. PDF | Implementado según 6.2 | Título, fecha y hora de generación (zona `REPORT_TIMEZONE`, por defecto America/Bogota), correo solicitante y total; cada persona activa con nombre completo, fecha de nacimiento, edad y ciudad; teléfonos (número, tipo, activo) y perfiles (red y URL); "Sin registros" cuando faltan; "Página X de Y"; tildes y eñes correctas; las URL largas se ajustan y una persona no se parte entre páginas. Ejemplo con datos ficticios en `docs/evidencias/reporte_ejemplo.pdf`. |
| D3. Descarga y errores | Implementado | `Content-Type: application/pdf` y `Content-Disposition: attachment`; exige JWT; 502 si Gestión devuelve datos incompletos o no responde, 504 por timeout, 401 si Gestión rechaza el token; manejador central de errores. |
| D4. Paquete PDF | Implementado | PDFKit declarado en dependencias y lockfile de Reportes. |
| E1-E3. Patrones | Tres patrones distintos en el flujo real | Strategy (autenticación: correo, Google y Facebook), Repository (gestión: todo el SQL en `src/repositories/`) y Facade (reportes: `generarReporte()`). Justificación en el README. Singleton se menciona solo como apoyo. |
| F1. Validaciones | Implementadas según 8.3 | Email normalizado a minúsculas, contraseña segura, textos y longitudes, fechas reales/no futuras, teléfono y tipo, URL HTTP(S) de hasta 500 caracteres, IDs enteros positivos y cuerpo/campos validados con error `400` y detalle del campo. Los campos calculados/de control no se aceptan para escritura. |
| F2. Encapsulamiento | Implementado | SQL parametrizado, campos privados en el modelo Persona y respuestas de perfil sin datos sensibles. |
| F3. Errores | Implementado y probado | Manejador central en los tres servicios; JSON inválido 400, validación 400, inexistente 404, duplicados/relaciones 409, dependencias 502/504; los errores 500 no exponen detalles internos. |
| G1. Integración React Native/Postman | App y colección listas | `app-mobile/` (Expo) consume los tres servicios; su prueba e2e (31 comprobaciones) pasa contra los servicios locales. Retorno OAuth configurable con `redirect_uri`. Falta ejecutar la colección Postman contra Render. |
| G2. Entregables e historial | Implementado | README reproducible, SQL, `.env.example` en cada servicio, colección de Postman, PDF de ejemplo, pruebas en producción y capturas en `docs/evidencias/`. El historial de commits es progresivo en todas las ramas. |

## Pruebas locales ejecutadas

- Autenticación: ocho pruebas, todas aprobadas (incluye fábrica de estrategias y lista de retorno OAuth).
- Gestión: cinco pruebas, todas aprobadas.
- Reportes: siete pruebas, todas aprobadas, incluidas respuestas `502` por datos incompletos y `504` por timeout.
- App móvil: `npm run test:e2e` con los tres servicios y PostgreSQL local: 31 comprobaciones aprobadas.
- Smoke test CRUD de personas, teléfonos, redes y perfiles contra Supabase: aprobado.
- Auditoría de dependencias de producción: cero vulnerabilidades en los tres servicios.

## Verificaciones de producción

- Los tres endpoints raíz de Render respondieron `estado: activo`; capturas incluidas en `docs/evidencias/`.
- Las rutas protegidas de Gestión y Reportes respondieron `401` al solicitarse sin sesión.
- El aprendiz inició sesión y descargó el PDF desde Reportes en Render.
- El aprendiz confirmó pruebas exitosas de correo EmailJS, Google OAuth y Facebook OAuth. El entorno exacto de esas pruebas OAuth no quedó registrado aquí.

## Pendiente

Ejecutar la colección Postman contra Render y agregar capturas redactadas de EmailJS, OAuth y CRUD si el evaluador exige evidencia visual. No incluir claves, tokens ni datos personales.
