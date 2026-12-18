/** Qué avisos están prendidos y a qué hora. Horas en formato "HH:MM". */
export interface AjustesAvisos {
  descanso: boolean;
  comidas: boolean;
  pesaje: boolean;
  resumen: boolean;
  checkin: boolean;
  pareja: boolean;
  desayuno: string;
  almuerzo: string;
  cena: string;
  horaPesaje: string;
}

export const AVISOS_INICIALES: AjustesAvisos = {
  descanso: true,
  comidas: true,
  pesaje: true,
  resumen: true,
  checkin: true,
  pareja: true,
  desayuno: '09:00',
  almuerzo: '13:30',
  cena: '20:00',
  horaPesaje: '07:00',
};

