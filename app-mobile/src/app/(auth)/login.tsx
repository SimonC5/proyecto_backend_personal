import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Platform, Text } from 'react-native';
import { Banner, Button, Field, Screen, s } from '../../components/ui';
import { authApi } from '../../lib/api';
import { AUTH_URL } from '../../lib/config';
import { ApiError } from '../../lib/http';
import { useSession } from '../../lib/session';
import { validarCorreo } from '../../lib/validate';

export default function Login() {
  const router = useRouter();
  const { iniciarSesion, aviso } = useSession();
  const params = useLocalSearchParams<{ correo?: string; verificado?: string }>();
  const [correo, setCorreo] = useState(params.correo ?? '');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errCorreo, setErrCorreo] = useState<string | null>(null);

  async function ingresar() {
    const e = validarCorreo(correo);
    setErrCorreo(e);
    if (e) return;
    if (!password) return setError('Escribe tu contraseña');
    setError(null);
    setCargando(true);
    try {
      const { token } = await authApi.login(correo.trim().toLowerCase(), password);
      await iniciarSesion(token);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        router.push({ pathname: '/verificar', params: { correo: correo.trim().toLowerCase() } });
        return;
      }
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setCargando(false);
    }
  }

  async function conProveedor(proveedor: 'google' | 'facebook') {
    setError(null);
    setCargando(true);
    try {
      // El backend redirige a APP_REDIRECT_URL con ?codigo=...; debe coincidir con este deep link.
      const retorno = Linking.createURL('oauth-callback');
      // Se envía la dirección de retorno: el backend la valida contra APP_REDIRECT_ALLOWLIST y la guarda con el state.
      const inicio = `${AUTH_URL}/api/auth/${proveedor}?redirect_uri=${encodeURIComponent(retorno)}`;
      if (Platform.OS === 'web') {
        // En el navegador se navega en la misma pestaña: al volver, /oauth-callback canjea el código e inicia sesión.
        window.location.assign(inicio);
        return;
      }
      const res = await WebBrowser.openAuthSessionAsync(inicio, retorno);
      if (res.type !== 'success') {
        if (res.type === 'cancel' || res.type === 'dismiss') setError('Ingreso cancelado.');
        return;
      }
      const params = Linking.parse(res.url).queryParams ?? {};
      if (typeof params.error === 'string' && params.error) throw new Error(params.error);
      const codigo = params.codigo;
      if (typeof codigo !== 'string' || !codigo) throw new Error('El proveedor no devolvió un código de acceso.');
      const { token } = await authApi.canjearCodigoOAuth(codigo);
      await iniciarSesion(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el ingreso externo');
    } finally {
      setCargando(false);
    }
  }

  return (
    <Screen>
      <Text style={s.h1}>Gestión de personal</Text>
      <Text style={s.muted}>Ingresa con tu cuenta para administrar personas, teléfonos y redes sociales.</Text>
      <Banner kind="ok" message={params.verificado ? 'Correo verificado. Ya puedes iniciar sesión.' : null} />
      <Banner message={aviso} />
      <Banner message={error} />
      <Field
        label="Correo"
        value={correo}
        onChangeText={setCorreo}
        error={errCorreo}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="tu@correo.com"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        placeholder="••••••••"
        onSubmitEditing={ingresar}
      />
      <Button title="Ingresar" onPress={ingresar} loading={cargando} />
      {cargando ? (
        <Text style={[s.muted, { textAlign: 'center' }]}>
          Conectando… si el servidor estaba dormido puede tardar hasta un minuto.
        </Text>
      ) : null}
      <Button title="Continuar con Google" variant="secondary" onPress={() => conProveedor('google')} disabled={cargando} />
      <Button title="Continuar con Facebook" variant="secondary" onPress={() => conProveedor('facebook')} disabled={cargando} />
      <Button title="Crear una cuenta" variant="link" onPress={() => router.push('/registro')} />
    </Screen>
  );
}
