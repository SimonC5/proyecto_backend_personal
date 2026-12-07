import type { File } from 'expo-file-system';
import { useState } from 'react';
import { Platform, Text } from 'react-native';
import { Banner, Button, Card, Screen, s } from '../../../components/ui';
import { abrirPdf, compartirPdf, descargarReportePdf, descargarReportePdfWeb } from '../../../lib/reporte';
import { useSession } from '../../../lib/session';

export default function Reportes() {
  const { cerrarSesion } = useSession();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [descargado, setDescargado] = useState<string | null>(null);

  async function generar() {
    setError(null);
    setGenerando(true);
    setDescargado(null);
    try {
      const alExpirar = () => void cerrarSesion('Tu sesión venció. Inicia sesión de nuevo.');
      if (Platform.OS === 'web') {
        const nombre = await descargarReportePdfWeb(alExpirar);
        setDescargado(`Descargado: ${nombre} (revisa tu carpeta de descargas).`);
        return;
      }
      const f = await descargarReportePdf(alExpirar);
      setArchivo(f);
      await abrirPdf(f);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo generar el reporte');
    } finally {
      setGenerando(false);
    }
  }

  async function compartir() {
    if (!archivo) return;
    try {
      await compartirPdf(archivo);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo compartir el archivo');
    }
  }

  return (
    <Screen>
      <Text style={s.h1}>Reporte de personal</Text>
      <Text style={s.muted}>
        Genera un PDF con todas las personas activas, sus teléfonos y perfiles sociales. Se crea en el servidor de reportes.
      </Text>
      <Banner message={error} />
      <Banner kind="ok" message={descargado} />
      <Button title={Platform.OS === 'web' ? 'Generar y descargar PDF' : 'Generar y abrir PDF'} onPress={generar} loading={generando} />
      {generando ? (
        <Text style={[s.muted, { textAlign: 'center' }]}>
          Generando… el servidor consulta a Gestión y puede tardar si estaba dormido.
        </Text>
      ) : null}
      {archivo ? (
        <Card>
          <Text style={s.h2}>Último reporte</Text>
          <Text style={s.muted}>{archivo.name}</Text>
          <Button title="Abrir de nuevo" variant="secondary" onPress={() => abrirPdf(archivo).catch(e => setError(String(e?.message ?? e)))} />
          <Button title="Compartir / guardar" variant="secondary" onPress={compartir} />
        </Card>
      ) : null}
    </Screen>
  );
}
