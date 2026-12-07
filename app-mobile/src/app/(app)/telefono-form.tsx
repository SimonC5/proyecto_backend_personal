import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Banner, Button, Chips, Field, Screen, s } from '../../components/ui';
import { telefonosApi } from '../../lib/api';
import { TIPOS_TELEFONO, TipoTelefono, validarTelefono } from '../../lib/validate';

const OPCIONES = TIPOS_TELEFONO.map(t => ({ value: t, label: t }));

export default function TelefonoForm() {
  const p = useLocalSearchParams<{ usuarioId: string; id?: string; numero?: string; tipo?: string; activo?: string }>();
  const router = useRouter();
  const editando = !!p.id;
  const [numero, setNumero] = useState(p.numero ?? '');
  const [tipo, setTipo] = useState<TipoTelefono>(
    TIPOS_TELEFONO.includes(p.tipo as TipoTelefono) ? (p.tipo as TipoTelefono) : 'Celular',
  );
  const [activo, setActivo] = useState(p.activo !== '0');
  const [errNumero, setErrNumero] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    const e = validarTelefono(numero);
    setErrNumero(e);
    if (e) return;
    setError(null);
    setGuardando(true);
    try {
      const datos = { numero: numero.trim(), tipo, activo };
      if (editando) await telefonosApi.actualizar(p.id!, datos);
      else await telefonosApi.crear({ usuario_id: p.usuarioId, ...datos });
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: editando ? 'Editar teléfono' : 'Nuevo teléfono' }} />
      <Banner message={error} />
      <Field
        label="Número"
        value={numero}
        onChangeText={setNumero}
        error={errNumero}
        keyboardType="phone-pad"
        placeholder="+573001234567"
      />
      <Chips label="Tipo" options={OPCIONES} value={tipo} onChange={setTipo} />
      <View style={s.row}>
        <Text style={s.label}>Activo</Text>
        <Switch value={activo} onValueChange={setActivo} />
      </View>
      <Button title={editando ? 'Guardar cambios' : 'Agregar teléfono'} onPress={guardar} loading={guardando} />
    </Screen>
  );
}
