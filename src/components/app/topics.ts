import type { SectionId } from '../../lib/questionnaire/types';

/** One friendly line when a topic starts: what comes, and why it matters. */
export const topicIntros: Record<SectionId, string> = {
  Q01: 'Empezamos por tu hogar, para preguntar solo lo que corresponde.',
  Q02: 'Ingresos: la base para valorar si cubren los gastos.',
  Q03: 'Gastos. Si no conoces la cifra exacta, puedes indicar un intervalo.',
  Q04: 'Deudas pendientes y cuotas mensuales.',
  Q05: 'Dinero disponible: sirve para valorar tu colchón de seguridad.',
  Q06: 'Patrimonio: vivienda, vehículos o inversiones, si los hay.',
  Q07: 'Hábitos financieros. No hay respuestas correctas ni incorrectas.',
  Q08: 'Imprevistos: cómo afectaría una bajada de ingresos.',
  Q11: 'Algunos detalles más, según tus respuestas.',
  Q09: 'Conviene aclarar un dato. Puede tener una explicación.',
  Q10: 'Último repaso.',
};
