# App móvil — Gestión de personal

App Expo (React Native + TypeScript + Expo Router, SDK 58) que consume los tres microservicios del proyecto:

| Servicio | Uso en la app |
|---|---|
| `srv-autenticacion` | Registro, verificación por código, login (JWT), Google/Facebook, perfil de la cuenta |
| `srv-gestion` | CRUD de personas, teléfonos, redes sociales y perfiles sociales |
| `srv-reportes` | Descarga y apertura del PDF de personal |

## Ejecutar

Esta rama contiene solo la app. Clónala en su propia carpeta:

```bash
git clone -b app-mobile https://github.com/SimonC5/proyecto_backend_personal app-mobile
cd app-mobile
npm install
npx expo start        # Expo Go en el celular
npm run web           # versión web en http://localhost:8081
```

Escanea el QR con **Expo Go** (Android/iOS) o pulsa `a` para un emulador Android.

Por defecto usa las URLs de Render del proyecto. Para apuntar a otro backend (por ejemplo, local), copia
`.env.example` a `.env` y cambia las URLs (reinicia `npx expo start -c` después de cambiarlas). En un teléfono físico usa la IP de tu PC (`http://192.168.x.x:3001`),
no `localhost`.

> **Render gratis duerme los servicios.** La primera petición puede tardar hasta ~1 minuto; la app espera
> hasta 70 s y lo avisa en pantalla. La pestaña **Cuenta → Probar conexión** sirve para despertarlos.

## Generar la APK (Android)

La APK se compila en los servidores de Expo (EAS Build), así que no hace falta Android Studio. `eas.json` ya trae las URLs de Render en el perfil `preview`, que produce un `.apk` instalable.

```bash
npm install -g eas-cli
eas login                      # cuenta gratuita de https://expo.dev
eas build -p android --profile preview
```

La primera vez pregunta si crear el proyecto en Expo y si generar el keystore de Android: responde que sí a ambas. Al terminar (unos 10–20 min) muestra un enlace y un QR para descargar la APK. Ábrelo en el teléfono e instálala; Android pedirá permitir "instalar apps desconocidas".

Google y Facebook funcionan en la APK porque vuelven por el esquema `appmobile://`, que el servicio de autenticación ya acepta.

## Versión web (Vercel)

La app también corre en el navegador (necesita `react-native-web` y `@expo/metro-runtime`, ya incluidos;
sin ellos la página queda en blanco). Para publicarla en Vercel: importa el repo, elige la rama `app-mobile` (la app está en la raíz) y Vercel usa `vercel.json` (build `npx expo export --platform web`, salida `dist`). Agrega allí las
variables `EXPO_PUBLIC_AUTH_URL`, `EXPO_PUBLIC_GESTION_URL` y `EXPO_PUBLIC_REPORTES_URL` si no usas las URLs por
defecto, y vuelve a desplegar después de cambiarlas (se incrustan al compilar).

Local: `npm run web`.

## Pantallas

- **Ingresar / Crear cuenta / Verificar correo** — contraseña con mayúscula, minúscula y número (8+); código de 6 dígitos con reenvío.
- **Personas** — lista con búsqueda, detalle, crear/editar/eliminar (borrado lógico). Desde el detalle se gestionan sus teléfonos y perfiles sociales.
- **Redes** — crear, renombrar y eliminar redes (el servidor rechaza eliminar una red que tenga perfiles).
- **Reportes** — genera el PDF, lo abre en el visor del sistema o lo comparte.
- **Cuenta** — datos de la sesión, estado de los servicios y cerrar sesión.

La sesión (JWT) se guarda en el almacenamiento seguro del dispositivo (`expo-secure-store`). Si el token vence (2 h por
defecto), la app cierra la sesión y lo avisa.

## Google / Facebook

La app abre `AUTH_URL/api/auth/{google|facebook}?redirect_uri=<deep link>`. El backend valida esa dirección,
la guarda con el `state` y, al terminar, vuelve a la app con `?codigo=...` (que la app canjea en
`POST /api/auth/oauth/token`) o con `?error=...` si cancelaste o Facebook no entregó correo.

Para que funcione, en el servicio de autenticación (Render → Environment):

1. Configura las credenciales y callbacks de Google/Facebook (ver README del backend).
2. Agrega `APP_REDIRECT_ALLOWLIST=appmobile://,exp://,http://localhost:8081,https://SU-APP.vercel.app`.
   - `http://localhost:8081` y la URL de Vercel sirven para la versión web: el navegador vuelve a `/oauth-callback`,
     que canjea el código e inicia sesión automáticamente.
   - `appmobile://` sirve para la app instalada (*development build* o APK).
   - `exp://` sirve para probar con **Expo Go** (el enlace es `exp://IP:8081/--/oauth-callback`). Quítalo al entregar si no lo necesitas.

El ingreso con correo y contraseña no necesita nada de esto.

## Verificación hecha

- `npx tsc --noEmit` sin errores.
- `npx expo export --platform android --platform ios` compila ambos bundles.
- `npm run test:e2e` (31 comprobaciones) ejecuta la capa de red de la app contra los tres servicios reales con
  PostgreSQL local: auth, CRUD completo, PDF, errores 400/401/403/404/409 y sesión vencida. Necesita el backend
  corriendo en local y `psql` (marca la cuenta de prueba como verificada, porque EmailJS no está disponible).

Pendiente de probar en tu dispositivo: el aspecto visual, el visor de PDF y los ingresos con Google/Facebook.
