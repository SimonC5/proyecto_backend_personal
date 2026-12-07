import { REQUEST_TIMEOUT_MS } from './config';

export class ApiError extends Error {
  status: number;
  detalles: string[];
  constructor(status: number, message: string, detalles: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detalles = detalles;
  }
}

let tokenActual: string | null = null;
let alExpirarSesion: (() => void) | null = null;

export function setToken(token: string | null) {
  tokenActual = token;
}
export function getToken() {
  return tokenActual;
}
export function setUnauthorizedHandler(fn: (() => void) | null) {
  alExpirarSesion = fn;
}

export const MSG_TIMEOUT =
  'El servidor tardó demasiado en responder. Si está alojado en Render gratis puede estar despertando; intenta de nuevo en un minuto.';
export const MSG_SIN_RED = 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';

type Opciones = { method?: string; body?: unknown; auth?: boolean; timeoutMs?: number };

export async function leerError(res: Response): Promise<ApiError> {
  let data: { error?: string; detalles?: unknown } | null = null;
  try {
    data = JSON.parse(await res.text());
  } catch {
    data = null;
  }
  const detalles = Array.isArray(data?.detalles) ? data.detalles.map(String) : [];
  return new ApiError(res.status, data?.error || `Error del servidor (${res.status})`, detalles);
}

export function traducirErrorRed(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof Error && e.name === 'AbortError') return new ApiError(0, MSG_TIMEOUT);
  return new ApiError(0, MSG_SIN_RED);
}

/** Petición JSON. Con auth:true (por defecto si hay sesión) envía el JWT como Bearer. */
export async function request<T>(base: string, path: string, op: Opciones = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), op.timeoutMs ?? REQUEST_TIMEOUT_MS);
  const conToken = (op.auth ?? true) && !!tokenActual;
  try {
    const res = await fetch(`${base}${path}`, {
      method: op.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(op.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(conToken ? { Authorization: `Bearer ${tokenActual}` } : {}),
      },
      body: op.body !== undefined ? JSON.stringify(op.body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = await leerError(res);
      // Un 401 con sesión activa significa JWT vencido (dura 2 h por defecto).
      if (res.status === 401 && conToken) alExpirarSesion?.();
      throw err;
    }
    const texto = await res.text();
    return (texto ? JSON.parse(texto) : null) as T;
  } catch (e) {
    throw traducirErrorRed(e);
  } finally {
    clearTimeout(timer);
  }
}
