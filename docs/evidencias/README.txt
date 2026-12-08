Evidencias de despliegue y pruebas

Pruebas en producción con fecha y resultados: pruebas-produccion.md

Capturas incluidas:
- render-autenticacion-activo.png, render-gestion-activo.png, render-reportes-activo.png
  (GET / de los tres servicios en Render)
- reporte_ejemplo.pdf (PDF generado por srv-reportes con datos ficticios: 23 personas,
  tildes, eñes, URL larga, personas "Sin registros", 4 páginas con "Página X de Y")

Capturas que agrega el aprendiz (tapar tokens, códigos y datos personales):
 01-registro.png             App o Postman: POST /api/auth/registro con respuesta 201
 02-correo-emailjs.png       Correo recibido con el código de verificación
 03-verificar.png            POST /api/auth/verificar -> "Correo verificado"
 04-login-sin-verificar.png  Login antes de verificar -> 403
 05-login-jwt.png            POST /api/auth/login -> token
 06-google.png               Ingreso con Google terminado en la app (pantalla Personas)
 07-facebook.png             Ingreso con Facebook terminado en la app
 08-personas-crud.png        Crear / editar / eliminar persona (Postman o app)
 09-telefonos.png            Teléfono creado y consulta por persona
 10-redes-perfiles-409.png   Perfil duplicado -> 409
 11-reporte-pdf.png          PDF descargado desde Render, abierto
 12-sin-token-401.png        Gestión o reportes sin token -> 401
 13-postman-runner.png       Ejecución de la colección de Postman contra Render

No subir tokens, archivos .env ni PDFs con datos personales reales.
