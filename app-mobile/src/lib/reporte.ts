import { fetch as expoFetch } from 'expo/fetch';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { REPORTES_URL, REQUEST_TIMEOUT_MS } from './config';
import { ApiError, getToken, leerError, traducirErrorRed } from './http';

/** Descarga el PDF del servicio de reportes (requiere JWT) y lo guarda en la caché de la app. */
export async function descargarReportePdf(alExpirar?: () => void): Promise<File> {
  const token = getToken();
  if (!token) throw new ApiError(401, 'Sesión requerida');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await expoFetch(`${REPORTES_URL}/api/reportes/personas`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf' },
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = await leerError(res as unknown as Response);
      if (res.status === 401) alExpirar?.();
      throw err;
    }
    const bytes = await res.bytes();
    const dir = new Directory(Paths.cache, 'reportes');
    if (!dir.exists) dir.create();
    const archivo = new File(dir, `reporte_personas_${new Date().toISOString().slice(0, 10)}.pdf`);
    if (archivo.exists) archivo.delete();
    archivo.create();
    archivo.write(bytes);
    return archivo;
  } catch (e) {
    throw traducirErrorRed(e);
  } finally {
    clearTimeout(timer);
  }
}

/** Abre el visor del sistema; si no hay visor disponible, ofrece compartir el archivo. */
export async function abrirPdf(archivo: File) {
  try {
    await archivo.preview({ title: 'Reporte de personal', mimeType: 'application/pdf' });
  } catch {
    await compartirPdf(archivo);
  }
}

export async function compartirPdf(archivo: File) {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(archivo.uri, { dialogTitle: 'Compartir reporte', mimeType: 'application/pdf' });
  } else {
    throw new ApiError(0, 'Este dispositivo no permite compartir archivos.');
  }
}

