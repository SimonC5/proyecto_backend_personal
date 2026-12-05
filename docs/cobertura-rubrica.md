# Cobertura de la rúbrica

Este estado separa lo implementado en código de lo que requiere cuentas, despliegue o datos reales. Las pruebas locales no sustituyen la validación del instructor.

| Criterio | Estado actual | Evidencia o pendiente |
|---|---|---|
| A1. Tres servicios y capas | Implementado | Carpetas independientes con rutas, controladores, servicios, middleware y persistencia según corresponda. |
| A2. Separación de datos | Implementado en código | Autenticación usa `authentication`; Gestión usa `personal_management`; Reportes consulta Gestión. Falta validar en Supabase. |
| A3. Rama por microservicio | Preparado localmente | Existen `main`, `srv-autenticacion`, `srv-gestion` y `srv-reportes`. Falta configurar remoto y publicar. |
| A4. Despliegue funcional | Pendiente | Requiere Supabase, variables reales y despliegue de los tres servicios en Render o Vercel. |
| A5. Comunicación entre servicios | Implementado en código | JWT HS256 compartido; Reportes reenvía el token a Gestión. Falta verificar con URLs desplegadas. |
| B1. Registro y verificación | Implementado en código | Código almacenado como hash, vence a los 15 minutos, límite de cinco intentos, uso único y reenvío. Falta probar entrega real EmailJS. |
| B2. Login y JWT | Implementado en código | bcrypt, JWT con expiración y perfil sin hash. Falta probar contra la base real. |
| B3. OAuth Google | Implementado en código | `state`, creación/vinculación de cuenta, cancelación y código de canje de un solo uso. Faltan credenciales y prueba externa. |
| B4. OAuth Facebook | Implementado en código | Flujo con `state`; rechaza cuentas sin correo. Faltan credenciales y prueba externa. |
| C1. Personas | CRUD implementado | Incluye borrado lógico, edad calculada y detalle con teléfonos/perfiles. Falta prueba CRUD en Supabase. |
| C2. Teléfonos | CRUD implementado | Consulta por persona, tipos controlados y validación del estado booleano. Falta prueba CRUD en Supabase. |
| C3. Redes y perfiles | CRUD implementado | Relaciones y conflictos de duplicados/FK con respuesta `409`. Falta prueba CRUD en Supabase. |
| C4. Protección JWT | Implementado en código | Las rutas `/api` de Gestión y Reportes requieren Bearer JWT. Falta verificación entre servicios desplegados. |
| D1. Obtención de datos | Implementado en código | Reportes obtiene personas, teléfonos y perfiles desde Gestión; la prueba local usa un servidor controlado. |
| D2. PDF | Implementado en código | PDFKit, contenido relacionado y paginación; la prueba local comprueba reportes de varias páginas. Falta descargar uno con datos de Supabase. |
| D3. Descarga y errores | Implementado en código | PDF protegido; servicio de Gestión no disponible devuelve `502` y timeout `504`. |
| D4. Paquete PDF | Implementado | PDFKit declarado en dependencias y lockfile de Reportes. |
| E1-E3. Patrones | Documentados e implementados | Strategy, Repository, Facade y Singleton descritos en el README. Hay que contrastarlos con la lista exacta del numeral 8.2. |
| F1. Validaciones | Implementadas en código | Validadores de Gestión, límites de verificación y comprobaciones de OAuth. Falta contrastar todas las reglas del numeral 8.3. |
| F2. Encapsulamiento | Implementado | SQL parametrizado, campos privados en el modelo Persona y respuestas de perfil sin datos sensibles. |
| F3. Errores | Implementado en código | Manejadores JSON; duplicados/relaciones `409`, validación `400` y fallos de dependencia de Reportes `502/504`. |
| G1. Integración React Native/Postman | Parcial | Endpoints y colección Postman documentados; falta probar la colección contra URLs públicas y validar el retorno con la app. |
| G2. Entregables e historial | Parcial | README, SQL, `.env.example`, lockfiles y ramas locales listos. Faltan remoto, commits progresivos reales, evidencias y PDF de ejemplo generado con datos reales. |

## Pruebas locales ejecutadas

- Autenticación: cinco pruebas, todas aprobadas.
- Gestión: cuatro pruebas, todas aprobadas.
- Reportes: cinco pruebas, todas aprobadas.
- Auditoría de dependencias de producción: cero vulnerabilidades en los tres servicios.

## Material pendiente para validar toda la guía

Las capturas recibidas incluyen la rúbrica, pero no el contenido de los numerales 6.2, 8.2 y 8.3 a los que hace referencia. Se necesita esa parte de la guía para confirmar el contenido requerido del PDF, los patrones exigidos y las reglas completas de validación.