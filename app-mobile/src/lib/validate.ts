// Reglas espejo de las del backend (srv-gestion/src/services/validation.js y srv-autenticacion).
export const TIPOS_TELEFONO = ['Celular', 'Fijo', 'Trabajo', 'Otro'] as const;
export type TipoTelefono = (typeof TIPOS_TELEFONO)[number];

export const soloFecha = (valor: string) => valor.slice(0, 10);

export function validarCorreo(valor: string): string | null {
  const v = valor.trim().toLowerCase();
  if (!v) return 'El correo es obligatorio';
  if (v.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Correo inválido';
  return null;
}

export function validarPassword(valor: string): string | null {
  if (valor.length < 8 || !/[a-z]/.test(valor) || !/[A-Z]/.test(valor) || !/\d/.test(valor))
    return 'Mínimo 8 caracteres, con mayúscula, minúscula y número';
  return null;
}

export function validarTexto(valor: string, nombre: string, max: number): string | null {
  const v = valor.trim();
  if (!v) return `${nombre} es obligatorio`;
  if (Array.from(v).length > max) return `${nombre} admite máximo ${max} caracteres`;
  return null;
}

export function validarFecha(valor: string, hoy: Date = new Date()): string | null {
  const v = valor.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Usa el formato AAAA-MM-DD (ej. 1998-04-12)';
  const d = new Date(`${v}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return 'Fecha inválida';
  if (v > hoy.toISOString().slice(0, 10)) return 'La fecha no puede ser futura';
  return null;
}

export function validarTelefono(valor: string): string | null {
  if (!/^\+?\d{7,15}$/.test(valor.trim())) return 'Debe tener entre 7 y 15 dígitos (puede iniciar con +)';
  return null;
}

export function validarUrl(valor: string): string | null {
  const v = valor.trim();
  try {
    const u = new URL(v);
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname || Array.from(v).length > 500) throw new Error();
    return null;
  } catch {
    return 'Debe ser una URL http o https (máx. 500 caracteres)';
  }
}

export function validarCodigo(valor: string): string | null {
  return /^\d{6}$/.test(valor.trim()) ? null : 'El código tiene 6 dígitos';
}
