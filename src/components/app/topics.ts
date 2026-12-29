import type { SectionId } from '../../lib/questionnaire/types';

/** One friendly line when a topic starts: what comes, and why it matters. */
export const topicIntros: Record<SectionId, string> = {
  Q01: 'Empezamos por tu casa. Así solo preguntamos lo que te toca.',
  Q02: 'Ahora, los ingresos. Son la base para ver si el dinero alcanza.',
  Q03: 'Toca hablar de gastos. Si no sabes la cifra exacta, puedes dar un intervalo.',
  Q04: 'Deudas y cuotas. Pesan mucho en lo que queda cada mes.',
  Q05: 'El dinero que tienes a mano. Dice cómo aguantarías un imprevisto.',
  Q06: 'Lo que tienes: casa, vehículos o inversiones, si los hay.',
  Q07: 'Algunos hábitos. No hay respuestas buenas ni malas.',
  Q08: '¿Y si algo cambia? Sirve para ver cómo aguantarías un bache.',
  Q11: 'Unos detalles más, solo sobre lo que sale en tus respuestas.',
  Q09: 'Vamos a aclarar una cosa. Puede tener una buena explicación.',
  Q10: 'Último repaso.',
};
