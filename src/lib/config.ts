// Las variables EXPO_PUBLIC_* se incrustan al compilar; deben leerse con la forma literal process.env.EXPO_PUBLIC_X.
const limpiar = (valor: string | undefined, porDefecto: string) =>
  (valor && valor.trim() ? valor.trim() : porDefecto).replace(/\/+$/, '');

export const AUTH_URL = limpiar(
  process.env.EXPO_PUBLIC_AUTH_URL,
  'https://proyecto-backend-personal-tyye.onrender.com',
);
export const GESTION_URL = limpiar(
  process.env.EXPO_PUBLIC_GESTION_URL,
  'https://proyecto-backend-personal-1.onrender.com',
);
export const REPORTES_URL = limpiar(
  process.env.EXPO_PUBLIC_REPORTES_URL,
  'https://proyecto-backend-personal-2.onrender.com',
);

// Render (plan gratuito) duerme los servicios y el primer arranque puede tardar cerca de un minuto.
export const REQUEST_TIMEOUT_MS = 70_000;
