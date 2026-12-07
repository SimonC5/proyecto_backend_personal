import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Banner, Button, Chips, Field, Loading, Screen, s } from '../../components/ui';
import { perfilesApi, redesApi, RedSocial } from '../../lib/api';
import { validarUrl } from '../../lib/validate';

export default function PerfilForm() {
  const p = useLocalSearchParams<{ usuarioId: string; redSocialId?: string; red?: string; url?: string }>();
  const router = useRouter();
  const editando = !!p.redSocialId;
  const [redes, setRedes] = useState<RedSocial[]>([]);
  const [redId, setRedId] = useState<string | null>(p.redSocialId ?? null);
  const [url, setUrl] = useState(p.url ?? '');
  const [errUrl, setErrUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(!editando);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (editando) return;
    // Solo se ofrecen las redes que la persona aún no tiene (la clave es red + persona).
    Promise.all([redesApi.listar(), perfilesApi.porPersona(p.usuarioId)])
      .then(([todas, existentes]) => {
        const usadas = new Set(existentes.map(x => String(x.red_social_id)));
        setRedes(todas.filter(r => !usadas.has(String(r.id))));
      })
      .catch(e => setError(e instanceof Error ? e.message : 'No se pudieron cargar las redes'))
      .finally(() => setCargando(false));
  }, [editando, p.usuarioId]);

  async function guardar() {
    if (!redId) return setError('Elige una red social');
    const e = validarUrl(url);
    setErrUrl(e);
    if (e) return;
    setError(null);
    setGuardando(true);
    try {
      if (editando) await perfilesApi.actualizar(redId, p.usuarioId, url.trim());
      else await perfilesApi.crear({ red_social_id: redId, usuario_id: p.usuarioId, url_perfil: url.trim() });
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return <Loading />;

  return (
    <Screen>
      <Stack.Screen options={{ title: editando ? 'Editar perfil' : 'Nuevo perfil' }} />
      <Banner message={error} />
      {editando ? (
        <Text style={s.h2}>{p.red}</Text>
      ) : redes.length === 0 ? (
        <Text style={s.muted}>Esta persona ya tiene un perfil en todas las redes disponibles. Crea más redes en la pestaña Redes.</Text>
      ) : (
        <Chips label="Red social" options={redes.map(r => ({ value: r.id, label: r.nombre }))} value={redId} onChange={setRedId} />
      )}
      <Field
        label="URL del perfil"
        value={url}
        onChangeText={setUrl}
        error={errUrl}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://instagram.com/usuario"
      />
      <Button
        title={editando ? 'Guardar cambios' : 'Agregar perfil'}
        onPress={guardar}
        loading={guardando}
        disabled={!editando && redes.length === 0}
      />
    </Screen>
  );
}
