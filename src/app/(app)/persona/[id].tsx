import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Banner, Button, Card, Loading, Screen, s } from '../../../components/ui';
import { perfilesApi, personasApi, telefonosApi } from '../../../lib/api';
import { useRemote } from '../../../lib/useRemote';
import { soloFecha } from '../../../lib/validate';

export default function DetallePersona() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [accionError, setAccionError] = useState<string | null>(null);
  const { data, error, loading, reload } = useRemote(async () => {
    const [persona, telefonos, perfiles] = await Promise.all([
      personasApi.detalle(id),
      telefonosApi.porPersona(id),
      perfilesApi.porPersona(id),
    ]);
    return { persona, telefonos, perfiles };
  });

  function confirmar(titulo: string, mensaje: string, accion: () => Promise<unknown>, alTerminar?: () => void) {
    Alert.alert(titulo, mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setAccionError(null);
          try {
            await accion();
            if (alTerminar) alTerminar();
            else await reload();
          } catch (e) {
            setAccionError(e instanceof Error ? e.message : 'No se pudo completar la acción');
          }
        },
      },
    ]);
  }

  if (loading) return <Loading text="Cargando…" />;
  if (!data)
    return (
      <Screen>
        <Banner message={error ?? 'No se encontró la persona'} />
        <Button title="Reintentar" onPress={reload} />
      </Screen>
    );

  const { persona, telefonos, perfiles } = data;
  const nombre = `${persona.nombre} ${persona.apellido}`;

  return (
    <Screen>
      <Stack.Screen options={{ title: nombre }} />
      <Banner message={error} />
      <Banner message={accionError} />
      <Card>
        <Text style={s.h1}>{nombre}</Text>
        <Text style={s.muted}>
          {persona.edad} años · {persona.ciudad}
        </Text>
        <Text style={s.muted}>Nacimiento: {soloFecha(persona.fecha_nacimiento)}</Text>
      </Card>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button
            title="Editar"
            variant="secondary"
            onPress={() => router.push({ pathname: '/persona-form', params: { id } })}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Eliminar"
            variant="danger"
            onPress={() =>
              confirmar(
                'Eliminar persona',
                `¿Eliminar a ${nombre}? Se desactivará su registro.`,
                () => personasApi.eliminar(id),
                () => router.back(),
              )
            }
          />
        </View>
      </View>

      <View style={s.row}>
        <Text style={s.h2}>Teléfonos</Text>
        <Button
          title="Agregar"
          variant="link"
          onPress={() => router.push({ pathname: '/telefono-form', params: { usuarioId: id } })}
        />
      </View>
      {telefonos.length === 0 ? <Text style={s.muted}>Sin teléfonos registrados.</Text> : null}
      {telefonos.map(t => (
        <Card key={t.id}>
          <Text style={s.h2}>{t.numero}</Text>
          <Text style={s.muted}>
            {t.tipo} · {t.activo ? 'Activo' : 'Inactivo'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <View style={{ flex: 1 }}>
              <Button
                title="Editar"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/telefono-form',
                    params: { usuarioId: id, id: t.id, numero: t.numero, tipo: t.tipo, activo: t.activo ? '1' : '0' },
                  })
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Eliminar"
                variant="danger"
                onPress={() => confirmar('Eliminar teléfono', `¿Eliminar ${t.numero}?`, () => telefonosApi.eliminar(t.id))}
              />
            </View>
          </View>
        </Card>
      ))}

      <View style={s.row}>
        <Text style={s.h2}>Perfiles sociales</Text>
        <Button
          title="Agregar"
          variant="link"
          onPress={() => router.push({ pathname: '/perfil-form', params: { usuarioId: id } })}
        />
      </View>
      {perfiles.length === 0 ? <Text style={s.muted}>Sin perfiles registrados.</Text> : null}
      {perfiles.map(p => (
        <Card key={p.red_social_id}>
          <Text style={s.h2}>{p.red_social}</Text>
          <Text style={s.muted} selectable>
            {p.url_perfil}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <View style={{ flex: 1 }}>
              <Button
                title="Editar"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/perfil-form',
                    params: { usuarioId: id, redSocialId: p.red_social_id, red: p.red_social, url: p.url_perfil },
                  })
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Eliminar"
                variant="danger"
                onPress={() =>
                  confirmar('Eliminar perfil', `¿Eliminar el perfil de ${p.red_social}?`, () =>
                    perfilesApi.eliminar(p.red_social_id, id),
                  )
                }
              />
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
