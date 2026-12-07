import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Banner, Button, Field, Screen, s } from '../../components/ui';
import { authApi } from '../../lib/api';
import { validarCodigo, validarCorreo } from '../../lib/validate';

export default function Verificar() {
  const router = useRouter();
  const params = useLocalSearchParams<{ correo?: string; sinCorreo?: string }>();
  const [correo, setCorreo] = useState(params.correo ?? '');
  const [codigo, setCodigo] = useState('');
  const [errCodigo, setErrCodigo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    params.sinCorreo ? 'Tu cuenta se creó, pero no pudimos enviar el correo. Pulsa "Reenviar código".' : null,
  );
  const [cargando, setCargando] = useState(false);
  const [reenviando, setReenviando] = useState(false);

  async function verificar() {
    const e = validarCodigo(codigo) ?? validarCorreo(correo);
    setErrCodigo(e);
    if (e) return;
    setError(null);
    setCargando(true);
    try {
      await authApi.verificar(correo.trim().toLowerCase(), codigo.trim());
      router.replace({ pathname: '/login', params: { correo: correo.trim().toLowerCase(), verificado: '1' } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo verificar');
    } finally {
      setCargando(false);
    }
  }

  async function reenviar() {
    const e = validarCorreo(correo);
    if (e) return setError(e);
    setError(null);
    setReenviando(true);
    try {
      const r = await authApi.reenviar(correo.trim().toLowerCase());
      setInfo(r.mensaje);
    } catch (err) {
      setInfo(null);
      setError(err instanceof Error ? err.message : 'No se pudo reenviar el código');
    } finally {
      setReenviando(false);
    }
  }

  return (
    <Screen>
      <Text style={s.h1}>Verifica tu correo</Text>
      <Text style={s.muted}>Escribe el código de 6 dígitos que enviamos a tu correo. Vence en 15 minutos.</Text>
      <Banner kind="ok" message={info} />
      <Banner message={error} />
      <Field
        label="Correo"
        value={correo}
        onChangeText={setCorreo}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Field
        label="Código"
        value={codigo}
        onChangeText={t => setCodigo(t.replace(/\D/g, '').slice(0, 6))}
        error={errCodigo}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="123456"
        onSubmitEditing={verificar}
      />
      <Button title="Verificar" onPress={verificar} loading={cargando} />
      <Button title="Reenviar código" variant="secondary" onPress={reenviar} loading={reenviando} />
    </Screen>
  );
}
