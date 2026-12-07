import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Banner, Button, Field, Loading, Screen } from '../../components/ui';
import { personasApi } from '../../lib/api';
import { soloFecha, validarFecha, validarTexto } from '../../lib/validate';

export default function PersonaForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const editando = !!id;
  const [valores, setValores] = useState({ nombre: '', apellido: '', fecha_nacimiento: '', ciudad: '' });
  const [errores, setErrores] = useState<Record<string, string | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(editando);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!id) return;
    personasApi
      .detalle(id)
      .then(p =>
        setValores({
          nombre: p.nombre,
          apellido: p.apellido,
          fecha_nacimiento: soloFecha(p.fecha_nacimiento),
          ciudad: p.ciudad,
        }),
      )
      .catch(e => setError(e instanceof Error ? e.message : 'No se pudo cargar la persona'))
      .finally(() => setCargandoInicial(false));
  }, [id]);

  const set = (campo: keyof typeof valores) => (t: string) => setValores(v => ({ ...v, [campo]: t }));

  async function guardar() {
    const e = {
      nombre: validarTexto(valores.nombre, 'El nombre', 80),
      apellido: validarTexto(valores.apellido, 'El apellido', 80),
      fecha_nacimiento: validarFecha(valores.fecha_nacimiento),
      ciudad: validarTexto(valores.ciudad, 'La ciudad', 100),
    };
    setErrores(e);
    if (Object.values(e).some(Boolean)) return;
    setError(null);
    setGuardando(true);
    const datos = {
      nombre: valores.nombre.trim(),
      apellido: valores.apellido.trim(),
      fecha_nacimiento: valores.fecha_nacimiento.trim(),
      ciudad: valores.ciudad.trim(),
    };
    try {
      if (editando) await personasApi.actualizar(id!, datos);
      else await personasApi.crear(datos);
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  }

  if (cargandoInicial) return <Loading />;

  return (
    <Screen>
      <Stack.Screen options={{ title: editando ? 'Editar persona' : 'Nueva persona' }} />
      <Banner message={error} />
      <Field label="Nombre" value={valores.nombre} onChangeText={set('nombre')} error={errores.nombre} />
      <Field label="Apellido" value={valores.apellido} onChangeText={set('apellido')} error={errores.apellido} />
      <Field
        label="Fecha de nacimiento (AAAA-MM-DD)"
        value={valores.fecha_nacimiento}
        onChangeText={set('fecha_nacimiento')}
        error={errores.fecha_nacimiento}
        placeholder="1998-04-12"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <Field label="Ciudad" value={valores.ciudad} onChangeText={set('ciudad')} error={errores.ciudad} />
      <Button title={editando ? 'Guardar cambios' : 'Crear persona'} onPress={guardar} loading={guardando} />
    </Screen>
  );
}
