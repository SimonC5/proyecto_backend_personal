import { Redirect } from 'expo-router';

// El navegador de autenticación abre appmobile://oauth-callback?codigo=...; el código lo lee
// login.tsx desde el resultado de openAuthSessionAsync. Esta ruta solo evita una pantalla "no encontrada".
export default function OAuthCallback() {
  return <Redirect href="/" />;
}
