// Prueba de extremo a extremo de la capa de red de la app contra los 3 servicios reales (en local).
// Requiere el backend corriendo en local (ver README). Uso: npm run test:e2e
import { execSync } from 'node:child_process';
import { authApi, estadoServicio, perfilesApi, personasApi, redesApi, telefonosApi } from '../src/lib/api';
import { AUTH_URL, GESTION_URL, REPORTES_URL } from '../src/lib/config';
import { ApiError, setToken, setUnauthorizedHandler } from '../src/lib/http';
import * as v from '../src/lib/validate';

let ok = 0;
const check = (cond: unknown, msg: string) => {
  if (!cond) throw new Error('FALLO: ' + msg);
  ok++;
  console.log('  ✓', msg);
};
async function falla(p: Promise<unknown>, status: number, msg: string) {
  try {
    await p;
  } catch (e) {
    check(e instanceof ApiError && e.status === status, `${msg} (status ${status}: ${(e as Error).message})`);
    return;
  }
  throw new Error('FALLO: se esperaba error — ' + msg);
}

(async () => {
  const correo = `prueba${Date.now()}@correo.com`;
  const password = 'Prueba1234';

  console.log('Estado de servicios');
  for (const base of [AUTH_URL, GESTION_URL, REPORTES_URL]) check((await estadoServicio(base)).estado === 'activo', base);

  console.log('Autenticación');
  await falla(authApi.registro({ nombre: 'Prueba', correo, password }), 503, 'registro crea cuenta pero EmailJS no está configurado');
  await falla(authApi.login(correo, password), 403, 'login sin verificar => 403 (la app envía a verificar)');
  await falla(authApi.verificar(correo, '000000'), 400, 'código incorrecto');
  await falla(authApi.reenviar(correo), 503, 'reenvío sin EmailJS');
  execSync(`PGPASSWORD=apptest psql -h localhost -U app -d appdb -qc "update authentication.accounts set verificado=true where correo='${correo}'"`);
  await falla(authApi.login(correo, 'Incorrecta1'), 401, 'contraseña incorrecta');
  const { token } = await authApi.login(correo, password);
  check(typeof token === 'string' && token.split('.').length === 3, 'login devuelve JWT');
  setToken(token);
  const cuenta = await authApi.perfil();
  check(cuenta.correo === correo && cuenta.verificado === true, 'perfil de la cuenta');

  console.log('Personas');
  const antes = await personasApi.listar();
  check(antes.length >= 2 && typeof antes[0].id === 'string', `lista (${antes.length}) con id como texto`);
  const { id } = await personasApi.crear({ nombre: 'Ana', apellido: 'Prueba', fecha_nacimiento: '2000-01-20', ciudad: 'Medellín' });
  const det = await personasApi.detalle(id);
  check(det.nombre === 'Ana' && v.soloFecha(det.fecha_nacimiento) === '2000-01-20', `detalle y fecha (${det.fecha_nacimiento})`);
  await personasApi.actualizar(id, { nombre: 'Ana María', apellido: 'Prueba', fecha_nacimiento: '2000-01-20', ciudad: 'Bogotá' });
  check((await personasApi.detalle(id)).ciudad === 'Bogotá', 'actualizar');
  await falla(personasApi.crear({ nombre: '', apellido: 'x', fecha_nacimiento: '2000-01-20', ciudad: 'x' }), 400, 'validación del servidor');

  console.log('Teléfonos');
  const t = await telefonosApi.crear({ usuario_id: id, numero: '+573001234567', tipo: 'Celular', activo: true });
  check((await telefonosApi.porPersona(id)).length === 1, 'crear y listar por persona');
  const t2 = await telefonosApi.actualizar(t.id, { numero: '+573001234568', tipo: 'Trabajo', activo: false });
  check(t2.tipo === 'Trabajo' && t2.activo === false, 'actualizar');

  console.log('Redes sociales y perfiles');
  const redes = await redesApi.listar();
  check(redes.length >= 5, `redes iniciales (${redes.length})`);
  const nueva = await redesApi.crear(`Red ${Date.now()}`);
  await redesApi.actualizar(nueva.id, 'Red editada');
  await perfilesApi.crear({ red_social_id: redes[0].id, usuario_id: id, url_perfil: 'https://example.test/ana' });
  await perfilesApi.crear({ red_social_id: nueva.id, usuario_id: id, url_perfil: 'https://example.test/ana2' });
  let perfiles = await perfilesApi.porPersona(id);
  check(perfiles.length === 2 && !!perfiles[0].red_social, 'perfiles con nombre de red');
  await falla(perfilesApi.crear({ red_social_id: redes[0].id, usuario_id: id, url_perfil: 'https://example.test/otra' }), 409, 'perfil duplicado');
  await perfilesApi.actualizar(redes[0].id, id, 'https://example.test/nuevo');
  check((await perfilesApi.porPersona(id)).some(p => p.url_perfil.endsWith('/nuevo')), 'actualizar perfil');
  await falla(redesApi.eliminar(nueva.id), 409, 'no se elimina una red con perfiles (409)');
  await perfilesApi.eliminar(nueva.id, id);
  await redesApi.eliminar(nueva.id);
  check(true, 'eliminar perfil y luego la red');

  console.log('Reporte PDF');
  const res = await fetch(`${REPORTES_URL}/api/reportes/personas`, { headers: { Authorization: `Bearer ${token}` } });
  const bytes = new Uint8Array(await res.arrayBuffer());
  check(res.status === 200 && String.fromCharCode(...bytes.slice(0, 4)) === '%PDF', `PDF válido (${bytes.length} bytes)`);
  const sinToken = await fetch(`${REPORTES_URL}/api/reportes/personas`);
  check(sinToken.status === 401, 'reporte exige sesión');

  console.log('Limpieza y sesión vencida');
  await telefonosApi.eliminar(t.id);
  await perfilesApi.eliminar(redes[0].id, id);
  await personasApi.eliminar(id);
  await falla(personasApi.detalle(id), 404, 'persona eliminada (borrado lógico)');
  let expirada = false;
  setUnauthorizedHandler(() => (expirada = true));
  setToken(token + 'x');
  await falla(personasApi.listar(), 401, 'token inválido');
  check(expirada, 'un 401 con sesión activa dispara el cierre de sesión');

  console.log('Validaciones del cliente');
  check(v.validarFecha('2000-02-30') !== null && v.validarFecha('2999-01-01') !== null && v.validarFecha('1998-04-12') === null, 'fechas');
  check(v.validarTelefono('+573001234567') === null && v.validarTelefono('123') !== null, 'teléfonos');
  check(v.validarPassword('abc') !== null && v.validarPassword('Prueba1234') === null, 'contraseñas');
  check(v.validarUrl('ftp://x.com') !== null && v.validarUrl('https://x.com/a') === null, 'URLs');

  console.log(`\n${ok} comprobaciones correctas`);
})().catch(e => {
  console.error(e.message);
  process.exit(1);
});
