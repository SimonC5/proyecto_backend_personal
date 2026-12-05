# Cobertura de la rúbrica

Estado actualizado con las pruebas locales ejecutadas, las URLs públicas verificadas y las pruebas de producción que el aprendiz confirmó. Las evidencias visuales disponibles están en `docs/evidencias/`; las confirmaciones sin captura se identifican explícitamente.

| Criterio | Estado actual | Evidencia o pendiente |
|---|---|---|
| A1. Tres servicios y capas | Implementado | Servicios independientes con rutas, controladores, servicios, middleware y persistencia según corresponda. |
| A2. Separación de datos | Implementado y probado localmente | Autenticación usa `authentication`; Gestión usa `personal_management`; Reportes consulta Gestión. Supabase respondió y el smoke test CRUD local pasó. |
| A3. Rama por microservicio | Implementado | Existen las ramas `main`, `srv-autenticacion`, `srv-gestion` y `srv-reportes`; cada servicio tiene su rama. |
| A4. Despliegue funcional | Verificado en Render | Los tres `GET /` públicos respondieron `estado: activo`. Capturas en `docs/evidencias/`. |
| A5. Comunicación entre servicios | Verificada en producción; timeout implementado | El aprendiz descargó el PDF desde Reportes en Render con sesión autenticada. Las llamadas a Gestión tienen timeout de 10 segundos y error `504` probado. |
| B1. Registro y verificación | Implementado; EmailJS probado por el aprendiz | Código almacenado como hash, vigencia de 15 minutos, límite de intentos, uso único y reenvío. El aprendiz confirmó que recibió el correo; no se adjunta captura por privacidad. |
| B2. Login y JWT | Verificado en producción | El login autenticado permitió descargar el PDF protegido. Implementa bcrypt y JWT con expiración. |
| B3. OAuth Google | Implementado y probado por el aprendiz | El aprendiz confirmó que el flujo funcionó y configuró el callback público. No se adjunta captura del flujo; volver a probarlo en Render si la prueba confirmada fue solo local. |
| B4. OAuth Facebook | Implementado y probado por el aprendiz | El aprendiz confirmó que el flujo funcionó y configuró el callback público. No se adjunta captura del flujo; volver a probarlo en Render si la prueba confirmada fue solo local. |
| C1. Personas | CRUD implementado y probado localmente | Borrado lógico, edad calculada y detalle con teléfonos/perfiles; smoke test CRUD local contra Supabase aprobado. |
| C2. Teléfonos | CRUD implementado y probado localmente | Consulta por persona, tipos controlados y booleano validado; smoke test CRUD local aprobado. |
| C3. Redes y perfiles | CRUD implementado y probado localmente | Relaciones y conflictos de duplicados/FK con respuesta `409`; smoke test CRUD local aprobado. |
| C4. Protección JWT | Verificada en producción | Gestión y Reportes devolvieron `401` sin token; el PDF protegido se descargó con sesión autenticada. |
| D1. Obtención de datos | Verificada en producción | La descarga exitosa del reporte confirma la obtención de datos a través de Gestión. |
| D2. PDF | Implementado y revisado | El generador incluye los campos requeridos. El PDF de producción se descargó y sus marcadores/paginación se verificaron; además, una salida sintética multipágina con tildes y eñes se renderizó y revisó sin texto fuera de página. No se conserva el PDF de producción por datos personales. |
| D3. Descarga y errores | Implementado; descarga protegida probada | PDF protegido y manejo de errores de dependencia; el PDF de producción se descargó correctamente. |
| D4. Paquete PDF | Implementado | PDFKit declarado en dependencias y lockfile de Reportes. |
| E1-E3. Patrones | Cumple el mínimo de tres | Strategy, Repository, Facade y Singleton están descritos en la tabla del README y se usan en flujos reales. |
| F1. Validaciones | Implementadas según 8.3 | Email normalizado a minúsculas, contraseña segura, textos y longitudes, fechas reales/no futuras, teléfono y tipo, URL HTTP(S) de hasta 500 caracteres, IDs enteros positivos y cuerpo/campos validados con error `400` y detalle del campo. Los campos calculados/de control no se aceptan para escritura. |
| F2. Encapsulamiento | Implementado | SQL parametrizado, campos privados en el modelo Persona y respuestas de perfil sin datos sensibles. |
| F3. Errores | Implementado y probado | Manejadores JSON; duplicados/relaciones `409`, validación `400` y errores de dependencia de Reportes `502/504`. |
| G1. Integración React Native/Postman | Colección preparada; ejecución manual pendiente | La colección cubre autenticación, CRUD, datos para reportes y PDF, con URLs de Render predeterminadas. Login guarda JWT; la ejecución completa en Postman no se ha verificado. |
| G2. Entregables e historial | Parcial | README, SQL, `.env.example`, lockfiles, ramas remotas, PDF de ejemplo y capturas de salud de Render presentes. Falta agregar capturas redactadas de pruebas de correo, OAuth y CRUD si el evaluador las exige. |

## Pruebas locales ejecutadas

- Autenticación: seis pruebas, todas aprobadas.
- Gestión: cuatro pruebas, todas aprobadas.
- Reportes: seis pruebas, todas aprobadas, incluida respuesta `504` cuando Gestión supera el timeout.
- Smoke test CRUD de personas, teléfonos, redes y perfiles contra Supabase: aprobado.
- Auditoría de dependencias de producción: cero vulnerabilidades en los tres servicios.

## Verificaciones de producción

- Los tres endpoints raíz de Render respondieron `estado: activo`; capturas incluidas en `docs/evidencias/`.
- Las rutas protegidas de Gestión y Reportes respondieron `401` al solicitarse sin sesión.
- El aprendiz inició sesión y descargó el PDF desde Reportes en Render.
- El aprendiz confirmó pruebas exitosas de correo EmailJS, Google OAuth y Facebook OAuth. El entorno exacto de esas pruebas OAuth no quedó registrado aquí.

## Pendiente

Ejecutar la colección Postman contra Render y agregar capturas redactadas de EmailJS, OAuth y CRUD si el evaluador exige evidencia visual. No incluir claves, tokens ni datos personales.
