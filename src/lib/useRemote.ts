import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/** Carga datos al enfocar la pantalla (así las listas se refrescan al volver de un formulario). */
export function useRemote<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const cargada = useRef(false);

  const load = useCallback(async (manual: boolean) => {
    if (manual) setRefreshing(true);
    else if (!cargada.current) setLoading(true);
    try {
      setData(await loaderRef.current());
      setError(null);
      cargada.current = true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load]),
  );

  return { data, error, loading, refreshing, reload: () => load(true) };
}
