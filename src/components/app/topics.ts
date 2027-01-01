import { localised, msg } from '../../lib/i18n';
import type { SectionId } from '../../lib/questionnaire/types';

/** One friendly line when a topic starts: what comes, and why it matters. */
export const topicIntros: Record<SectionId, string> = localised({
  Q01: msg('topics.empezamos_por_tu_hogar_para'),
  Q02: msg('topics.ingresos_la_base_para_valorar'),
  Q03: msg('topics.gastos_si_no_conoces_la'),
  Q04: msg('topics.deudas_pendientes_y_cuotas_mensuales'),
  Q05: msg('topics.dinero_disponible_sirve_para_valorar'),
  Q06: msg('topics.patrimonio_vivienda_vehiculos_o_inversiones'),
  Q07: msg('topics.habitos_financieros_no_hay_respuestas'),
  Q08: msg('topics.imprevistos_como_afectaria_una_bajada'),
  Q11: msg('topics.algunos_detalles_mas_segun_tus'),
  Q09: msg('topics.conviene_aclarar_un_dato_puede'),
  Q10: msg('topics.ultimo_repaso'),
});
