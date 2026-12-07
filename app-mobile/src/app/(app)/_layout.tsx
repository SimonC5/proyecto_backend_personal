import { Stack } from 'expo-router';
import { colors } from '../../components/ui';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="persona/[id]" options={{ title: 'Persona' }} />
      <Stack.Screen name="persona-form" options={{ title: 'Persona', presentation: 'modal' }} />
      <Stack.Screen name="telefono-form" options={{ title: 'Teléfono', presentation: 'modal' }} />
      <Stack.Screen name="perfil-form" options={{ title: 'Perfil social', presentation: 'modal' }} />
    </Stack>
  );
}
