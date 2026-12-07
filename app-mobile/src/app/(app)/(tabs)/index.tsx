import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { Banner, Button, Card, Empty, Field, Loading, colors, s } from '../../../components/ui';
import { personasApi } from '../../../lib/api';
import { useRemote } from '../../../lib/useRemote';

export default function Personas() {
  const router = useRouter();
  const { data, error, loading, refreshing, reload } = useRemote(personasApi.listar);
  const [filtro, setFiltro] = useState('');

  const lista = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    if (!data) return [];
    return f ? data.filter(p => `${p.nombre} ${p.apellido} ${p.ciudad}`.toLowerCase().includes(f)) : data;
  }, [data, filtro]);

  if (loading) return <Loading text="Cargando personas… si el servidor estaba dormido puede tardar hasta un minuto." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={lista}
        keyExtractor={p => p.id}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <Banner message={error} />
            <Button title="Nueva persona" onPress={() => router.push('/persona-form')} />
            <Field label="Buscar" value={filtro} onChangeText={setFiltro} placeholder="Nombre, apellido o ciudad" />
          </View>
        }
        ListEmptyComponent={
          error ? undefined : <Empty text={filtro ? 'Sin resultados para tu búsqueda.' : 'Aún no hay personas registradas.'} />
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push({ pathname: '/persona/[id]', params: { id: item.id } })}>
            <Text style={s.h2}>
              {item.nombre} {item.apellido}
            </Text>
            <Text style={s.muted}>
              {item.edad} años · {item.ciudad}
            </Text>
          </Card>
        )}
      />
    </View>
  );
}
