import { useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import { Banner, Button, Card, Empty, Field, Loading, colors, s } from '../../../components/ui';
import { redesApi } from '../../../lib/api';
import { useRemote } from '../../../lib/useRemote';
import { validarTexto } from '../../../lib/validate';

export default function Redes() {
  const { data, error, loading, refreshing, reload } = useRemote(redesApi.listar);
  const [nueva, setNueva] = useState('');
  const [errNueva, setErrNueva] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [accionError, setAccionError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(fn: () => Promise<unknown>) {
    setAccionError(null);
    setOcupado(true);
    try {
      await fn();
      await reload();
    } catch (e) {
      setAccionError(e instanceof Error ? e.message : 'No se pudo completar la acción');
    } finally {
      setOcupado(false);
    }
  }

  async function crear() {
    const e = validarTexto(nueva, 'El nombre', 50);
    setErrNueva(e);
    if (e) return;
    await ejecutar(async () => {
      await redesApi.crear(nueva.trim());
      setNueva('');
    });
  }

  async function guardarEdicion() {
    const e = validarTexto(editNombre, 'El nombre', 50);
    if (e) return setAccionError(e);
    await ejecutar(async () => {
      await redesApi.actualizar(editId!, editNombre.trim());
      setEditId(null);
    });
  }

  if (loading) return <Loading text="Cargando redes…" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={data ?? []}
        keyExtractor={r => r.id}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <Banner message={error} />
            <Banner message={accionError} />
            <Field label="Nueva red social" value={nueva} onChangeText={setNueva} error={errNueva} placeholder="Ej. Threads" />
            <Button title="Agregar red" onPress={crear} loading={ocupado && !editId} />
          </View>
        }
        ListEmptyComponent={error ? undefined : <Empty text="No hay redes registradas." />}
        renderItem={({ item }) =>
          editId === item.id ? (
            <Card>
              <Field label="Nombre" value={editNombre} onChangeText={setEditNombre} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Button title="Guardar" onPress={guardarEdicion} loading={ocupado} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Cancelar" variant="secondary" onPress={() => setEditId(null)} />
                </View>
              </View>
            </Card>
          ) : (
            <Card>
              <Text style={s.h2}>{item.nombre}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Editar"
                    variant="secondary"
                    onPress={() => {
                      setEditId(item.id);
                      setEditNombre(item.nombre);
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Eliminar"
                    variant="danger"
                    onPress={() =>
                      Alert.alert('Eliminar red', `¿Eliminar "${item.nombre}"?`, [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Eliminar', style: 'destructive', onPress: () => ejecutar(() => redesApi.eliminar(item.id)) },
                      ])
                    }
                  />
                </View>
              </View>
            </Card>
          )
        }
      />
    </View>
  );
}
