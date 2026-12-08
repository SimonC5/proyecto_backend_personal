import { Alert, Platform } from 'react-native';

/**
 * Pide confirmación antes de una acción destructiva.
 * En la web, Alert.alert con botones no hace nada (react-native-web no lo implementa),
 * así que allí se usa window.confirm.
 */
export function confirmarEliminar(titulo: string, mensaje: string, alAceptar: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensaje}`)) alAceptar();
    return;
  }
  Alert.alert(titulo, mensaje, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: alAceptar },
  ]);
}
