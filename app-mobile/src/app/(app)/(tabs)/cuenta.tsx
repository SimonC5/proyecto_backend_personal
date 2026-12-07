import { useState } from 'react';
import { Text, View } from 'react-native';
import { Banner, Button, Card, Loading, Screen, s } from '../../../components/ui';
import { authApi, estadoServicio } from '../../../lib/api';
import { AUTH_URL, GESTION_URL, REPORTES_URL } from '../../../lib/config';
import { useSession } from '../../../lib/session';
import { useRemote } from '../../../lib/useRemote';

const SERVICIOS = [
  { nombre: 'Autenticación', url: AUTH_URL },
  { nombre: 'Gestión', url: GESTION_URL },
  { nombre: 'Reportes', url: REPORTES_URL },
];

export default function Cuenta() {
  const { cerrarSesion } = useSession();
  const { data, error, loading } = useRemote(authApi.perfil);
  const [estados, setEstados] = useState<Record<string, string>>({});
  const [probando, setProbando] = useState(false);

  async function probar() {
    setProbando(true);
    setEstados({});
    await Promise.all(
      SERVICIOS.map(async sv => {
        try {
          const r = await estadoServicio(sv.url);
          setEstados(e => ({ ...e, [sv.nombre]: r.estado === 'activo' ? 'Activo ✓' : r.estado }));
        } catch (err) {
          setEstados(e => ({ ...e, [sv.nombre]: err instanceof Error ? err.message : 'Sin respuesta' }));
        }
      }),
    );
    setProbando(false);
  }

  if (loading) return <Loading />;

  return (
    <Screen>
      <Banner message={error} />
      {data ? (
        <Card>
          <Text style={s.h1}>{data.nombre}</Text>
          <Text style={s.muted}>{data.correo}</Text>
          <Text style={s.muted}>{data.verificado ? 'Correo verificado' : 'Correo sin verificar'}</Text>
        </Card>
      ) : null}

      <Card>
        <Text style={s.h2}>Estado de los servicios</Text>
        {SERVICIOS.map(sv => (
          <View key={sv.nombre} style={{ marginTop: 4 }}>
            <Text>
              {sv.nombre}: <Text style={s.muted}>{estados[sv.nombre] ?? '—'}</Text>
            </Text>
          </View>
        ))}
        <Button title="Probar conexión" variant="secondary" onPress={probar} loading={probando} />
      </Card>

      <Button title="Cerrar sesión" variant="danger" onPress={() => cerrarSesion()} />
    </Screen>
  );
}
