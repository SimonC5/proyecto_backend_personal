import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Text } from 'react-native';
import { Banner, Button, Loading, Screen, s } from '../components/ui';
import { authApi } from '../lib/api';
import { useSession } from '../lib/session';

// Retorno de Google/Facebook.
// - Web: el backend redirige aquí con ?codigo=... (o ?error=...). Se canjea el código y se inicia sesión.
// - Android/iOS: openAuthSessionAsync (login.tsx) ya recibe la URL y canjea el código; aquí solo se redirige.
export default function OAuthCallback() {
  const router = useRouter();
  const { token, iniciarSesion } = useSession();
  const params = useLocalSearchParams<{ codigo?: string; error?: string }>();
  const [error, setError] = useState<string | null>(null);
  const iniciado = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || iniciado.current) return;
    iniciado.current = true;
    if (params.error) return setError(String(params.error));
    if (!params.codigo) return setError('El proveedor no devolvió un código de acceso.');
    authApi
      .canjearCodigoOAuth(String(params.codigo))
      .then(async ({ token: nuevo }) => {
        await iniciarSesion(nuevo);
        router.replace('/');
      })
      .catch(e => setError(e instanceof Error ? e.message : 'No se pudo completar el ingreso externo'));
  }, [params.codigo, params.error, iniciarSesion, router]);

  if (Platform.OS !== 'web') return <Redirect href="/" />;
  if (!error) return token ? <Redirect href="/" /> : <Loading />;
  return (
    <Screen>
      <Text style={s.h1}>No se pudo iniciar sesión</Text>
      <Banner message={error} />
      <Button title="Volver a iniciar sesión" onPress={() => router.replace('/login')} />
    </Screen>
  );
}
