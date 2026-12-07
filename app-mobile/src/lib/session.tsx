import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setToken, setUnauthorizedHandler } from './http';

const CLAVE = 'auth_token';

type Sesion = {
  token: string | null;
  lista: boolean;
  aviso: string | null;
  iniciarSesion: (token: string) => Promise<void>;
  cerrarSesion: (aviso?: string) => Promise<void>;
};

const Contexto = createContext<Sesion | null>(null);

/** Lee el "exp" del JWT para descartar tokens vencidos al abrir la app. */
function jwtVigente(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return typeof exp === 'number' ? exp * 1000 > Date.now() + 5_000 : true;
  } catch {
    return false;
  }
}

async function guardar(token: string | null) {
  try {
    if (token) await SecureStore.setItemAsync(CLAVE, token);
    else await SecureStore.deleteItemAsync(CLAVE);
  } catch {
    // Sin almacenamiento seguro (p. ej. web): la sesión dura mientras la app esté abierta.
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [lista, setLista] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const cerrarSesion = useCallback(async (mensaje?: string) => {
    setToken(null);
    setTokenState(null);
    setAviso(mensaje ?? null);
    await guardar(null);
  }, []);

  const iniciarSesion = useCallback(async (nuevo: string) => {
    setToken(nuevo);
    setTokenState(nuevo);
    setAviso(null);
    await guardar(nuevo);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void cerrarSesion('Tu sesión venció. Inicia sesión de nuevo.'));
    return () => setUnauthorizedHandler(null);
  }, [cerrarSesion]);

  useEffect(() => {
    (async () => {
      try {
        const guardado = await SecureStore.getItemAsync(CLAVE);
        if (guardado && jwtVigente(guardado)) {
          setToken(guardado);
          setTokenState(guardado);
        } else if (guardado) {
          await guardar(null);
        }
      } catch {
        // ignorar: se pedirá iniciar sesión
      } finally {
        setLista(true);
      }
    })();
  }, []);

  const valor = useMemo(
    () => ({ token, lista, aviso, iniciarSesion, cerrarSesion }),
    [token, lista, aviso, iniciarSesion, cerrarSesion],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSession() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}
