import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Banner, Button, Field, Screen, s } from '../../components/ui';
import { authApi } from '../../lib/api';
import { ApiError } from '../../lib/http';
import { validarCorreo, validarPassword, validarTexto } from '../../lib/validate';

export default function Registro() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [errores, setErrores] = useState<Record<string, string | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function enviar() {
    const e = {
      nombre: validarTexto(nombre, 'El nombre', 120),
      correo: validarCorreo(correo),
      password: validarPassword(password),
      confirmar: password !== confirmar ? 'Las contraseñas no coinciden' : null,
    };
    setErrores(e);
    if (Object.values(e).some(Boolean)) return;
    setError(null);
    setCargando(true);
    const correoLimpio = correo.trim().toLowerCase();
    try {
      await authApi.registro({ nombre: nombre.trim(), correo: correoLimpio, password });
      router.replace({ pathname: '/verificar', params: { correo: correoLimpio } });
    } catch (err) {
      // 503: la cuenta se creó pero EmailJS falló; se puede pedir un reenvío desde la pantalla de verificación.
      if (err instanceof ApiError && err.status === 503) {
        router.replace({ pathname: '/verificar', params: { correo: correoLimpio, sinCorreo: '1' } });
        return;
      }
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta');
    } finally {
      setCargando(false);
    }
  }

  return (
    <Screen>
      <Text style={s.h1}>Crea tu cuenta</Text>
      <Text style={s.muted}>Te enviaremos un código de 6 dígitos para verificar tu correo.</Text>
      <Banner message={error} />
      <Field label="Nombre" value={nombre} onChangeText={setNombre} error={errores.nombre} autoComplete="name" />
      <Field
        label="Correo"
        value={correo}
        onChangeText={setCorreo}
        error={errores.correo}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        error={errores.password}
        secureTextEntry
        autoCapitalize="none"
      />
      <Field
        label="Confirmar contraseña"
        value={confirmar}
        onChangeText={setConfirmar}
        error={errores.confirmar}
        secureTextEntry
        autoCapitalize="none"
      />
      <Button title="Registrarme" onPress={enviar} loading={cargando} />
    </Screen>
  );
}
