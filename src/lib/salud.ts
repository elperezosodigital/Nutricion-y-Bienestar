// Versión para web y Android: Apple Salud no existe ahí.
import type { ApiSalud } from './salud.tipos';

export const salud: ApiSalud = {
  disponible: () => false,
  pedirPermisos: async () => false,
  leerDia: async () => ({ pasos: null, kcalActivas: null, kcalReposo: null, sueno: null, entrenamientos: [] }),
  leerPesajes: async () => [],
  leerComidasReloj: async () => [],
  leerEntrenosReloj: async () => [],
  leerFitness: async () => ({}),
  leerRegla: async () => ({}),
  guardarEntrenoGym: async () => undefined,
  guardarComida: async () => undefined,
};
