import { AUTH_URL, GESTION_URL } from './config';
import { request } from './http';
import type { TipoTelefono } from './validate';

// Los id son BIGINT en PostgreSQL: el backend los devuelve como texto.
export type Persona = {
  id: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  ciudad: string;
  edad: number;
};
export type Telefono = { id: string; usuario_id: string; numero: string; tipo: TipoTelefono; activo: boolean };
export type RedSocial = { id: string; nombre: string };
export type Perfil = { red_social_id: string; usuario_id: string; url_perfil: string; red_social: string };
export type Cuenta = { id: string; nombre: string; correo: string; verificado: boolean };
export type PersonaInput = Pick<Persona, 'nombre' | 'apellido' | 'fecha_nacimiento' | 'ciudad'>;

const auth = <T>(path: string, op?: Parameters<typeof request>[2]) => request<T>(AUTH_URL, `/api/auth${path}`, op);
const gestion = <T>(path: string, op?: Parameters<typeof request>[2]) => request<T>(GESTION_URL, `/api${path}`, op);

export const authApi = {
  registro: (d: { nombre: string; correo: string; password: string }) =>
    auth<{ mensaje: string }>('/registro', { method: 'POST', body: d, auth: false }),
  verificar: (correo: string, codigo: string) =>
    auth<{ mensaje: string }>('/verificar', { method: 'POST', body: { correo, codigo }, auth: false }),
  reenviar: (correo: string) =>
    auth<{ mensaje: string }>('/reenviar-verificacion', { method: 'POST', body: { correo }, auth: false }),
  login: (correo: string, password: string) =>
    auth<{ token: string; tipo: string }>('/login', { method: 'POST', body: { correo, password }, auth: false }),
  canjearCodigoOAuth: (codigo: string) =>
    auth<{ token: string; tipo: string }>('/oauth/token', { method: 'POST', body: { codigo }, auth: false }),
  perfil: () => auth<Cuenta>('/perfil'),
};

export type PersonaDetalle = Persona & {
  telefonos: Omit<Telefono, 'usuario_id'>[];
  perfiles: { redSocial: string; url_perfil: string }[];
};

export const personasApi = {
  listar: () => gestion<Persona[]>('/usuarios'),
  detalle: (id: string) => gestion<PersonaDetalle>(`/usuarios/${id}`),
  crear: (d: PersonaInput) => gestion<{ id: string }>('/usuarios', { method: 'POST', body: d }),
  actualizar: (id: string, d: PersonaInput) => gestion<{ id: string }>(`/usuarios/${id}`, { method: 'PUT', body: d }),
  eliminar: (id: string) => gestion<{ mensaje: string }>(`/usuarios/${id}`, { method: 'DELETE' }),
};

export const telefonosApi = {
  porPersona: (usuarioId: string) => gestion<Telefono[]>(`/telefonos/usuario/${usuarioId}`),
  crear: (d: { usuario_id: string; numero: string; tipo: TipoTelefono; activo: boolean }) =>
    gestion<Telefono>('/telefonos', { method: 'POST', body: d }),
  actualizar: (id: string, d: { numero: string; tipo: TipoTelefono; activo: boolean }) =>
    gestion<Telefono>(`/telefonos/${id}`, { method: 'PUT', body: d }),
  eliminar: (id: string) => gestion<{ mensaje: string }>(`/telefonos/${id}`, { method: 'DELETE' }),
};

export const redesApi = {
  listar: () => gestion<RedSocial[]>('/redes-sociales'),
  crear: (nombre: string) => gestion<RedSocial>('/redes-sociales', { method: 'POST', body: { nombre } }),
  actualizar: (id: string, nombre: string) =>
    gestion<RedSocial>(`/redes-sociales/${id}`, { method: 'PUT', body: { nombre } }),
  eliminar: (id: string) => gestion<{ mensaje: string }>(`/redes-sociales/${id}`, { method: 'DELETE' }),
};

export const perfilesApi = {
  porPersona: (usuarioId: string) => gestion<Perfil[]>(`/perfiles-sociales/usuario/${usuarioId}`),
  crear: (d: { red_social_id: string; usuario_id: string; url_perfil: string }) =>
    gestion<Perfil>('/perfiles-sociales', { method: 'POST', body: d }),
  actualizar: (redSocialId: string, usuarioId: string, url_perfil: string) =>
    gestion<Perfil>(`/perfiles-sociales/${redSocialId}/${usuarioId}`, { method: 'PUT', body: { url_perfil } }),
  eliminar: (redSocialId: string, usuarioId: string) =>
    gestion<{ mensaje: string }>(`/perfiles-sociales/${redSocialId}/${usuarioId}`, { method: 'DELETE' }),
};

/** GET / de cada servicio: sirve para "despertar" Render y mostrar el estado. */
export const estadoServicio = (base: string) =>
  request<{ servicio: string; estado: string }>(base, '/', { auth: false, timeoutMs: 70_000 });
