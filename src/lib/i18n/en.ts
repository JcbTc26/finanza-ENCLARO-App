/** English (en-GB). Same ids and parameters as `es.ts`; the type enforces the ids. */
import type { MessageId } from './es';

export const en: Record<MessageId, string> = {
  'amount.a': ' to ',
  'app_header.volver_al_paso_anterior': 'Back to the previous step',
  'app_header.salir': 'Exit',
  'breakdown.entre_y': 'between {0} and {1}',
  'breakdown.pon_0_en_lo_que': "Enter 0 for anything you don't pay.",
  'breakdown.cada_cuanto': 'How often: {0}',
  'breakdown.maximo': 'Maximum: {0}',
  'breakdown.total_al_ano_al_mes': 'Total: {0} a year · {1} a month.',
  'breakdown.suma_incompleta_al_menos_al':
    'Incomplete total: at least {0} a year. Missing: {1}.',
  'breakdown.el_total_se_calcula_al':
    'The total is worked out once the parts are filled in.',
  'diagnosis_screen.para_compartir': 'To share',
  'diagnosis_screen.tu': 'You',
  'diagnosis_screen.tu_hogar': 'Your household',
  'diagnosis_screen.tu_diagnostico': 'Your assessment',
  'diagnosis_screen.diagnostico_del_hogar': 'Household assessment',
  'diagnosis_screen.diagnostico_de_tu_hogar': 'Your household assessment',
  'diagnosis_screen.que_ver': 'What to see',
  'diagnosis_screen.secciones_del_informe': 'Report sections',
  'diagnosis_screen.de_mejora': ' for improvement',
  'diagnosis_screen.esta_vista_no_muestra_tus':
    'This view does not show your answers. Anyone using this device can switch tabs and see them.',
  'diagnosis_screen.si_otras_personas_usan_o':
    'If other people use or look at this device, they could see what is on the screen.',
  'diagnosis_screen.planificacion_y_futuro_financiero':
    'Planning and financial future',
  'diagnosis_screen.tu_plan_de_mejora_financiera':
    'Your financial improvement plan',
  'diagnosis_screen.revisar_y_completar': 'Review and complete',
  'diagnosis_screen.opcional_y_educativo_lo_primero':
    'Optional and educational. Your improvement plan still comes first.',
  'diagnosis_screen.abrir_esta_seccion': 'Open this section',
  'diagnosis_screen.para_completar_o_cambiar_respuestas':
    'To complete or change answers, go back to “You”.',
  'diagnosis_screen.ver_resumen_provisional': 'See provisional summary',
  'diagnosis_screen.salir_y_borrar': 'Exit and erase',
  'diagnosis_screen.diagnostico': 'Assessment',
  'diagnosis_screen.plan': 'Plan',
  'diagnosis_screen.respuestas': 'Answers',
  'diagnosis_screen.este_es_t': 'here is {0}',
  'diagnosis_screen.este_es_el_d': 'here is the {0}',
  'diagnosis_screen.lo_que_falta_y_hasta':
    'What is missing and how far to trust this',
  'diagnosis_screen.no_falta_ningun_dato_que':
    'No missing information would change the areas reviewed.',
  'diagnosis_screen.que_no_se_ha_podido': 'What could not be assessed (',
  'diagnosis_screen.respondidas': 'Answered',
  'diagnosis_screen.no_lo_se': "I don't know",
  'diagnosis_screen.prefiero_no_responder': "I'd rather not answer",
  'diagnosis_screen.no_me_corresponde': "Doesn't apply to me",
  'diagnosis_screen.preguntas_pendientes': 'Pending questions',
  'diagnosis_screen.responder': 'Answer',
  'diagnosis_screen.informacion_importante_que_falta':
    'Important information missing',
  'diagnosis_screen.completar_datos': 'Complete information (',
  'diagnosis_screen.completar': 'Complete',
  'diagnosis_screen.no_tienes_que_dar_lo':
    "You don't have to give anything you don't know or don't want to share.",
  'diagnosis_screen.preguntas_opcionales': 'Optional questions',
  'diagnosis_screen.no_cambian_las_cifras_anaden':
    "They don't change the figures. They add context about habits, support and where spending goes.",
  'diagnosis_screen.preguntas_opcionales_2': 'optional questions',
  'diagnosis_screen.tus_respuestas': 'Your answers',
  'diagnosis_screen.al_cambiar_una_se_vuelve':
    'If you change one, everything is recalculated. ',
  'diagnosis_screen.son_respuestas_personales_en_un':
    'These are personal answers. On a shared device, someone else could see them.',
  'diagnosis_screen.cambiar': 'Change',
  'findings.problema_detectado': 'Problem detected',
  'findings.posible_senal_de_alerta': 'Possible warning sign',
  'findings.falta_informacion': 'Information missing',
  'findings.para_tener_en_cuenta': 'Worth bearing in mind',
  'findings.entre_y': 'between {0} and {1}',
  'findings.lo_que_has_contado': 'What you told us',
  'findings.ver_algo_que_es_solo': 'See something that is only about you',
  'findings.en_un_dispositivo_compartido_otra':
    'On a shared device, someone else could see it.',
  'findings.sobre_ti': 'About you',
  'findings.el_hogar': 'The household',
  'findings.en_que_se_basa': 'What this is based on',
  'findings.ahorro_posible_estimado_solo_si':
    'Estimated possible saving, only if changed',
  'findings.coste_estimado': 'Estimated cost',
  'findings.al_mes': ' a month, ',
  'findings.al_ano': ' a year.',
  'findings.a_tener_en_cuenta': 'To bear in mind',
  'findings.falta_saber': 'Still unknown',
  'findings.que_cambiaria_la_conclusion': 'What would change the conclusion',
  'findings.confianza_en_los_datos': 'Confidence in the data: ',
  'findings.todavia_hay_preguntas_sobre_esto':
    ' There are still unanswered questions about this.',
  'findings.fuente': 'Source',
  'findings.sale_de_lo_que_has':
    'This comes from what you told us. It is not a judgement or advice.',
  'findings.no_vemos_senales_en_lo':
    'We see no warning signs in what we could review. That does not mean everything is fine.',
  'findings.lo_que_no_hemos_podido': 'What we could not check (',
  'future_planning.hay_algo_serio_que_conviene':
    'There is something serious to sort out before thinking about the long term.',
  'future_planning.faltan_datos_para_valorarlo':
    'There is not enough information to assess it.',
  'future_planning.conviene_reforzar_la_proteccion_antes':
    'It is worth strengthening your protection before taking on risk.',
  'future_planning.no_se_ve_un_motivo':
    'We see no reason to stabilise or protect first. This is not a signal to invest.',
  'future_planning.limitada': 'Limited',
  'future_planning.condicionada': 'Conditional',
  'future_planning.sin_limitaciones_observadas': 'No limitations observed',
  'future_planning.no_se_puede_valorar': 'Cannot be assessed',
  'future_planning.hoy_hay_poco_margen_para':
    'Right now there is little room to withstand money losing value.',
  'future_planning.hay_factores_que_reducen_el':
    'Some factors reduce your room to withstand a fall in value.',
  'future_planning.con_lo_que_has_contado':
    'Based on what you told us, we see no limits.',
  'future_planning.faltan_datos_o_respuestas_para':
    'Information or answers are missing to describe it.',
  'future_planning.es_de_cada_persona_no':
    'This belongs to each person: it is not shown in this view.',
  'future_planning.opcional_no_cambia_tu_diagnostico':
    'Optional. It does not change your assessment or your plan, and it is not saved.',
  'future_planning.borrar_estas_respuestas': 'Erase these answers',
  'future_planning.ver_lo_que_es_solo': 'See what is only about you',
  'future_planning.en_un_dispositivo_compartido_otra':
    'On a shared device, someone else could see it.',
  'future_planning.con_las_cifras_no_se':
    'The figures show no limits. We still need the time frame and what a fall would mean, which are personal to each person.',
  'future_planning.cuatro_cosas_distintas_que_no':
    'Four different things, which are not added together. This is educational information, not advice.',
  'future_planning.preparacion_financiera': 'Financial readiness',
  'future_planning.capacidad_de_asumir_perdidas': 'Capacity to bear losses',
  'future_planning.plazo_y_efecto_de_una': 'Time frame and effect of a fall',
  'future_planning.tolerancia_al_riesgo': 'Risk tolerance',
  'future_planning.como_dices_que_reaccionarias_no':
    'How you say you would react. It does not improve your capacity.',
  'future_planning.has_respondido': 'You answered:',
  'future_planning.y': ' and ',
  'future_planning.sin_responder': 'Not answered.',
  'future_planning.dos_situaciones_de_ejemplo': 'Two example situations',
  'future_planning.conocimientos_financieros': 'Financial knowledge',
  'future_planning.para_saber_que_conviene_repasar':
    'To see what is worth revisiting. There is no mark.',
  'future_planning.conviene_repasar': 'Worth revisiting:',
  'future_planning.no_hay_nada_senalado_para':
    'There is nothing flagged to revisit.',
  'future_planning.seis_preguntas_cortas': 'Six short questions',
  'future_planning.para_aprender': 'To learn',
  'future_planning.el_mismo_contenido_para_todo':
    'The same content for everyone.',
  'future_planning.ten_en_cuenta': 'Bear in mind:',
  'future_planning.en_que_se_basa': 'What this is based on',
  'future_planning.se_abre_en_otra_pestana': ' (opens in a new tab)',
  'group_screen.si': 'Yes',
  'group_screen.opcional': 'Optional.',
  'group_screen.elige_una_opcion': 'Choose an option',
  'group_screen.como_indicarlo': 'How to give it: {0}',
  'group_screen.se_el_total': 'I know the total',
  'group_screen.calcularlo_por_partes': 'Work it out in parts',
  'group_screen.cada_cuanto': 'How often: {0}',
  'group_screen.pagas_al_ano': 'Payments a year',
  'group_screen.por_ejemplo_15': 'For example: 15',
  'group_screen.no_tienes_la_cifra': "Don't have the figure?",
  'group_screen.no_lo_tienes_claro': 'Not sure?',
  'group_screen.dar_un_intervalo': 'Give a range',
  'group_screen.maximo_en_euros': 'Maximum in euros',
  'group_screen.arriba_la_cantidad_mas_baja':
    'Above, the lowest likely amount.',
  'group_screen.si_no_puedes_dar_el': "If you can't give this: {0}",
  'group_screen.todo_en_esta_pantalla_es':
    'Everything on this screen is optional.',
  'group_screen.te_lo_preguntamos_porque': 'We ask because ',
  'group_screen.continuar': 'Continue',
  'mode_selection.datos_principales': 'Main information',
  'mode_selection.detalle': 'Detail',
  'mode_selection.opcionales': 'Optional',
  'mode_selection.de': '{0} ({1} of {2})',
  'mode_selection.en_casa': ' at home',
  'mode_selection.con_lo_que_has_contado':
    'based on what you told us, each month{0} you have {1} left.',
  'mode_selection.ingresos_gastos_deudas_ahorro_y':
    'Income, spending, debts, savings and assets.',
  'mode_selection.quien_vive_en_casa_que':
    'Who lives at home, what comes in, what goes out, debts and savings.',
  'mode_selection.sobre_ti': 'About you',
  'mode_selection.sobre_tu_hogar': 'About your household',
  'mode_selection.hecho': ': done.',
  'mode_selection.adelanto': 'A first look:',
  'mode_selection.si_cierras_o_recargas_la':
    'If you close or reload the page, you lose your answers.',
  'mode_selection.la_evaluacion_tiene_tres_partes':
    'The assessment has three parts:',
  'mode_selection.datos_principales_2': 'Main information.',
  'mode_selection.un_resumen_provisional': 'A provisional summary.',
  'mode_selection.informacion_adicional_si_hace_falta':
    'Further information, if needed.',
  'mode_selection.si_no_sabes_un_dato':
    "If you don't know something or would rather not say, you can tell us. It helps to have a payslip or bank statement to hand.",
  'mode_selection.tu_nombre_opcional': 'Your name (optional)',
  'mode_selection.solo_sirve_para_dirigirnos_a':
    'It is only used to address you. It is not saved or sent.',
  'mode_selection.comparacion': 'Comparison',
  'mode_selection.tus_cifras_frente_a_las':
    "Your figures against the household's.",
  'mode_selection.continuar_cuestionario': 'Continue the questionnaire',
  'mode_selection.empezar_cuestionario': 'Start the questionnaire',
  'mode_selection.volver_a_la_portada': 'Back to the home page',
  'mode_selection.que_situacion_financiera_quieres_evaluar':
    'Which financial situation do you want to assess?',
  'mode_selection.elige_una_opcion': 'Choose an option.',
  'mode_selection.para_elegir_una_opcion_necesitas':
    'You need to enable JavaScript to choose an option.',
  'mode_selection.elige_una_opcion_para_continuar':
    'Choose an option to continue.',
  'mode_selection.continuar': 'Continue',
  'overview_screen.ya_tenemos_los_datos_principales':
    'We now have the main information.',
  'overview_screen.resumen_provisional': 'Provisional summary',
  'overview_screen.cifras_sin_confirmar_hay_datos':
    'Unconfirmed figures: some information does not match.',
  'overview_screen.no_se_puede_calcular': 'Cannot be calculated',
  'overview_screen.faltan_datos': 'Information missing',
  'overview_screen.completar': 'Complete: {0} ({1})',
  'overview_screen.completar_2': 'Complete (',
  'overview_screen.lo_que_hemos_visto_hasta': 'What we have seen so far',
  'overview_screen.lo_que_queda_por_preguntar': 'What is still to be asked',
  'overview_screen.puede_cambiar_como_se_entienden':
    'It may change how the figures above are read.',
  'overview_screen.porque': 'Because ',
  'overview_screen.seguir_con_el_detalle': 'Continue with the detail',
  'overview_screen.terminar_aqui_y_revisar': 'Finish here and review',
  'overview_screen.revisar_respuestas': 'Review answers',
  'plan_report.por_si_sola_cubriria_lo':
    'On its own it would cover the monthly shortfall.',
  'plan_report.podria_cubrir_lo_que_falta':
    'It may or may not cover the shortfall, depending on the final figure.',
  'plan_report.por_si_sola_no_cubre':
    'On its own it does not cover the monthly shortfall.',
  'plan_report.no_sabemos_si_cubriria_lo':
    "We don't know whether it would cover the shortfall.",
  'plan_report.hasta': 'up to {0}',
  'plan_report.segun_indicas_se_puede_cambiar':
    'According to you, this can be changed. It is not yet a saving achieved:',
  'plan_report.estimacion_hipotetica_no_garantizada':
    'Hypothetical estimate, not guaranteed:',
  'plan_report.al_mes': ' a month, ',
  'plan_report.al_ano': ' a year.',
  'plan_report.opcional': ' (optional)',
  'plan_report.objetivo': 'Goal:',
  'plan_report.como_hacerlo_y_que_tener':
    'How to do it and what to bear in mind',
  'plan_report.que_puedes_hacer': 'What you can do',
  'plan_report.sabras_que_esta_hecho_cuando': 'You will know it is done when',
  'plan_report.condiciones': 'Conditions',
  'plan_report.riesgos_y_posibles_costes': 'Risks and possible costs',
  'plan_report.alternativas': 'Alternatives',
  'plan_report.datos_que_faltan': 'Missing information',
  'plan_report.por_que_te_lo_proponemos': 'Why we suggest it',
  'plan_report.como_se_leen_tus_gastos': 'How your spending is read',
  'plan_report.al_mes_2': ' · {0} a month',
  'plan_report.incluido_en_otro_gasto': ' (included in another expense)',
  'plan_report.tu_situacion_actual': 'Your current situation',
  'plan_report.margen_al_mes': 'Monthly margin',
  'plan_report.el_dinero_disponible_cubre': 'Available money covers',
  'plan_report.no_la_ha_revisado_un':
    ' It has not been reviewed by a professional.',
  'plan_report.objetivo_principal': 'Main goal',
  'plan_report.tus_prioridades': 'Your priorities',
  'plan_report.mas_estrategias': 'More strategies (',
  'plan_report.ver_algo_que_es_solo': 'See something that is only about you',
  'plan_report.en_un_dispositivo_compartido_otra':
    'On a shared device, someone else could see it.',
  'plan_report.lo_que_se_deja_para': 'What is left for later',
  'plan_report.donde_pedir_ayuda': 'Where to get help',
  'plan_report.se_abre_en_otra_pestana': '(opens in a new tab)',
  'plan_report.alcance_y_limites': 'Scope and limits',
  'plan_report.es_orientacion_educativa_calculada_a':
    'This is educational guidance, calculated as of today.',
  'plan_report.no_recomienda_productos_financieros_ni':
    'It does not recommend financial products or investments.',
  'plan_simulations.entre_y': 'between {0} and {1}',
  'plan_simulations.hoy_margen_mensual_real': 'Today, actual monthly margin',
  'plan_simulations.en_la_simulacion_margen_mensual':
    'In the simulation, monthly margin',
  'plan_simulations.diferencia_al_mes': 'Difference per month',
  'plan_simulations.diferencia_al_ano': 'Difference per year',
  'plan_simulations.recuperar_el_coste_del_cambio':
    'Recovering the cost of the change',
  'plan_simulations.no_se_recupera_con_estas':
    'Not recovered with these figures',
  'plan_simulations.escribe_una_cifra': 'Enter a figure.',
  'plan_simulations.escribe_una_cifra_valida': 'Enter a valid figure.',
  'plan_simulations.opcional': ' Optional',
  'plan_simulations.simular': 'Simulate',
  'plan_simulations.resultado_simulado_no_es_tu':
    'Simulated result: this is not your current situation',
  'plan_simulations.no_se_puede_calcular': 'Cannot be calculated',
  'plan_simulations.escenarios_hipoteticos_para_comparar_no':
    'Hypothetical scenarios to compare. They are not savings achieved and are not added together.',
  'plan_simulations.al_mes': ' a month ·',
  'plan_simulations.al_ano': 'a year',
  'plan_simulations.cuanto_menos_con_una_opcion':
    '{0}: how much less with a cheaper option',
  'plan_simulations.cuanto_reducirias_en_al_mes':
    'How much less you would spend on {0} a month',
  'plan_simulations.hoy_al_mes': 'Today: {0} a month.',
  'plan_simulations.hoy': 'Today: ',
  'plan_simulations.al_mes_2': ' a month.',
  'plan_simulations.nuevo_coste_mensual_de_la': 'New monthly housing cost',
  'plan_simulations.otros_gastos_nuevos_al_mes': 'Other new monthly costs',
  'plan_simulations.coste_de_hacer_el_cambio': 'Cost of making the change',
  'plan_simulations.coste_mensual_de_la_alternativa':
    'Monthly cost of the alternative',
  'plan_simulations.precio_de_venta': 'Sale price',
  'plan_simulations.deuda_pendiente_del_vehiculo':
    'Amount still owed on the vehicle',
  'plan_simulations.deuda_que_quedaria': 'Debt that would remain',
  'plan_simulations.ingresos_netos_adicionales_al_mes':
    'Additional net income a month',
  'plan_simulations.cuanto_apartarias_al_mes':
    'How much you would set aside a month',
  'plan_simulations.falta_para_cubrir_meses': 'Needed to cover {0} months',
  'plan_simulations.tiempo_necesario': 'Time needed',
  'plan_simulations.capital_pendiente': 'Outstanding principal',
  'plan_simulations.tipo_de_interes_nominal_tin':
    'Nominal interest rate (TIN), not the APR (TAE)',
  'plan_simulations.cuota_mensual': 'Monthly payment',
  'plan_simulations.meses_que_quedan': 'Months remaining',
  'plan_simulations.comision_por_pagar_antes': 'Early repayment fee',
  'plan_simulations.extra_cada_mes': 'Extra each month',
  'plan_simulations.pago_unico_ahora': 'One-off payment now',
  'plan_simulations.que_deuda': 'Which debt',
  'plan_simulations.meses_hasta_liquidar_hoy': 'Months to pay off, today',
  'plan_simulations.meses_hasta_liquidar_simulado':
    'Months to pay off, simulated',
  'plan_simulations.ahorro_en_intereses_estimado': 'Estimated interest saved',
  'plan_simulations.colchon_que_quedaria': 'Safety cushion left',
  'plan_simulations.despues': ', then ',
  'plan_simulations.avalancha': 'Avalanche',
  'plan_simulations.bola_de_nieve': 'Snowball',
  'plan_simulations.plazo_e_intereses': '{0}: term and interest',
  'plan_simulations.cuota_actual': '{0}: current payment',
  'plan_simulations.meses_que_quedan_2': '{0}: months remaining',
  'plan_simulations.oferta_cuota_mensual': 'Offer: monthly payment',
  'plan_simulations.oferta_meses': 'Offer: months',
  'plan_simulations.oferta_gastos_de_apertura': 'Offer: arrangement costs',
  'plan_simulations.coste_de_cancelar_lo_actual':
    'Cost of cancelling the current one',
  'plan_simulations.diferencia_en_el_total_a': 'Difference in total to pay',
  'plan_simulations.plazo': 'Term',
  'plan_simulations.meses_hoy_con_la_oferta':
    '{0} months today, {1} with the offer',
  'plan_simulations.reducir_un_gasto': 'Reduce an expense',
  'plan_simulations.cambiar_el_coste_de_la': 'Change the cost of housing',
  'plan_simulations.cambiar_el_coste_del_vehiculo':
    'Change the cost of the vehicle',
  'plan_simulations.aumentar_los_ingresos': 'Increase income',
  'plan_simulations.crear_un_colchon_de_seguridad': 'Build a safety cushion',
  'plan_simulations.pagar_mas_de_la_cuota': 'Pay more than the instalment',
  'plan_simulations.avalancha_frente_a_bola_de': 'Avalanche versus snowball',
  'plan_simulations.comparar_una_oferta_que_ya':
    'Compare an offer you already have',
  'plan_simulations.simulaciones': 'Simulations',
  'plan_simulations.prueba_cambios_con_tus_cifras':
    "Try changes with your figures. They are hypotheses: they don't change your answers and are not saved.",
  'plan_simulations.tus_simulaciones_juntas': 'Your simulations together',
  'progress_indicator.paso_de': 'Step {0} of {1}',
  'question_screen.si': 'Yes',
  'question_screen.numero': 'Number',
  'question_screen.tae_en': 'APR (TAE, in %)',
  'question_screen.mes_aaaa_mm': 'Month (YYYY-MM)',
  'question_screen.tu': 'You',
  'question_screen.sobre_ti': 'About you',
  'question_screen.te_lo_preguntamos_porque': 'We ask because ',
  'question_screen.pregunta_opcional': 'Optional question.',
  'question_screen.minimo_en_euros': 'Minimum in euros',
  'question_screen.cantidad_en_euros': 'Amount in euros',
  'question_screen.por_ejemplo_1_250_50': 'For example: 1,250.50',
  'question_screen.maximo_en_euros': 'Maximum in euros',
  'question_screen.la_cantidad_mas_alta_probable': 'The highest likely amount.',
  'question_screen.cada_cuanto': 'How often',
  'question_screen.pagas_al_ano': 'Payments a year',
  'question_screen.por_ejemplo_15': 'For example: 15',
  'question_screen.no_lo_se_exacto_dar': "I don't know exactly: give a range",
  'question_screen.porcentaje': 'Percentage',
  'question_screen.por_ejemplo_2027_03': 'For example: 2027-03',
  'question_screen.si_no_puedes_dar_el': "If you can't give this",
  'question_screen.continuar': 'Continue',
  'report.falta_saber': 'Still unknown: ',
  'report.ver_algo_que_es_solo': 'See something that is only about you',
  'report.en_un_dispositivo_compartido_otra':
    'On a shared device, someone else could see it.',
  'report.al_mes': 'a month',
  'report.al_ano': ' a year',
  'report.faltan_datos': 'Information missing',
  'report.resumen_mensual': 'Monthly summary',
  'report.margen_mensual': 'Monthly margin',
  'report.de_los_ingresos': '{0} of income',
  'report.el_dinero_disponible_cubre': 'Available money covers',
  'report.de_gastos_esenciales_y_cuotas':
    'of essential spending and debt payments',
  'report.ingresos_netos': 'Net income',
  'report.gastos_y_cuotas': 'Spending and debt payments',
  'report.disponible_para_pagos': 'Available for payments',
  'report.bienes_y_dinero_menos_deudas':
    'Assets and money minus debts. It is not the same as money available',
  'report.dinero_y_patrimonio': 'Money and assets',
  'report.distribucion_del_gasto': 'Where the spending goes',
  'report.faltan_datos_de_gastos_o':
    'Spending or debt payment figures are missing to break it down.',
  'report.ingresos_al_mes': 'Income per month',
  'report.de_los_ingresos_2': ' of income',
  'report.al_mes_2': ' a month, ',
  'report.falta_para_los_gastos_esenciales':
    'Short of essential spending and debt payments by',
  'report.al_mes_3': ' a month',
  'report.falta_en_total': 'Total shortfall',
  'report.en_tres_meses_podrian_faltar': 'Over three months you could be short',
  'report.hasta': 'up to ',
  'report.coste_estimado': 'Estimated cost',
  'report.ahorro_posible_estimado_solo_si':
    'Estimated possible saving, only if changed',
  'report.por_que_importa': 'Why it matters:',
  'report.prioridad': 'Priority ',
  'report.no_esta_confirmado_antes_conviene':
    'Not confirmed: check the information first.',
  'report.es_una_senal_no_esta': 'It is a sign, not confirmed.',
  'report.en_que_se_basa': 'What this is based on',
  'report.por_que_importa_y_en': 'Why it matters and what it is based on',
  'report.cuanto_pesa_cada_pago': 'How much each payment weighs',
  'report.al_mes_4': ': {0} a month',
  'report.confianza_en_los_datos': 'Confidence in the data: ',
  'report.prioridades': 'Priorities',
  'report.no_vemos_problemas_en_lo':
    'We see no problems in what could be reviewed. That does not mean everything is fine: see what is left unassessed.',
  'report.otros_asuntos': 'Other matters (',
  'report.donde_pedir_ayuda': 'Where to get help',
  'report.se_abre_en_otra_pestana': ' (opens in a new tab)',
  'report.en_tres_meses': ' over three months',
  'report.mas_cifras': 'More figures',
  'report.deudas': 'Debts',
  'report.saldo_sin_conocer': 'balance unknown',
  'report.cuota_de': 'payment of {0}',
  'report.cuota_sin_conocer': 'payment unknown',
  'report.tu_valoracion_ante_imprevistos':
    'Your own view on unexpected expenses',
  'report.tu_dinero_propio': 'Your own money',
  'report.analisis_por_areas': 'Analysis by area',
  'report.faltan_datos_2': ' · information missing',
  'report.lo_explicamos_arriba_en_prioridades':
    'Explained above, under “Priorities”.',
  'report.con_los_datos_que_has':
    'Nothing stands out in the information you gave. That is not a guarantee.',
  'report.puntos_fuertes': 'Strengths',
  'report.simulaciones': 'Simulations',
  'report.son_calculos_orientativos_no_predicciones':
    'These are indicative calculations, not predictions.',
  'report.que_se_supone': 'What is assumed',
  'score_panel.margen_de_cada_mes': 'Monthly margin',
  'score_panel.dinero_disponible_para_imprevistos':
    'Money available for the unexpected',
  'score_panel.peso_de_las_cuotas': 'Weight of debt payments',
  'score_panel.estabilidad_de_los_ingresos': 'Income stability',
  'score_panel.lo_que_queda_de_los':
    'What is left of income after spending and debt payments.',
  'score_panel.meses_de_gastos_esenciales_y':
    'Months of essential spending and debt payments your money covers, after setting aside the large payments you already know about.',
  'score_panel.parte_de_los_ingresos_que':
    'Share of income that goes on debt payments.',
  'score_panel.si_un_mes_flojo_seguiria':
    'Whether a lean month would still cover the essentials.',
  'score_panel.hay_un_embargo_desahucio_o':
    'There is a seizure, eviction or insolvency procedure under way.',
  'score_panel.puede_haber_un_proceso_por':
    'There may be debt proceedings under way.',
  'score_panel.hay_pagos_atrasados': 'Some payments are overdue.',
  'score_panel.puede_haber_pagos_atrasados': 'Some payments may be overdue.',
  'score_panel.los_ingresos_no_cubren_los':
    'Income does not cover essential spending and debt payments.',
  'score_panel.los_ingresos_podrian_no_cubrir':
    'Income might not cover essential spending and debt payments.',
  'score_panel.los_pagos_grandes_de_los':
    'The large payments of the next three months are not covered.',
  'score_panel.los_pagos_grandes_de_los_2':
    'The large payments of the next three months might not be covered.',
  'score_panel.cada_mes_sale_mas_dinero':
    'More money goes out each month than comes in.',
  'score_panel.puede_que_cada_mes_salga':
    'More money may go out each month than comes in.',
  'score_panel.el_dinero_disponible_cubre_menos':
    'Available money covers less than a month.',
  'score_panel.el_dinero_disponible_podria_cubrir':
    'Available money might cover less than a month.',
  'score_panel.algun_mes_los_ingresos_no':
    'In some months income does not cover the essentials.',
  'score_panel.algun_mes_los_ingresos_podrian':
    'In some months income might not cover the essentials.',
  'score_panel.los_ingresos': 'income',
  'score_panel.todos_los_gastos_y_cuotas': 'all spending and debt payments',
  'score_panel.las_cuotas_de_las_deudas': 'debt payments',
  'score_panel.que_gastos_son_esenciales_y':
    'which expenses are essential and how much they add up to',
  'score_panel.el_dinero_disponible': 'available money',
  'score_panel.los_pagos_grandes_de_los_3':
    'the large payments of the next three months',
  'score_panel.si_hay_pagos_atrasados': 'whether any payments are overdue',
  'score_panel.cuanto_entra_en_los_meses':
    'how much comes in during lean months',
  'score_panel.revisar_las_cifras_que_no':
    "check the figures that don't match each other",
  'score_panel.afinar_las_cifras_aproximadas_con':
    'firm up the approximate figures: with them the result can change too much',
  'score_panel.alta_cifras_exactas_y_coherentes':
    'High: exact, consistent figures, as declared.',
  'score_panel.media_hay_cifras_aproximadas_o':
    'Medium: some figures are approximate or details unconfirmed.',
  'score_panel.describe_el_momento_actual_no':
    'It describes the present. It does not guarantee there will be no problems.',
  'score_panel.valora_las_cuentas_del_hogar':
    "It assesses the household accounts as a whole, not each person's situation.",
  'score_panel.de_a': 'From {0} to {1}',
  'score_panel.con_un_proceso_por_deudas': 'with debt proceedings',
  'score_panel.con_pagos_atrasados': 'with overdue payments',
  'score_panel.sin_cubrir_lo_imprescindible': 'without covering the essentials',
  'score_panel.con_pagos_proximos_sin_cubrir':
    'with upcoming payments not covered',
  'score_panel.con_deficit_cada_mes': 'with a deficit every month',
  'score_panel.con_avisos_por_confirmar': '{0}, with warnings to confirm',
  'score_panel.entre_y': 'between {0} and {1}',
  'score_panel.avisos_importantes': 'Important warnings',
  'score_panel.confirmado': 'Confirmed',
  'score_panel.posible': 'Possible',
  'score_panel.lo_que_suma': 'What counts',
  'score_panel.lo_que_falta_para_llegar': 'What is missing to reach 100',
  'score_panel.resultado_por_areas': 'Result by area',
  'score_panel.faltan_datos': 'Information missing',
  'score_panel.como_se_calcula': 'How it is calculated',
  'score_panel.se_parte_de_dos_areas':
    'It starts from two areas: the monthly margin (',
  'score_panel.partes_y_el_dinero_disponible': 'parts) and available money (',
  'score_panel.partes_las_cuotas_pueden_restar':
    ' parts). Debt payments can take away up to ',
  'score_panel.puntos_y_los_ingresos_inestables':
    ' points and unstable income up to ',
  'score_panel.no_tener_deudas_no_suma': '. Having no debts adds no points.',
  'score_panel.los_pagos_atrasados_un_proceso':
    'Overdue payments, debt proceedings or not covering the essentials also cap the result. Income level, assets, habits and what you spend on do not count.',
  'score_panel.situacion_de_0_a_39':
    'Situation: 0 to 39, Vulnerable; 40 to 79, Tight; 80 to 100, Solid. Weights and cut-offs are provisional.',
  'score_panel.salud_financiera_del_hogar': 'Household financial health',
  'score_panel.tu_salud_financiera': 'Your financial health',
  'score_panel.vista_previa_experimental_la_metodologia':
    'Experimental preview: the methodology is not approved.',
  'score_panel.sobre_100': 'out of 100',
  'score_panel.situacion_nombre_provisional': 'Situation (provisional name):',
  'score_panel.confianza': 'Confidence ',
  'score_panel.todavia_no_podemos_calcular_la':
    "We can't calculate the score yet.",
  'score_panel.falta': ' Missing:',
  'score_panel.lo_que_no_sabemos_no':
    "What we don't know is not counted as zero.",
  'score_panel.depender_de_un_solo_ingreso':
    'Relying on a single income or having dependants takes away no points: these are vulnerability factors, not failings. See them in the assessment.',
  'score_panel.no_mide_tu_solvencia_para':
    'It does not measure your creditworthiness and is not an investment recommendation.',
  'score_panel.ir_al_plan_de_mejora': 'Go to the improvement plan',
  'topics.empezamos_por_tu_hogar_para':
    'We start with your household, so we only ask what applies.',
  'topics.ingresos_la_base_para_valorar':
    'Income: the basis for seeing whether it covers spending.',
  'topics.gastos_si_no_conoces_la':
    "Spending. If you don't know the exact figure, you can give a range.",
  'topics.deudas_pendientes_y_cuotas_mensuales':
    'Outstanding debts and monthly payments.',
  'topics.dinero_disponible_sirve_para_valorar':
    'Available money: used to assess your safety cushion.',
  'topics.patrimonio_vivienda_vehiculos_o_inversiones':
    'Assets: home, vehicles or investments, if any.',
  'topics.habitos_financieros_no_hay_respuestas':
    'Financial habits. There are no right or wrong answers.',
  'topics.imprevistos_como_afectaria_una_bajada':
    'The unexpected: how a drop in income would affect you.',
  'topics.algunos_detalles_mas_segun_tus':
    'A few more details, based on your answers.',
  'topics.conviene_aclarar_un_dato_puede':
    'One figure is worth clarifying. There may be an explanation.',
  'topics.ultimo_repaso': 'Final check.',
  'unresolved.datos_que_no_coinciden': 'Information that does not match',
  'unresolved.mientras_no_se_aclaren_no':
    'Until it is clarified, it is not treated as reliable.',
  'unresolved.corregir_cifras': 'Correct figures',
  'unresolved.aclarar': 'Clarify',
  'start_assessment.revisa_el_nombre': 'Check the name.',
  'start_assessment.la_evaluacion_estara_disponible_proximamente':
    'The assessment will be available soon. You will be able to do it without signing up and at your own pace.',
  'start_assessment.volver_al_inicio': 'Back to the start',
  'start_assessment.empieza_por_aqui': 'START HERE',
  'start_assessment.un_poco_mas_de_claridad':
    'A little more clarity starts today.',
  'start_assessment.tu_nombre_es_opcional_puedes':
    'Your name is optional. You can carry straight on.',
  'start_assessment.como_te_llamas': "What's your name? ",
  'start_assessment.opcional': '(optional)',
  'start_assessment.tu_nombre': 'Your name',
  'start_assessment.solo_lo_usamos_para_hablarte':
    'We only use it to address you more personally on this screen.',
  'start_assessment.empezar_mi_evaluacion': 'Start my assessment',
  'start_assessment.sin_cuenta_sin_datos_bancarios':
    'No account. No bank details. No rush.',
  'assessment.ingresos_personales': 'Personal income',
  'assessment.gastos_personales': 'Personal spending',
  'assessment.deudas_personales': 'Personal debts',
  'assessment.ahorro_y_liquidez': 'Savings and liquidity',
  'assessment.patrimonio_y_obligaciones': 'Assets and obligations',
  'assessment.miembros_del_hogar': 'Household members',
  'assessment.fuentes_de_ingresos_de_cada': "Each person's sources of income",
  'assessment.gastos_compartidos_y_personales': 'Shared and personal spending',
  'assessment.deudas_individuales_y_compartidas': 'Individual and shared debts',
  'assessment.ahorro_del_hogar': 'Household savings',
  'assessment.patrimonio_individual_y_compartido':
    'Individual and shared assets',
  'assessment.personas_dependientes_y_obligaciones_del':
    'Dependants and household obligations',
  'assessment.finanzas_personales': 'Personal finances',
  'assessment.solo_tus_ingresos_gastos_deudas':
    'Only your income, spending, debts and savings.',
  'assessment.tus_ingresos_gastos_deudas_ahorro':
    'Your income, spending, debts, savings and assets.',
  'assessment.finanzas_familiares': 'Family finances',
  'assessment.la_economia_de_tu_hogar':
    'The economy of your household and the people living in it.',
  'assessment.miembros_ingresos_gastos_deudas_ahorro':
    'Members, income, spending, debts, savings and dependants.',
  'assessment.evaluacion_personal_y_familiar': 'Personal and family assessment',
  'assessment.tus_finanzas_y_las_del':
    "Your finances and the household's, separately and compared.",
  'assessment.tu_diagnostico_el_del_hogar':
    "Your assessment, the household's and how they relate.",
  'assessment.comparacion_entre_tus_finanzas_y':
    "Comparison between your finances and the household's",
  'assessment.dependencias_y_desequilibrios_financieros':
    'Financial dependencies and imbalances',
  'detection.base.entre_y': 'between {0} and {1}',
  'detection.base.falta_parte_del_gasto_esencial':
    'Part of the essential spending or debt payments is missing: the real figure may be higher.',
  'detection.base.la_tarjeta_que_se_paga':
    'A card paid off in full is not added as a debt payment: those purchases are already in your spending.',
  'detection.base.hay_datos_que_no_coinciden':
    'Some information does not match: it is worth checking.',
  'detection.budget.tus_cifras': 'your figures',
  'detection.budget.cifras_del_hogar': 'household figures',
  'detection.budget.ingresos_netos_al_mes': 'Net income per month',
  'detection.budget.gastos_al_mes': 'Spending per month',
  'detection.budget.cuotas_de_deudas_al_mes': 'Debt payments per month',
  'detection.budget.margen_al_mes': 'Monthly margin',
  'detection.budget.indicas_compras_no_planificadas_frecuentes':
    'You report frequent unplanned purchases.',
  'detection.budget.indicas_compras_que_luego_no':
    'You report purchases that are later not used or not needed.',
  'detection.budget.no_sigues_un_presupuesto': "You don't follow a budget.",
  'detection.budget.personas_dependientes': 'Dependants: {0}.',
  'detection.budget.los_ingresos_cambian_se_usa':
    'Income changes: the worst and best of three months are used.',
  'detection.budget.con_ahorros': 'with savings',
  'detection.budget.con_credito': 'with credit',
  'detection.budget.con_ayuda_de_otras_personas': 'with help from other people',
  'detection.budget.dejando_pagos_pendientes':
    'by leaving payments outstanding',
  'detection.budget.y': ' and ',
  'detection.budget.la_diferencia_se_cubre': 'The gap is covered {0}.',
  'detection.budget.no_sabemos_si_el_dinero':
    "We don't know whether the money is enough each month",
  'detection.budget.faltan_datos_para_comparar_ingresos':
    'Information is missing to compare income, spending and debt payments ({0}).',
  'detection.budget.sin_esa_comparacion_no_se':
    "Without that comparison we can't know whether there is a gap.",
  'detection.budget.con_los_datos_que_faltan':
    'With the missing information the margin can be calculated.',
  'detection.budget.los_ingresos_no_cubren_los':
    'Income does not cover essential spending and debt payments',
  'detection.budget.solo_con_lo_que_se':
    'Counting only what is known, each month you are at least {0} short for essential spending and debt payments.',
  'detection.budget.pueden_quedar_sin_pagar_gastos':
    'Basic expenses or committed payments may go unpaid.',
  'detection.budget.gastos_esenciales_y_cuotas_conocidos':
    'Known essential spending and debt payments',
  'detection.budget.ingresos_que_no_se_hayan':
    'Income that has not been reported.',
  'detection.budget.cada_mes_faltan_al_menos':
    'Each month you are at least {0} short of paying what you marked as essential and your debt payments.',
  'detection.budget.gastos_esenciales_y_cuotas':
    'Essential spending and debt payments',
  'detection.budget.algun_gasto_marcado_como_esencial':
    'Some expense marked as essential that is not.',
  'detection.budget.los_gastos_superan_a_los': 'Spending is higher than income',
  'detection.budget.cada_mes_faltan_al_menos_2':
    'Each month you are at least {0} short ({1}).',
  'detection.budget.la_diferencia_tiene_que_salir':
    'The gap has to come from savings, credit, help or unpaid bills.',
  'detection.budget.gastos_puntuales_contados_como_si':
    'One-off expenses counted as if they happened every month.',
  'detection.budget.algunos_meses_podria_faltar_dinero':
    'Some months you could be short of money',
  'detection.budget.segun_los_importes_que_has':
    'Based on the amounts you gave, the margin ranges from {0} to {1}.',
  'detection.budget.en_el_peor_caso_los':
    'In the worst case, spending and debt payments are higher than income.',
  'detection.budget.cifras_exactas_en_lugar_de':
    'Exact figures instead of ranges.',
  'detection.budget.no_hay_capacidad_de_ahorro':
    'There is no capacity to save at the end of the month',
  'detection.budget.en_un_mes_normal_no':
    'In a normal month nothing is saved, and the figures leave a margin of {0}.',
  'detection.budget.sin_ahorro_cualquier_imprevisto_se':
    'Without savings, anything unexpected is paid with debt or help.',
  'detection.budget.ahorro_declarado': 'Declared savings',
  'detection.budget.en_que_se_va_el':
    'Where the margin goes: there may be spending not counted.',
  'detection.budget.gastos_que_no_se_hayan':
    'Spending that has not been reported.',
  'detection.costs.vivienda_de_alquiler': 'Rented home.',
  'detection.costs.vivienda_en_propiedad_con_hipoteca':
    'Owned home with a mortgage.',
  'detection.costs.vivienda_en_propiedad_sin_hipoteca':
    'Owned home without a mortgage.',
  'detection.costs.vivienda_cedida_o_sin_coste':
    'Home lent to you or at no cost.',
  'detection.costs.personas_dependientes': 'Dependants: {0}.',
  'detection.costs.indicas_que_no_hay_una':
    'You say there is no realistic cheaper option.',
  'detection.costs.indicas_que_si_hay_una':
    'You say there is a realistic cheaper option.',
  'detection.costs.hipoteca_al_mes': 'Mortgage per month',
  'detection.costs.alquiler_o_comunidad_al_mes':
    'Rent or service charges per month',
  'detection.costs.suministros_al_mes': 'Utilities per month',
  'detection.costs.coste_de_vivienda_conocido_al':
    'Known housing cost per month',
  'detection.costs.ingresos_netos_al_mes': 'Net income per month',
  'detection.costs.si_la_vivienda_es_de':
    'Whether the home is rented or owned.',
  'detection.costs.impuestos_seguro_y_arreglos_de':
    'Home taxes, insurance and repairs.',
  'detection.costs.con_la_vivienda_los_ingresos':
    'With housing, income does not cover essential spending',
  'detection.costs.los_ingresos_llegarian_para_el':
    'Income would be enough for the rest of essential spending and debt payments, but not once housing is added: you are at least {0} a month short.',
  'detection.costs.la_vivienda_esta_comprometiendo_otros':
    'Housing is putting other basic expenses or payments at risk.',
  'detection.costs.gastos_esenciales_y_cuotas_al':
    'Essential spending and debt payments per month',
  'detection.costs.ingresos_que_no_se_hayan':
    'Income that has not been reported.',
  'detection.costs.que_otra_persona_pague_parte':
    'Someone else paying part of the housing.',
  'detection.costs.la_vivienda_representa_una_parte':
    'Housing takes a large share of income',
  'detection.costs.pago_de_la_hipoteca': 'mortgage payment',
  'detection.costs.pago_de_vivienda': 'housing payment',
  'detection.costs.el_supone_al_menos_el':
    'The {0} is at least {1} of net income.',
  'detection.costs.puede_dejar_menos_margen_para':
    'It may leave less room for everything else, especially if income falls.',
  'detection.costs.con_lo_declarado_aun_quedan':
    'Based on what you declared, {0} a month is still left: on its own it is not a problem.',
  'detection.costs.el_banco_de_espana_observa':
    'Banco de España observes that consumption suffers above all when this exceeds 30% of gross income. It is an observed relationship, not a cause, and net income is used here.',
  'detection.costs.ingresos_estables_y_margen_suficiente':
    'Stable income and enough margin after paying.',
  'detection.costs.que_no_haya_una_alternativa':
    'There being no cheaper alternative in your area.',
  'detection.costs.para_trabajar': 'to work',
  'detection.costs.para_cuidar_o_llevar_a': 'to care for or drive other people',
  'detection.costs.por_movilidad_o_discapacidad':
    'because of mobility or disability',
  'detection.costs.financiacion_al_mes': 'Finance per month',
  'detection.costs.uso_al_mes': 'Running costs per month',
  'detection.costs.seguro_impuestos_y_mantenimiento_al':
    'Insurance, taxes and maintenance (per month)',
  'detection.costs.para_que_hace_falta_el': 'What the vehicle is needed for.',
  'detection.costs.coste_conocido_al_mes': 'Known cost per month',
  'detection.costs.lo_necesitas': 'You need it {0}.',
  'detection.costs.no_incluye_la_perdida_de':
    "It does not include the vehicle's loss of value.",
  'detection.costs.lo_desglosado_supera_el_transporte':
    'The breakdown is higher than the transport or annual spending reported: worth checking.',
  'detection.costs.cuanto_queda_por_pagar_por':
    'How much is left to pay, what it could sell for and what getting around another way would cost.',
  'detection.costs.no_sabemos_cuanto_pesa_el':
    "We don't know how much the vehicle weighs",
  'detection.costs.lo_conocido_suma_al_mes':
    'What is known adds up to {0} a month, but information is missing.',
  'detection.costs.faltan_los_costes_del_vehiculo':
    "The vehicle's costs are missing.",
  'detection.costs.la_cuota_de_un_prestamo':
    'A loan payment is only part of the cost.',
  'detection.costs.el_vehiculo_tiene_un_peso':
    'The vehicle weighs heavily on a tight budget',
  'detection.costs.cada_mes_falta_dinero': 'money runs short every month',
  'detection.costs.no_queda_ahorro': 'nothing is left to save',
  'detection.costs.el_vehiculo_cuesta_al_mes':
    'The vehicle costs {0} a month and {1}. You say there are alternatives.',
  'detection.costs.es_un_coste_fijo_importante':
    'It is a significant fixed cost that limits your margin.',
  'detection.costs.el_vehiculo_supone_un_coste':
    'The vehicle is a necessary cost',
  'detection.costs.cuesta_al_mes_y_lo':
    'It costs {0} a month and you consider it necessary.',
  'detection.costs.cuenta_en_el_presupuesto_pero':
    'It counts in the budget, but doing without it may not be possible.',
  'detection.costs.es_parte_del_gasto_ya':
    'It is part of spending already declared: it is not added again.',
  'detection.costs.no_sabemos_cuanto_suman_las':
    "We don't know how much small purchases add up to",
  'detection.costs.indicas_unas_a_la_semana': 'You report about {0} a week.',
  'detection.costs.sin_el_importe_no_se':
    "Without the amount we can't know whether they matter.",
  'detection.costs.cuanto_suele_costar_cada_una':
    'How much each one usually costs.',
  'detection.costs.con_el_importe_se_calculara':
    'With the amount, the monthly and yearly totals will be calculated.',
  'detection.costs.compras_pequenas_que_se_repiten':
    'Small purchases that repeat',
  'detection.costs.unas_a_la_semana_suman':
    'About {0} a week add up to roughly {1} a month ({2} a year).',
  'detection.costs.indicas_que_te_merecen_la':
    'You say they are worth it to you.',
  'detection.costs.sumadas_pueden_pesar_cuando_el':
    'Added up, they can matter when money is short.',
  'detection.costs.compras_a_la_semana': 'Purchases per week',
  'detection.costs.importe_habitual': 'Usual amount',
  'detection.costs.si_te_merecen_la_pena': 'If they are worth it to you.',
  'detection.costs.es_una_estimacion_tuya_apuntarlas':
    'It is your own estimate: noting them down for a few weeks would refine it.',
  'detection.costs.servicios_repetidos': 'duplicate services',
  'detection.costs.alguno_casi_sin_usar': 'one barely used',
  'detection.costs.un_plan_superior_al_necesario': 'a plan higher than needed',
  'detection.costs.hay_suscripciones_que_pueden_sobrar':
    'Some subscriptions may be surplus',
  'detection.costs.indicas': 'You report {0}.',
  'detection.costs.sin_el_importe_no_se_2':
    "Without the amount we don't know how much it represents.",
  'detection.costs.cuanto_suman_al_mes': 'How much they add up to per month.',
  'detection.costs.con_el_importe_se_calculara_2':
    'With the amount, the yearly cost will be calculated.',
  'detection.costs.hay_suscripciones_que_no_se':
    'Some subscriptions are not being used',
  'detection.costs.indicas_por_al_mes': 'You report {0}, for {1} a month.',
  'detection.costs.es_un_gasto_que_se':
    'It is a recurring expense that is not being used.',
  'detection.costs.lo_que_sobra_al_mes': 'What is surplus per month',
  'detection.costs.todas_las_suscripciones': 'All subscriptions',
  'detection.costs.hay_permanencia_el_ahorro_no':
    'There is a minimum term: the saving would not be immediate.',
  'detection.costs.indicas_que_no_se_pueden': "You say they can't be changed.",
  'detection.costs.supera_lo_indicado_en_suscripciones':
    'It is more than reported for subscriptions: worth checking.',
  'detection.costs.si_se_pueden_dar_de': 'Whether they can be cancelled.',
  'detection.costs.que_se_sigan_usando_mas':
    'That they are used more than it seems.',
  'detection.debt.alguna_vez': 'occasionally',
  'detection.debt.varias_veces_al_ano': 'several times a year',
  'detection.debt.casi_todos_los_meses': 'almost every month',
  'detection.debt.los_ingresos_no_alcanzan': 'income is not enough',
  'detection.debt.los_ingresos_cambian': 'income varies',
  'detection.debt.hay_gastos_imprevistos': 'there are unexpected expenses',
  'detection.debt.las_fechas_de_cobro_y': "pay and due dates don't match",
  'detection.debt.se_gasta_mas_de_lo': 'spending is higher than planned',
  'detection.debt.quedan': '{0} left',
  'detection.debt.saldo_sin_conocer': 'balance unknown',
  'detection.debt.tae': 'APR (TAE) {0}%',
  'detection.debt.tae_sin_indicar': 'APR (TAE) not given',
  'detection.debt.hay_pagos_atrasados': 'Some payments are overdue',
  'detection.debt.indicas_atrasos_en': 'You report arrears on: {0}.',
  'detection.debt.los_atrasos_suelen_anadir_intereses':
    'Arrears usually add interest and fees, and may end in a claim.',
  'detection.debt.importe_atrasado_y_desde_cuando':
    'The amount overdue and since when.',
  'detection.debt.que_los_pagos_ya_esten':
    'The payments already being up to date.',
  'detection.debt.hay_impuestos_o_recibos_vencidos':
    'There are overdue taxes or bills unpaid',
  'detection.debt.indicas_vencidos_y_sin_pagar':
    'You report {0} overdue and unpaid.',
  'detection.debt.indicas_que_hay_pagos_vencidos':
    'You report overdue payments, without the amount.',
  'detection.debt.pueden_sumar_recargos_o_provocar':
    'They can add surcharges or lead to a service being cut off.',
  'detection.debt.vencido_sin_pagar': 'Overdue and unpaid',
  'detection.debt.cuanto_esta_vencido': 'How much is overdue.',
  'detection.debt.que_ya_esten_pagados_o':
    'Them already being paid or deferred by agreement.',
  'detection.debt.no_sabemos_como_estan_las':
    "We don't know the state of the debts",
  'detection.debt.falta_saber_que_deudas_hay':
    "We don't know which debts there are or whether any has overdue payments.",
  'detection.debt.los_atrasos_cambian_mucho_la':
    'Arrears change the situation a lot.',
  'detection.debt.atrasos_en': 'Arrears on {0}.',
  'detection.debt.que_deudas_hay': 'Which debts there are.',
  'detection.debt.con_ese_dato_se_podra':
    'With that information, missed payments can be ruled out or confirmed.',
  'detection.debt.se_usa_credito_para_pagar':
    'Credit is being used to pay for basic expenses',
  'detection.debt.indicas_que_usas_credito_para':
    'You report that {0} you use credit for food, bills or other basic expenses.',
  'detection.debt.el_gasto_basico_se_paga':
    'The basic expense is paid later and may cost interest.',
  'detection.debt.cantidad_en_un_mes_en': 'Amount in a month when it happens',
  'detection.debt.motivo_que_indicas': 'Reason you give: {0}.',
  'detection.debt.cuanto_se_cubre_con_credito':
    'How much is covered with credit.',
  'detection.debt.que_haya_sido_algo_puntual':
    'It having been a one-off that is already paid back.',
  'detection.debt.en_la_tarjeta_se_paga':
    'Only the minimum is paid on the card',
  'detection.debt.la_tarjeta_no_se_paga': 'The card is not paid off in full',
  'detection.debt.parte_del_saldo_queda_aplazado':
    'Part of the balance is carried over from one month to the next.',
  'detection.debt.el_saldo_aplazado_genera_intereses':
    'The carried balance generates interest. With low payments the debt can take a very long time to fall, or even grow.',
  'detection.debt.el_interes_tae_de_la': "The card's interest rate (APR/TAE).",
  'detection.debt.que_el_aplazamiento_sea_sin':
    'The deferral being interest-free with an end date.',
  'detection.debt.se_saca_efectivo_a_credito': 'Cash is withdrawn on credit',
  'detection.debt.indicas_que_se_saca_dinero':
    'You report withdrawing cash charged to the card.',
  'detection.debt.suele_tener_comisiones_e_intereses':
    'It usually carries fees and interest, and is a sign that cash is short.',
  'detection.debt.cuanto_y_con_que_frecuencia': 'How much and how often.',
  'detection.debt.que_sea_algo_excepcional': 'It being something exceptional.',
  'detection.debt.las_cuotas_representan_una_parte':
    'Debt payments take a very large share of income',
  'detection.debt.las_cuotas_suponen_al_menos':
    'Debt payments are at least {0} of net income.',
  'detection.debt.deja_poco_para_el_resto':
    'It leaves little for other spending and little room if something changes.',
  'detection.debt.cuotas_al_mes': 'Debt payments per month',
  'detection.debt.ingresos_netos_al_mes': 'Net income per month',
  'detection.debt.el_banco_de_espana_considera':
    'Banco de España considers a burden high above 40% of gross income. Here it is compared with net income, so it is only a sign.',
  'detection.debt.ingresos_brutos_para_comparar_igual':
    'Gross income, to compare the same way as the source.',
  'detection.debt.que_queden_pocas_cuotas_por':
    'Only a few payments being left.',
  'detection.debt.no_sabemos_cuanto_dinero_hay':
    "We don't know how much money is available",
  'detection.debt.falta_el_dinero_en_cuentas':
    "We are missing the money in accounts, or which part can't be used.",
  'detection.debt.sin_ese_dato_no_se':
    "Without that we can't know how long an unexpected event could be withstood.",
  'detection.debt.con_ese_dato_se_podra_2':
    'With that information it can be compared with spending.',
  'detection.debt.el_patrimonio_es_positivo_pero':
    "Net worth is positive, but homes, vehicles or investments can't be used to pay straight away.",
  'detection.debt.en_los_proximos_tres_meses':
    'There are large payments totalling {0} in the next three months.',
  'detection.debt.personas_dependientes': 'Dependants: {0}.',
  'detection.debt.con_ingresos_irregulares_conviene_mirar':
    'With irregular income it is worth looking at the cushion with more room.',
  'detection.debt.dinero_disponible': 'Available money',
  'detection.debt.gastos_esenciales_y_cuotas_al':
    'Essential spending and debt payments per month',
  'detection.debt.el_dinero_disponible_no_cubre':
    "Available money does not cover one month's gap",
  'detection.debt.faltan_al_menos_al_mes':
    'You are at least {0} a month short and {1} is available.',
  'detection.debt.algun_pago_de_este_mes':
    'Some payment this month would have to be postponed or paid with debt.',
  'detection.debt.margen_al_mes': 'Monthly margin',
  'detection.debt.un_cobro_proximo_o_dinero':
    'Money due soon, or money not reported.',
  'detection.debt.el_colchon_de_seguridad_es': 'The safety cushion is small',
  'detection.debt.el_dinero_disponible_cubre_como':
    'Available money covers at most {0} months of essential spending and debt payments.',
  'detection.debt.un_mes_sin_ingresos_podria':
    'A month without income might not be covered by the available money.',
  'detection.debt.alcanza_para_un_primer_tiempo':
    'It is enough for a first period without income, but a longer gap or a large unexpected expense might not be covered.',
  'detection.debt.la_orientacion_de_finanzas_para':
    'Finanzas para Todos suggests three to six months of fixed expenses, and it depends on each case.',
  'detection.debt.ahorro_accesible_que_no_se':
    'Accessible savings that have not been reported.',
  'detection.debt.no_sabemos_cuanto_tiempo_daria':
    "We don't know how long the available money would last",
  'detection.debt.falta_parte_del_gasto_esencial':
    'Part of the essential spending or debt payments is missing.',
  'detection.debt.el_mismo_saldo_puede_ser':
    'The same balance can be a lot or a little depending on what has to be paid.',
  'detection.debt.con_esos_datos_se_sabra':
    'With that information we will know how many months it covers.',
  'detection.people.tus_ingresos': 'your income',
  'detection.people.los_de': "{0}'s",
  'detection.people.no_sabemos_cuanto_se_ingresa':
    "We don't know how much comes in during low season",
  'detection.people.indicas_que_hay_epocas_con':
    'You say there are periods with noticeably less income.',
  'detection.people.los_tres_ultimos_meses_pueden':
    'The last three months may not reflect them.',
  'detection.people.cuanto_se_ingresa_al_mes':
    'How much comes in per month during those periods.',
  'detection.people.con_esa_cifra_se_podra':
    'With that figure it can be compared with spending.',
  'detection.people.en_los_meses_bajos_los':
    'In lean months income does not cover essential spending',
  'detection.people.en_un_mes_bajo_entran':
    'In a lean month {0} comes in, and essential spending and debt payments add up to {1}.',
  'detection.people.hace_falta_dinero_guardado_para':
    'Money needs to be set aside to get through those months.',
  'detection.people.ingreso_en_un_mes_bajo': 'Income in a lean month',
  'detection.people.ingreso_en_los_meses_vistos': 'Income in the months seen',
  'detection.people.gastos_esenciales_y_cuotas_al':
    'Essential spending and debt payments per month',
  'detection.people.dinero_disponible': 'Available money',
  'detection.people.la_media_de_tres_meses':
    'The three-month average is not treated as a stable income.',
  'detection.people.cuantos_meses_dura_la_temporada':
    'How many months low season lasts.',
  'detection.people.si_hay_epocas_del_ano':
    'Whether there are worse times of year.',
  'detection.people.que_los_meses_bajos_sean': 'Lean months being exceptional.',
  'detection.people.se_espera_que_bajen_los': 'Income is expected to fall',
  'detection.people.tras_el_cambio_entrarian_como':
    'After the change at most {0} would come in, less than essential spending and debt payments.',
  'detection.people.indicas_que_van_a_bajar': 'You say {0} is going to fall.',
  'detection.people.lo_que_hoy_alcanza_puede':
    'What is enough today may stop being so.',
  'detection.people.cuanto_se_espera_ingresar_despues':
    'How much is expected to come in afterwards.',
  'detection.people.que_el_cambio_no_llegue':
    'The change not happening or being smaller.',
  'detection.people.ingresos_poco_estables': 'Income is not very stable',
  'detection.people.indicas_que_son_poco_estables':
    'You say {0} is not very stable.',
  'detection.people.conviene_tenerlo_en_cuenta_al':
    'Worth bearing in mind when looking at the cushion and debts.',
  'detection.people.un_contrato_o_una_fuente':
    'A contract or a more stable source.',
  'detection.people.todo_el_ingreso_depende_de':
    'All income depends on a single payer',
  'detection.people.indicas_que_todo_el_ingreso':
    'You say all the income comes from a single company, client or payer.',
  'detection.people.si_se_corta_no_hay':
    'If it stops, there is no other source. It does not mean the job is unstable.',
  'detection.people.otra_fuente_de_ingresos': 'Another source of income.',
  'detection.people.el_hogar_depende_sobre_todo':
    'The household depends mainly on one income',
  'detection.people.tu_ingreso': 'your income',
  'detection.people.el_de': "{0}'s income",
  'detection.people.sin_quedarian_al_mes_menos':
    'Without {0}, {1} a month would be left, less than essential spending and debt payments ({2}).',
  'detection.people.una_baja_un_despido_o':
    'Sick leave, dismissal or separation would leave payments uncovered.',
  'detection.people.ingreso_principal': 'Main income',
  'detection.people.resto_de_ingresos': 'Other income',
  'detection.people.personas_dependientes': 'Dependants: {0}.',
  'detection.people.indicas_que_otra_persona_podria':
    'You say another person could start earning soon.',
  'detection.people.prestaciones_o_seguros_que_entrarian':
    'Benefits or insurance that would come in in that case.',
  'detection.people.ahorro_o_ingresos_que_cubran':
    'Savings or income to cover those months.',
  'detection.people.el_hogar_cubre_sus_gastos':
    'The household covers its spending, but your income does not cover yours',
  'detection.people.en_conjunto_quedan_al_mes':
    'Together {0} a month is left over, but you are at least {1} short.',
  'detection.people.dependes_de_lo_que_aporten':
    'You depend on what others contribute or on your savings.',
  'detection.people.tus_ingresos_al_mes': 'Your income per month',
  'detection.people.tu_margen_al_mes': 'Your monthly margin',
  'detection.people.margen_del_hogar': 'Household margin',
  'detection.people.si_otras_personas_te_pasan':
    'Whether other people give you money to cover it.',
  'detection.people.que_haya_traspasos_entre_vosotros':
    'There being transfers between you that have not been counted.',
  'detection.people.los_ingresos_de_no_cubren':
    "{0}'s income does not cover their own costs",
  'detection.people.ingresa_y_entre_gastos_propios':
    '{0} comes in, and their own spending and debt payments total {1}, not counting shared costs.',
  'detection.people.depende_de_otras_personas_del':
    'They depend on other people in the household.',
  'detection.people.ingresos_netos_al_mes': 'Net income per month',
  'detection.people.gastos_propios_y_cuotas': 'Own spending and debt payments',
  'detection.people.cuanto_aporta_a_los_gastos':
    'How much they contribute to shared expenses.',
  'detection.people.que_reciba_dinero_que_no':
    'Them receiving money that has not been reported.',
  'detection.people.aportas_a_lo_comun_mas':
    'You contribute more to shared costs than your share of income',
  'detection.people.cubres_al_menos_el_de':
    "You cover at least {0} of shared expenses and your income is at most {1} of the household's.",
  'detection.people.no_es_un_problema_por':
    'It is not a problem in itself: it depends on what you have agreed.',
  'detection.people.tu_aportacion': 'Your contribution',
  'detection.people.gastos_comunes': 'Shared expenses',
  'detection.people.tus_ingresos_2': 'Your income',
  'detection.people.ingresos_del_hogar': 'Household income',
  'detection.people.cuanto_aporta_cada_persona_y':
    'How much each person contributes and what is split outside these expenses.',
  'detection.people.otros_pagos_que_asuma_la':
    'Other payments the other party takes on.',
  'detection.sources.banco_de_espana_informe_de':
    'Banco de España, Financial Stability Report, spring 2025 (chapter 2), in Spanish',
  'detection.sources.banco_de_espana_informe_de_2':
    'Banco de España, Financial Stability Report, autumn 2025 (box 2.1), in Spanish',
  'detection.sources.finanzas_para_todos_banco_de':
    'Finanzas para Todos (Banco de España), “Learning to plan our personal finances”, in Spanish',
  'detection.sources.banco_de_espana_portal_del':
    'Banco de España, Bank Customer Portal, “What revolving cards are” (2020), in Spanish',
  'detection.spending.esencial': 'Essential',
  'detection.spending.comprometido_por_contrato': 'Committed by contract',
  'detection.spending.necesario_con_posible_margen':
    'Necessary, with possible room',
  'detection.spending.discrecional': 'Discretionary',
  'detection.spending.dificil_de_sostener_hoy': 'Hard to sustain today',
  'detection.spending.posible_ineficiencia': 'Possible inefficiency',
  'detection.spending.faltan_datos_para_clasificarlo':
    'More information needed to classify it',
  'detection.spending.indicas_que_se_puede_reducir':
    'You say it can be reduced',
  'detection.spending.quiza_se_pueda_ajustar':
    'It may be possible to adjust it',
  'detection.spending.lo_marcas_como_esencial_depende':
    'You mark it as essential: it depends on your case',
  'detection.spending.faltan_datos_para_valorarlo':
    'More information needed to assess it',
  'detection.spending.no_se_propone_recortarlo': 'No cut is suggested',
  'detection.spending.quieres_mantenerlo': 'You want to keep it',
  'detection.spending.discrecional_y_asumible': 'Discretionary and affordable',
  'detection.spending.salir_menos_veces_al_mes': 'Go out fewer times a month.',
  'detection.spending.elegir_sitios_o_planes_mas':
    'Choose cheaper places or plans.',
  'detection.spending.pedir_menos_veces': 'Order less often.',
  'detection.spending.recoger_el_pedido_o_cocinar':
    'Collect the order or cook.',
  'detection.spending.aplazar_las_compras_que_no':
    'Postpone purchases that are not needed.',
  'detection.spending.fijar_un_tope_al_mes': 'Set a monthly limit.',
  'detection.spending.aplazar_la_compra_o_alargar':
    'Postpone the purchase or make what already works last longer.',
  'detection.spending.comparar_opciones_reacondicionadas_o_mas':
    'Compare refurbished or simpler options.',
  'detection.spending.ajustar_fechas_duracion_o_destino':
    'Adjust dates, length or destination.',
  'detection.spending.apartar_el_dinero_antes_en':
    'Save the money first instead of financing it.',
  'detection.spending.vivienda': 'Housing',
  'detection.spending.es_una_necesidad_y_cambiarla':
    'It is a need and changing it has costs.',
  'detection.spending.revisar_que_parte_del_coste':
    'Check which part of the cost can be changed without moving.',
  'detection.spending.suministros': 'Utilities',
  'detection.spending.son_necesarios_a_veces_se':
    'They are necessary; sometimes you can pay less for the same.',
  'detection.spending.comparar_tarifas_de_luz_agua':
    'Compare electricity, water, gas, internet and mobile tariffs.',
  'detection.spending.juntar_servicios_repetidos_cuando_salga':
    'Bundle duplicate services when it is cheaper.',
  'detection.spending.alimentacion': 'Food',
  'detection.spending.es_una_necesidad_se_puede':
    'It is a need: it can be compared, not removed.',
  'detection.spending.planificar_la_compra_y_comparar':
    'Plan the shopping and compare prices.',
  'detection.spending.si_hay_comida_a_domicilio':
    'If you get food delivered, order it less often.',
  'detection.spending.transporte': 'Transport',
  'detection.spending.suele_ser_necesario_a_veces':
    'Usually necessary; sometimes there is a cheaper way.',
  'detection.spending.comparar_abonos_horarios_u_otras':
    'Compare season tickets, timings or other ways of getting around.',
  'detection.spending.salud': 'Health',
  'detection.spending.la_salud_no_se_recorta':
    'Health is not cut to balance the books.',
  'detection.spending.educacion': 'Education',
  'detection.spending.suele_responder_a_compromisos_que':
    'It usually reflects commitments that should not be interrupted.',
  'detection.spending.cuidados': 'Care',
  'detection.spending.hay_personas_que_dependen_de':
    'People depend on this expense.',
  'detection.spending.suscripciones': 'Subscriptions',
  'detection.spending.se_repite_cada_mes_aunque':
    'It repeats every month even if little used.',
  'detection.spending.dejar_las_que_no_se': "Drop the ones you don't use.",
  'detection.spending.juntar_servicios_que_se_solapen':
    'Merge overlapping services or move to a cheaper plan.',
  'detection.spending.alternarlas_en_lugar_de_tener':
    'Rotate them instead of having several at once.',
  'detection.spending.ocio': 'Leisure',
  'detection.spending.se_puede_ajustar_sin_renunciar':
    'It can be adjusted without giving everything up.',
  'detection.spending.salir_o_pedir_fuera_menos':
    'Go out or order in less often.',
  'detection.spending.elegir_planes_mas_baratos_o':
    'Choose cheaper or free plans.',
  'detection.spending.aplazar_viajes_y_compras_no':
    'Postpone trips and non-urgent purchases.',
  'detection.spending.otros_gastos': 'Other expenses',
  'detection.spending.no_sabemos_que_incluye_puede':
    "We don't know what it includes: there may be necessary expenses.",
  'detection.spending.separar_lo_necesario_de_lo':
    'Separate what is necessary from what can wait.',
  'detection.spending.gastos_anuales_o_imprevistos':
    'Annual or unexpected expenses',
  'detection.spending.mezcla_seguros_e_impuestos_con':
    'It mixes insurance and taxes with holidays or other postponable spending.',
  'detection.spending.separar_lo_obligatorio_de_lo':
    'Separate what is compulsory from what can wait.',
  'detection.spending.los_ingresos_no_cubren_los':
    'Income does not cover essential expenses.',
  'detection.spending.cada_mes_sale_mas_dinero':
    'More money goes out each month than comes in.',
  'detection.spending.hay_pagos_atrasados': 'Some payments are overdue.',
  'detection.spending.los_pagos_de_los_proximos':
    'The payments of the coming months are not covered.',
  'detection.spending.algunos_meses_podria_faltar_dinero':
    'Some months you could be short of money.',
  'detection.spending.queda_poco_margen_para_un':
    'There is little room for anything unexpected.',
  'detection.spending.los_ingresos_cambian_de_un':
    'Income changes from one month to the next.',
  'detection.spending.con_la_situacion_actual_conviene':
    'In the current situation it is worth looking at which part is truly essential.',
  'detection.spending.hoy_compite_con_gastos_esenciales':
    'Right now it competes with essential spending or committed payments.',
  'detection.spending.indicas_que_hay_una_opcion':
    'You say there is a realistic cheaper option.',
  'detection.spending.gastos_solo_tuyos_no_esenciales':
    'Your own non-essential spending',
  'detection.spending.lo_que_no_has_indicado':
    'What you have not marked as essential.',
  'detection.spending.reducir_la_frecuencia_o_fijar':
    'Reduce how often or set a monthly limit.',
  'detection.spending.hipoteca_y_otras_cuotas':
    'Mortgage and other debt payments',
  'detection.spending.cuotas_de_deudas': 'Debt payments',
  'detection.spending.estan_comprometidas_dejar_de_pagarlas':
    'They are committed: stopping them has consequences.',
  'detection.spending.vehiculo': 'Vehicle',
  'detection.spending.lo_necesitas_se_pueden_comparar':
    'You need it: costs can be compared, not removed.',
  'detection.spending.su_coste_esta_repartido_entre':
    'Its cost is spread across transport, debt payments and annual expenses.',
  'detection.spending.comparar_seguro_uso_y_financiacion':
    'Compare insurance, use and finance.',
  'detection.spending.suscripciones_sin_uso_o_repetidas':
    'Unused or duplicate subscriptions',
  'detection.spending.hay_permanencia_se_podra_dejar':
    'There is a minimum term: it can be cancelled later.',
  'detection.spending.se_paga_por_algo_que':
    'You pay for something that is not used.',
  'detection.spending.dar_de_baja_o_cambiar': 'Cancel or change plan.',
  'detection.spending.compras_pequenas_frecuentes': 'Frequent small purchases',
  'detection.spending.indicas_que_te_merecen_la':
    'You say they are worth it to you.',
  'detection.spending.se_repiten_y_suman_mas':
    'They repeat and add up to more than it seems.',
  'detection.spending.hacerlas_menos_a_menudo_o':
    'Make them less often or look for a cheaper option.',
  'detection.spending.supera_lo_indicado_en_su':
    'It is more than reported in its category: worth checking the figures.',
  'detection.spending.ya_esta_comprometido_no_se':
    "It is already committed: it can't be changed now.",
  'detection.spending.quieres_mantenerlo_pero_hoy_compite':
    'You want to keep it, but today it competes with necessary payments.',
  'detection.spending.cabe_en_la_situacion_actual':
    'It fits the current situation and you value it.',
  'detection.spending.se_puede_ajustar_si_te':
    'It can be adjusted if you wish; it is not a problem in itself.',
  'detection.spending.tenerlo_en_cuenta_antes_de':
    'Bear it in mind before repeating it.',
  'detection.spending.y': ' and ',
  'detection.spending.dejar_lo_que_indicas_que':
    'Drop what you say is surplus ({0})',
  'detection.spending.una_vez_menos_al_mes': 'Once less a month for: {0}',
  'detection.spending.hay_gasto_que_podrias_ajustar':
    'There is spending you could adjust if you wish',
  'detection.spending.suman_al_mes_al_ano':
    '{0}. They add up to {1} a month ({2} a year).',
  'detection.spending.cabe_en_la_situacion_actual_2':
    'It fits the current situation. It is neither a problem nor a saving achieved.',
  'detection.spending.una_vez_menos_al_mes_2':
    '{0}: once less a month is about {1} ({2} a year).',
  'detection.spending.hay_gasto_no_imprescindible_que':
    'There is non-essential spending that is hard to sustain today',
  'detection.spending.hay_gasto_no_imprescindible_a':
    'There is non-essential spending to keep in mind',
  'detection.spending.este_gasto_compite_con_lo':
    '{0} This spending competes with what is necessary.',
  'detection.spending.conviene_saber_que_se_podria':
    '{0} It is worth knowing what could be postponed.',
  'detection.spending.parte_la_has_marcado_como':
    'You marked part of it as essential: it depends on your case.',
  'detection.spending.personas_dependientes': 'Dependants: {0}.',
  'detection.spending.no_es_un_juicio_sobre':
    'This is not a judgement on the spending: it depends on each situation.',
  'detection.spending.gastos_que_sean_necesarios_aunque':
    "Expenses that are necessary even if they don't look it.",
  'detection.types.presupuesto': 'Budget',
  'detection.types.deudas_y_credito': 'Debts and credit',
  'detection.types.dinero_disponible': 'Available money',
  'detection.types.vivienda': 'Housing',
  'detection.types.vehiculo': 'Vehicle',
  'detection.types.gastos_pequenos': 'Small expenses',
  'detection.types.suscripciones': 'Subscriptions',
  'detection.types.ingresos': 'Income',
  'detection.types.equilibrio_del_hogar': 'Household balance',
  'diagnosis.diagnose.las_cifras_del_hogar_no':
    "The household figures do not describe each person's situation.",
  'diagnosis.diagnose.esto_es_solo_sobre_ti':
    "This is only about you. On a shared device we can't guarantee nobody else will see it.",
  'diagnosis.diagnose.se_basa_solo_en_lo':
    'It is based only on what you told us. It is not legal, tax or investment advice.',
  'diagnosis.dimensions.sin_dato': 'No information: {0}',
  'diagnosis.dimensions.no_se_ha_preguntado': 'It has not been asked.',
  'diagnosis.dimensions.esta_vista_no_usa_respuestas':
    "This view does not use personal answers, so it can't rule out problems.",
  'diagnosis.dimensions.no_se_sabe_que_parte':
    "We don't know which part of the shared contribution is essential.",
  'diagnosis.dimensions.esto_se_valora_con_las':
    'This is assessed with the household figures.',
  'diagnosis.dimensions.no_se_han_preguntado_los':
    "The vehicle's costs have not been asked.",
  'diagnosis.dimensions.indicas_que_debes_ademas_no':
    "You say you also owe {0}; we don't know whether it is overdue.",
  'diagnosis.dimensions.solo_hay_una_persona_adulta':
    'There is only one adult to assess.',
  'diagnosis.dimensions.no_se_sabe_cuanto_aportan':
    "We don't know how much the others contribute to shared costs.",
  'diagnosis.dimensions.las_compras_pequenas': 'small purchases',
  'diagnosis.dimensions.las_suscripciones': 'subscriptions',
  'diagnosis.dimensions.ni': ' or ',
  'diagnosis.dimensions.no_se_han_revisado': 'Not reviewed: {0}.',
  'diagnosis.dimensions.faltan_datos_de_pagos_dinero':
    'Payment, money or income information is missing for the next three months.',
  'diagnosis.dimensions.no_hay_pagos_grandes_a':
    'No large payments are in sight; any shortfall already shows in the monthly margin.',
  'diagnosis.dimensions.no_se_puede_valorar': 'Cannot be assessed: {0}.',
  'diagnosis.dimensions.todo_el_ingreso_depende_de':
    'All income depends on a single payer. It does not mean the job is unstable.',
  'diagnosis.insights.entre_y_meses': 'between {0} and {1} months',
  'diagnosis.insights.margen_mensual': 'Monthly margin',
  'diagnosis.insights.dinero_disponible': 'Available money',
  'diagnosis.insights.dinero_que_no_esta_disponible':
    'Money that is not available and is not counted',
  'diagnosis.insights.patrimonio_neto': 'Net worth',
  'diagnosis.insights.vivienda_alquiler_o_comunidad_e':
    'Housing (rent or service charges and mortgage)',
  'diagnosis.insights.no_incluye_suministros_ni_gastos':
    'It does not include utilities or annual housing expenses.',
  'diagnosis.insights.vehiculo': 'Vehicle',
  'diagnosis.insights.forma_parte_de_gastos_y':
    'Part of the spending and debt payments already counted.',
  'diagnosis.insights.cuotas_de_deudas': 'Debt payments',
  'diagnosis.insights.impuestos_recibos_y_otros_importes':
    'Taxes, bills and other amounts you also owe',
  'diagnosis.insights.indicas_que_no_hay_nada': 'You say nothing is overdue.',
  'diagnosis.insights.incluye_lo_vencido_no_se':
    'It includes what is overdue: not added separately.',
  'diagnosis.insights.no_sabemos_si_esta_vencido':
    "We don't know whether it is overdue.",
  'diagnosis.insights.meses_de_gastos_esenciales_y':
    'Months of essential spending and debt payments covered by available money',
  'diagnosis.insights.parte_del_ingreso_del_hogar':
    'Share of household income contributed by a single person',
  'diagnosis.insights.es_parte_del_gasto_ya':
    'Part of spending already counted. Not added to others.',
  'diagnosis.insights.pagos_grandes_en_los_proximos':
    'Large payments in the next three months',
  'diagnosis.insights.gastos_esenciales': 'Essential spending',
  'diagnosis.insights.gastos_prescindibles': 'Non-essential spending',
  'diagnosis.insights.gastos_anuales_repartidos_por_mes':
    'Annual expenses, spread by month',
  'diagnosis.insights.gastos': 'Spending',
  'diagnosis.insights.quedarian_al_mes': '{0} a month would be left.',
  'diagnosis.insights.faltarian_al_mes': 'You would be {0} a month short.',
  'diagnosis.insights.el_margen_iria_de_a':
    'The margin would range from {0} to {1}.',
  'diagnosis.insights.el_dinero_disponible_daria_para':
    'Available money would last {0}.',
  'diagnosis.insights.simulacion': 'Simulation: {0}',
  'diagnosis.insights.si_los_ingresos_bajaran_un': 'If income fell by 30%',
  'diagnosis.insights.ingresos_un_30_menores_con':
    "Income 30% lower, with the same spending and debt payments. The 30% is the assumption in the questionnaire's own question.",
  'diagnosis.insights.si_dejara_de_entrar_dinero': 'If money stopped coming in',
  'diagnosis.insights.sin_ningun_ingreso_ni_prestacion':
    'With no income or benefits, paying only essential spending and debt payments.',
  'diagnosis.insights.sin_el_ingreso_mas_alto':
    "Without the household's highest income",
  'diagnosis.insights.desaparece_el_ingreso_mayor_sin':
    'The highest income disappears, with no benefits or insurance, with the same spending and debt payments.',
  'diagnosis.insights.cuando_llegue_la_bajada_prevista':
    'When the expected fall arrives',
  'diagnosis.insights.el_ingreso_esperado_que_has':
    'The expected income you gave, with the same spending and debt payments.',
  'diagnosis.insights.cada_mes_quedan_despues_de':
    '{0} is left each month after spending and debt payments.',
  'diagnosis.insights.los_pagos_que_no_son':
    ' Payments that are not monthly come on top: spread out, {0} a month is left on average.',
  'diagnosis.insights.indicas_un_ahorro_de_en':
    'You report saving {0} in a normal month.{1}',
  'diagnosis.insights.el_dinero_disponible_cubre_de':
    'Available money covers {0} of essential spending and debt payments.',
  'diagnosis.insights.indicas_que_no_hay_pagos':
    'You say there are no overdue payments.',
  'diagnosis.insights.indicas_que_no_hay_deudas': 'You say there are no debts.',
  'diagnosis.insights.menos_de_un_mes': 'less than a month',
  'diagnosis.insights.entre_uno_y_tres_meses': 'between one and three months',
  'diagnosis.insights.entre_tres_y_seis_meses': 'between three and six months',
  'diagnosis.insights.mas_de_seis_meses': 'more than six months',
  'diagnosis.insights.no_coincide_con_las_cifras':
    ' This does not match the figures: available money would last {0}. You may be counting on cuts or resources you have not mentioned.',
  'diagnosis.insights.indicas_que_sin_ingresos_aguantarias':
    'You say that without income you would last {0}.{1}',
  'diagnosis.insights.podrias_pagar_un_imprevisto_de':
    'you could pay an unexpected expense of',
  'diagnosis.insights.hay_guardado_para_emergencias':
    'you have set aside for emergencies',
  'diagnosis.insights.supera_el_dinero_disponible_que':
    ' It is more than the available money you reported.',
  'diagnosis.insights.indicas_que': 'You say {0} {1}.{2}',
  'diagnosis.insights.se_podria_pagar_todo': 'everything could be paid',
  'diagnosis.insights.habria_que_recortar_gastos_no':
    'non-essential spending would have to be cut',
  'diagnosis.insights.costaria_pagar_gastos_basicos':
    'it would be hard to pay for basics',
  'diagnosis.insights.no_se_podrian_pagar_las': 'debts could not be paid',
  'diagnosis.insights.la_diferencia_podria_salir_un':
    ' The gap could come out of available money for a while.',
  'diagnosis.insights.segun_las_cifras_con_un':
    ' Based on the figures, with 30% less income would not be enough for essential spending and debt payments.{0}',
  'diagnosis.insights.indicas_que_con_un_30':
    'You say that with 30% less {0}.{1}',
  'diagnosis.insights.indicas_que_alguien_podria_ayudarte':
    'You say someone could help you. It is not counted as available money.',
  'diagnosis.insights.tae': 'APR (TAE) {0}%',
  'diagnosis.insights.tae_sin_indicar': 'APR (TAE) not given',
  'diagnosis.insights.sin_conocer': 'unknown',
  'diagnosis.insights.ingreso_propio_al_mes': 'Your own monthly income',
  'diagnosis.insights.dinero_solo_tuyo': 'Money that is yours alone',
  'diagnosis.insights.dinero_propio_no_preguntado':
    'Your own money: not asked.',
  'diagnosis.insights.deudas_de_las_que_respondes': 'Debts you are liable for',
  'diagnosis.insights.cuotas_que_pagas_al_mes': 'Monthly payments you make',
  'diagnosis.insights.compras_no_planificadas_a_menudo':
    'Frequent unplanned purchases.',
  'diagnosis.insights.a_menudo_compras_cosas_que':
    'You often buy things you hardly use.',
  'diagnosis.insights.no_tienes_presupuesto': 'You have no budget.',
  'diagnosis.insights.dejas_para_luego_mirar_cuentas':
    'You put off looking at your accounts.',
  'diagnosis.insights.hay_compras_o_deudas_que':
    "There are purchases or debts your household doesn't know about.",
  'diagnosis.insights.comportamiento_financiero': 'Financial behaviour',
  'diagnosis.insights.entre_y': 'between {0} and {1}',
  'diagnosis.insights.bienes_y_dinero_menos_deudas':
    'Assets and money minus debts: {0}. It is not money available to pay with.',
  'diagnosis.insights.faltan_datos_de_bienes_o':
    'Information on assets or debts is missing.',
  'diagnosis.insights.los_ingresos_no_cubren_los':
    'Income does not cover essential spending and debt payments.',
  'diagnosis.insights.el_hogar_llega_pero_en':
    'The household manages, but on your side more goes out than comes in.',
  'diagnosis.insights.los_gastos_superan_a_los':
    'Spending is higher than income and a payment this month is at risk.',
  'diagnosis.insights.algun_pago_de_este_mes':
    'A payment this month is at risk.',
  'diagnosis.insights.los_gastos_superan_a_los_2':
    'Spending is higher than income and some payments are overdue.',
  'diagnosis.insights.los_gastos_superan_a_los_3':
    'Spending is higher than income and upcoming payments are not covered.',
  'diagnosis.insights.los_gastos_superan_a_los_4':
    'Spending is higher than income: the situation is not sustainable.',
  'diagnosis.insights.hay_pagos_atrasados_o_un':
    'There are overdue payments or debt proceedings: this is the first thing to look at.',
  'diagnosis.insights.los_pagos_de_los_proximos':
    'The payments of the next three months are not covered.',
  'diagnosis.insights.con_lo_que_has_contado':
    "From what you told us we can't know whether the money is enough.",
  'diagnosis.insights.algunos_meses_podria_faltar_dinero':
    'Some months you could be short of money.',
  'diagnosis.insights.los_ingresos_cubren_el_mes':
    'Income covers the month, but the payments of the next three months might not be covered.',
  'diagnosis.insights.los_ingresos_cubren_el_mes_2':
    'Income covers the month, but the safety cushion is small.',
  'diagnosis.insights.los_ingresos_cubren_el_mes_3':
    'Income covers the month. First thing to review: {0}.',
  'diagnosis.insights.los_ingresos_cubren_el_mes_4':
    "Income covers the month. This view can't rule out other problems.",
  'diagnosis.insights.no_vemos_senales_de_presion':
    'We see no signs of pressure in what you told us.',
  'diagnosis.insights.los_ingresos_cubren_el_mes_5':
    'Income covers the month, but information is missing to assess the rest.',
  'diagnosis.insights.quedan_al_mes': '{0} is left over each month.',
  'diagnosis.insights.faltan_al_mes': 'You are {0} short each month.',
  'diagnosis.insights.el_margen_va_de_a': 'The margin ranges from {0} to {1}.',
  'diagnosis.insights.las_cuotas_suponen_el_o':
    'Debt payments take {0} or more of income.',
  'diagnosis.insights.sin_valorar': 'Not assessed: {0}.',
  'diagnosis.problems.ingresos_frente_a_los_gastos':
    'Income against essential spending and debt payments',
  'diagnosis.problems.vivienda': 'Housing',
  'diagnosis.problems.vehiculo': 'Vehicle',
  'diagnosis.problems.cuotas_de_deudas': 'Debt payments',
  'diagnosis.problems.gastos_prescindibles': 'Non-essential spending',
  'diagnosis.problems.suscripciones_que_sobran': 'Surplus subscriptions',
  'diagnosis.problems.compras_pequenas': 'Small purchases',
  'diagnosis.problems.este_pago_es_igual_o':
    'This payment is equal to or larger than the shortfall.',
  'diagnosis.problems.este_pago_es_parte_pero':
    'This payment is part of it, but does not explain it all.',
  'diagnosis.problems.segun_las_cifras_podria_explicarlo':
    'Based on the figures, it may or may not explain it.',
  'diagnosis.problems.no_sabemos_cuanto_supone':
    "We don't know how much it represents.",
  'diagnosis.problems.que_un_pago_sea_grande':
    'A large payment is not necessarily an unnecessary one.',
  'diagnosis.problems.los_ingresos_no_alcanzan': 'income is not enough',
  'diagnosis.problems.los_ingresos_cambian': 'income varies',
  'diagnosis.problems.hay_gastos_imprevistos': 'there are unexpected expenses',
  'diagnosis.problems.las_fechas_de_cobro_y': "pay and due dates don't match",
  'diagnosis.problems.se_gasta_mas_de_lo': 'spending is higher than planned',
  'diagnosis.problems.con_ahorros': 'with savings',
  'diagnosis.problems.con_credito': 'with credit',
  'diagnosis.problems.con_ayuda_de_otras_personas':
    'with help from other people',
  'diagnosis.problems.dejando_pagos_pendientes':
    'by leaving payments outstanding',
  'diagnosis.problems.para_trabajar': 'to work',
  'diagnosis.problems.para_cuidar_o_llevar_a':
    'to care for or drive other people',
  'diagnosis.problems.por_movilidad_o_discapacidad':
    'because of mobility or disability',
  'diagnosis.problems.hay_una_persona_que_depende':
    'One person depends on this money.',
  'diagnosis.problems.hay_personas_que_dependen_de':
    '{0} people depend on this money.',
  'diagnosis.problems.los_ingresos_cambian_de_un':
    'Income changes from one month to the next.',
  'diagnosis.problems.hay_epocas_del_ano_con':
    'There are times of year with noticeably less income.',
  'diagnosis.problems.se_espera_que_bajen_los': 'Income is expected to fall.',
  'diagnosis.problems.indicas_varios_imprevistos_importantes_en':
    'You report several significant unexpected expenses in the last year.',
  'diagnosis.problems.el_vehiculo_hace_falta': 'The vehicle is needed {0}.',
  'diagnosis.problems.indicas_que_no_hay_una':
    'You say there is no realistic cheaper home.',
  'diagnosis.problems.indicas_que_haces_compras_no':
    'You say you often make unplanned purchases.',
  'diagnosis.problems.indicas_que_compras_cosas_que':
    'You say you buy things you hardly use.',
  'diagnosis.problems.indicas_que_no_tienes_presupuesto':
    'You say you have no budget.',
  'diagnosis.problems.motivo_que_indicas_para_usar':
    'Reason you give for using credit: {0}.',
  'diagnosis.problems.el_atraso_puede_venir_de':
    "The arrears may come from a lack of margin, a fall in income, payment dates or an unexpected expense. We don't know which.",
  'diagnosis.problems.puede_haber_poco_margen_imprevistos':
    'There may be little margin, recent unexpected expenses or savings that have not been reported.',
  'diagnosis.problems.puede_haber_gastos_sin_contar':
    'There may be spending not counted or annual payments using up the margin.',
  'diagnosis.problems.en_total_contando_el_resto':
    'In total, counting the rest of your spending, you are {0} a month short. It is not added to the previous figure.',
  'diagnosis.problems.y': ' and ',
  'diagnosis.problems.la_diferencia_se_cubre': 'The gap is covered {0}.',
  'diagnosis.problems.la_causa_principal_es_que':
    'The main cause is that income does not cover essential spending and debt payments.',
  'diagnosis.problems.en_el_periodo_de_tres':
    'Over the three-month period you could be up to {0} short. It includes the monthly gap: not added separately.',
  'diagnosis.resources.ministerio_de_derechos_sociales_consumo':
    'Ministry of Social Rights, Consumer Affairs and Agenda 2030: social services (in Spanish)',
  'diagnosis.resources.los_servicios_sociales_son_competencia':
    'Social services are run by the regions and the first point of contact is the municipality. Ask at your town hall.',
  'diagnosis.resources.la_pagina_no_indica_requisitos':
    'The page does not state any requirements.',
  'diagnosis.resources.banco_de_espana_como_reclamar':
    'Banco de España: how to complain to a financial institution (in Spanish)',
  'diagnosis.resources.explica_como_reclamar_cuando_hay':
    'Explains how to complain when you disagree with an institution. It is not help with paying.',
  'diagnosis.resources.el_organismo_indica_que_antes':
    'The body states that you must first complain in writing to the institution itself and that there are deadlines.',
  'diagnosis.resources.banco_de_espana_deudores_hipotecarios':
    'Banco de España: mortgage borrowers in difficulty (in Spanish)',
  'diagnosis.resources.describe_el_codigo_de_buenas':
    'Describes the Code of Good Practice of Royal Decree-law 6/2012, which institutions join voluntarily.',
  'diagnosis.resources.el_organismo_indica_requisitos_de':
    'The body states requirements on financial capacity and on the price of the main home.',
  'diagnosis.resources.ministerio_de_justicia_asistencia_juridica':
    'Ministry of Justice: free legal aid (in Spanish)',
  'diagnosis.resources.informacion_sobre_la_defensa_gratuita':
    'Information on free legal defence in court proceedings.',
  'diagnosis.resources.el_organismo_indica_limites_de':
    'The body states household income limits linked to the IPREM index.',
  'diagnosis.resources.seguridad_social_aplazamientos':
    'Social Security: payment deferrals (in Spanish)',
  'diagnosis.resources.aplazamiento_de_deudas_con_la':
    'Deferral of debts owed to the Social Security.',
  'diagnosis.resources.no_se_han_leido_los':
    'The requirements have not been read.',
  'diagnosis.resources.agencia_tributaria_aplazamientos':
    'Tax Agency: payment deferrals (in Spanish)',
  'diagnosis.resources.aplazamiento_de_deudas_tributarias':
    'Deferral of tax debts.',
  'diagnosis.resources.la_pagina_no_se_ha': 'The page could not be read.',
  'diagnosis.resources.boe_ley_concursal': 'BOE: Insolvency Act (in Spanish)',
  'diagnosis.resources.texto_legal_sobre_insolvencia':
    'Legal text on insolvency.',
  'diagnosis.resources.no_se_han_leido_los_2':
    'The requirements for debt discharge have not been read.',
  'diagnosis.types.estabilidad_de_los_ingresos': 'Income stability',
  'diagnosis.types.gastos_esenciales': 'Essential spending',
  'diagnosis.types.vivienda': 'Housing',
  'diagnosis.types.vehiculo': 'Vehicle',
  'diagnosis.types.deudas_y_credito': 'Debts and credit',
  'diagnosis.types.liquidez_y_resistencia_a_imprevistos':
    'Liquidity and resilience to the unexpected',
  'diagnosis.types.vulnerabilidad_en_el_hogar': 'Household vulnerability',
  'diagnosis.types.gastos_prescindibles_recurrentes':
    'Recurring non-essential spending',
  'diagnosis.types.pagos_y_cambios_proximos': 'Upcoming payments and changes',
  'diagnosis.types.estabilidad_financiera': 'Financial stability',
  'diagnosis.types.necesita_atencion': 'Needs attention',
  'diagnosis.types.no_vemos_senales_en_lo':
    'We see no warning signs in what you told us',
  'diagnosis.types.no_se_puede_valorar': 'Cannot be assessed',
  'diagnosis.types.atender_ya': 'Deal with it now',
  'diagnosis.types.en_los_proximos_meses': 'In the coming months',
  'diagnosis.types.se_mantiene_en_el_tiempo': 'Continues over time',
  'diagnosis.types.sin_fecha_conocida': 'No known date',
  'diagnosis.types.muy_grave': 'Very serious',
  'diagnosis.types.grave': 'Serious',
  'diagnosis.types.moderado': 'Moderate',
  'diagnosis.upcoming.aunque_el_total_alcance_un':
    'Even if the total is enough, a payment can fall due before the money arrives.',
  'diagnosis.upcoming.los_pagos_de_los_proximos':
    'The payments of the next three months are not covered',
  'diagnosis.upcoming.los_pagos_de_los_proximos_2':
    'The payments of the next three months might not be covered',
  'diagnosis.upcoming.menos_de_lo_necesario': 'less than needed',
  'diagnosis.upcoming.en_tres_meses_harian_falta':
    'In three months you would need {0} and, with available money and expected income, you would have {1}. It is a projection.',
  'diagnosis.upcoming.si_no_llega_habria_que':
    'If it is not enough, payments would have to be postponed or money borrowed.',
  'diagnosis.upcoming.haria_falta_en_tres_meses': 'Needed in three months',
  'diagnosis.upcoming.habria_en_tres_meses': 'Available in three months',
  'diagnosis.upcoming.en_que_fecha_vence_cada':
    'The date each large payment falls due.',
  'diagnosis.upcoming.un_embargo': 'a seizure',
  'diagnosis.upcoming.un_desahucio_una_ejecucion_o':
    'an eviction, enforcement or claim for non-payment',
  'diagnosis.upcoming.un_concurso_o_una_exoneracion':
    'insolvency or debt discharge proceedings',
  'diagnosis.upcoming.hay_un_proceso_grave_por':
    'There are serious debt proceedings under way',
  'diagnosis.upcoming.y': ' and ',
  'diagnosis.upcoming.indicas': 'You report {0}.',
  'diagnosis.upcoming.un_proceso_asi_suele_tener':
    'Such proceedings usually have deadlines and it is worth knowing them as soon as possible.',
  'diagnosis.upcoming.en_que_fase_esta_y':
    'What stage it is at and what deadlines there are.',
  'flow.elige_una_opcion_para_continuar': 'Choose an option to continue.',
  'flow.escribe_un_numero_para_continuar': 'Enter a number to continue.',
  'flow.usa_solo_cifras_por_ejemplo':
    'Use digits only, for example 25 or 25.50.',
  'flow.revisa_el_dato': 'Check this information.',
  'name.usa_40_caracteres_o_menos': 'Use 40 characters or fewer.',
  'name.ya_puedes_empezar_cuando_quieras': 'You can start whenever you like.',
  'name.gracias_ya_puedes_empezar_cuando':
    'Thank you, {0}. You can start whenever you like.',
  'plan.aids.ministerio_de_inclusion_ingreso_minimo':
    'Ministry of Inclusion: Minimum Living Income (in Spanish)',
  'plan.aids.el_ingreso_minimo_vital':
    'the Minimum Living Income (Ingreso Mínimo Vital).',
  'plan.aids.el_organismo_indica_requisitos_de':
    'The body states requirements on residence, age, income and assets.',
  'plan.aids.miteco_bono_social_electrico':
    'MITECO: social electricity tariff (in Spanish)',
  'plan.aids.el_bono_social_de_electricidad':
    'the social electricity tariff (bono social).',
  'plan.aids.el_organismo_indica_que_exige':
    'The body states that it requires the regulated tariff (PVPC) in the main home and personal or income conditions.',
  'plan.catalogue.puede_haber_una_comision_por':
    'There may be an early repayment fee: check the contract.',
  'plan.catalogue.proteger_los_gastos_esenciales': 'Protect essential spending',
  'plan.catalogue.que_comida_vivienda_suministros_salud':
    'Keep food, housing, utilities, health and care covered.',
  'plan.catalogue.con_lo_que_has_contado':
    'From what you told us, the money is not enough for essential spending and debt payments. Cutting elsewhere will not solve it on its own.',
  'plan.catalogue.apuntar_que_vence_antes_del':
    'Note what falls due before your next pay and how much it is.',
  'plan.catalogue.hablar_con_quien_cobra_antes':
    'Talk to whoever is owed before the payment falls due.',
  'plan.catalogue.preguntar_en_los_servicios_sociales':
    "Ask at your town hall's social services.",
  'plan.catalogue.saber_que_pagos_vencen_y':
    'You know which payments fall due and when.',
  'plan.catalogue.dejar_algo_sin_pagar_puede':
    'Leaving something unpaid can bring surcharges, cut-offs or claims, depending on each contract.',
  'plan.catalogue.pedir_condiciones_distintas_a_la':
    'Ask the institution for different terms.',
  'plan.catalogue.informarse_de_ayudas': 'Find out about support.',
  'plan.catalogue.los_ingresos_cubren_los_gastos':
    'Income covers essential spending and debt payments.',
  'plan.catalogue.ordenar_los_pagos_atrasados': 'Sort out overdue payments',
  'plan.catalogue.saber_que_se_debe_exactamente':
    'Know exactly what is owed and stop it getting worse.',
  'plan.catalogue.hay_pagos_atrasados_antes_de':
    'Some payments are overdue. Before accepting anything, ask for the exact amount and the options in writing.',
  'plan.catalogue.pedir_a_cada_acreedor_el':
    'Ask each creditor for the amount outstanding and what happens if it stays unpaid.',
  'plan.catalogue.preguntar_por_un_calendario_de':
    'Ask for a payment schedule you can keep to.',
  'plan.catalogue.reclamar_si_no_estas_de':
    'Complain if you disagree with what they ask.',
  'plan.catalogue.no_pagar_lo_atrasado_con':
    "Don't pay arrears with new credit or with money for essential spending.",
  'plan.catalogue.un_acuerdo_de_pago_puede':
    'A payment agreement can make the debt longer and add interest.',
  'plan.catalogue.asesoramiento_juridico_gratuito_si_el':
    'Legal advice, free if the body considers you meet its requirements.',
  'plan.catalogue.no_queda_ningun_pago_vencido':
    'Nothing is left overdue, or there is a written agreement being kept.',
  'plan.catalogue.buscar_ayuda_profesional_para_el':
    'Get professional help with the proceedings under way',
  'plan.catalogue.no_perder_plazos_legales': 'Do not miss legal deadlines.',
  'plan.catalogue.lo_que_describes_tiene_plazos':
    'What you describe has legal deadlines and needs someone to see your papers. This tool cannot assess it.',
  'plan.catalogue.reunir_las_notificaciones_recibidas_y':
    'Gather the notices received and their dates.',
  'plan.catalogue.pedir_asesoramiento_juridico_cuanto_antes':
    'Seek legal advice as soon as possible.',
  'plan.catalogue.acudir_a_los_servicios_sociales':
    "Go to your town hall's social services.",
  'plan.catalogue.actuar_antes_de_que_venzan':
    'Act before the deadlines in the notices expire.',
  'plan.catalogue.esperar_puede_quitar_opciones': 'Waiting can remove options.',
  'plan.catalogue.asistencia_juridica_gratuita_si_el':
    'Free legal aid, if the body considers you meet its requirements.',
  'plan.catalogue.una_persona_profesional_ha_revisado':
    'A professional has reviewed the case and the deadlines are known.',
  'plan.catalogue.preparar_los_pagos_grandes_que':
    'Prepare for the large payments coming',
  'plan.catalogue.que_ningun_pago_grande_llegue':
    'No large payment arrives without money to cover it.',
  'plan.catalogue.en_los_proximos_tres_meses':
    'Payments are coming in the next three months which, on these figures, may not be covered.',
  'plan.catalogue.apuntar_la_fecha_e_importe':
    'Note the date and amount of each payment.',
  'plan.catalogue.preguntar_si_se_pueden_fraccionar':
    'Ask whether they can be split and what it would cost.',
  'plan.catalogue.apartar_desde_ahora_lo_que':
    'Set aside what you can from now.',
  'plan.catalogue.conocer_las_fechas_el_total':
    'Know the dates: the total may be enough and a given month still fail.',
  'plan.catalogue.fraccionar_o_aplazar_puede_tener':
    'Splitting or deferring may carry a surcharge.',
  'plan.catalogue.cambiar_la_fecha_de_cargo':
    'Change the debit date, if the payee allows it.',
  'plan.catalogue.cada_pago_de_los_proximos':
    'Each payment in the next three months has money assigned or an agreed deferral.',
  'plan.catalogue.confirmar_las_cifras_del_mes': "Confirm the month's figures",
  'plan.catalogue.decidir_con_cifras_fiables': 'Decide with reliable figures.',
  'plan.catalogue.con_estos_datos_no_se':
    "With this information we can't be sure how the month ends. Check it before deciding anything.",
  'plan.catalogue.repasar_los_movimientos_de_los':
    "Go through the last few months' transactions.",
  'plan.catalogue.completar_o_corregir_las_respuestas':
    "Complete or correct the answers that are missing or don't add up.",
  'plan.catalogue.no_debe_retrasar_un_pago':
    'It must not delay an urgent payment.',
  'plan.catalogue.empezar_por_apuntar_un_mes':
    'Start by noting down one full month.',
  'plan.catalogue.ingresos_gastos_y_cuotas_estan':
    'Income, spending and debt payments are complete and consistent.',
  'plan.catalogue.corregir_el_deficit_mensual': 'Fix the monthly deficit',
  'plan.catalogue.que_el_mes_deje_de': 'Stop the month ending in the red.',
  'plan.catalogue.cada_mes_sale_mas_dinero':
    'More money goes out each month than comes in. Covering it with savings runs out; with credit, the gap grows.',
  'plan.catalogue.revisar_las_partidas_grandes_aunque':
    'Review the large items, even if none is easy to change.',
  'plan.catalogue.probar_en_una_simulacion_que':
    'Try in a simulation what each one would change.',
  'plan.catalogue.que_un_pago_sea_grande':
    'A large payment is not necessarily an unnecessary one.',
  'plan.catalogue.los_cambios_grandes_tardan_y':
    'Big changes take time and can have costs of their own.',
  'plan.catalogue.combinar_varios_cambios_que_no':
    "Combine several changes that don't use the same money.",
  'plan.catalogue.el_margen_mensual_es_cero':
    'The monthly margin is zero or positive.',
  'plan.catalogue.informarse_de_ayudas_2': 'Find out about support',
  'plan.catalogue.saber_si_existe_algun_apoyo':
    'Know whether there is any support you could apply for.',
  'plan.catalogue.puede_que_exista_alguna_ayuda':
    "There may be some support for this situation. We don't know whether the requirements are met: each body sets its own.",
  'plan.catalogue.no_contar_con_una_ayuda':
    "Don't count on support until it is granted.",
  'plan.catalogue.los_tramites_llevan_tiempo_y':
    'Applications take time and may be refused.',
  'plan.catalogue.buscar_ayudas_autonomicas_o_municipales':
    'Look for regional or municipal support.',
  'plan.catalogue.se_sabe_que_ayudas_existen':
    'You know what support exists and have applied for what is appropriate.',
  'plan.catalogue.revisar_el_coste_de_la':
    'Review housing costs without moving',
  'plan.catalogue.reducir_lo_que_cuesta_la':
    'Lower what your current home costs, if possible.',
  'plan.catalogue.la_vivienda_pesa_mucho_en':
    'Housing weighs heavily on the accounts. Before thinking about moving, look at what can be changed where you are.',
  'plan.catalogue.revisar_suministros_y_tarifas':
    'Review utilities and tariffs.',
  'plan.catalogue.si_hay_hipoteca_preguntar_a':
    'If there is a mortgage, ask the lender which terms can be changed.',
  'plan.catalogue.si_hay_alquiler_preguntar_al':
    'If you rent, ask the landlord whether there is room to negotiate.',
  'plan.catalogue.no_recortar_suministros_por_debajo':
    "Don't cut utilities below what is necessary.",
  'plan.catalogue.cambiar_una_hipoteca_puede_alargar':
    'Changing a mortgage can extend the term and raise the total cost.',
  'plan.catalogue.mantener_la_vivienda_y_actuar':
    'Keep the home and act on other items.',
  'plan.catalogue.el_coste_mensual_de_vivienda':
    "The monthly housing cost has fallen, or you have confirmed it can't.",
  'plan.catalogue.comparar_con_otra_vivienda': 'Compare with another home',
  'plan.catalogue.saber_si_mudarse_compensa_de':
    'Find out whether moving really pays off.',
  'plan.catalogue.has_dicho_que_hay_una':
    'You said there is a realistic cheaper housing option. Staying is also a valid decision.',
  'plan.catalogue.apuntar_el_coste_mensual_de':
    "Note the alternative's monthly cost and what the move would cost.",
  'plan.catalogue.que_la_alternativa_sirva_para':
    'The alternative must work for where and with whom you need to live.',
  'plan.catalogue.fianza_mudanza_distancia_colegio_apoyos':
    'Deposit, moving, distance, school, nearby support and contract penalties.',
  'plan.catalogue.compartir_gastos_de_vivienda_si':
    'Share housing costs, if it makes sense for you.',
  'plan.catalogue.se_ha_comparado_el_coste':
    'The full cost of both options has been compared.',
  'plan.catalogue.calcular_lo_que_cuesta_el': 'Work out what the vehicle costs',
  'plan.catalogue.ver_el_coste_completo_no':
    'See the full cost, not just the payment.',
  'plan.catalogue.el_vehiculo_cuesta_mas_que':
    'The vehicle costs more than the payment: add use, insurance, taxes and maintenance.',
  'plan.catalogue.completar_para_que_hace_falta':
    'Fill in what it is needed for, the payment, use and fixed costs.',
  'plan.catalogue.se_conoce_el_coste_mensual':
    'The full monthly cost of the vehicle is known.',
  'plan.catalogue.valorar_prescindir_del_vehiculo_o':
    'Consider giving up or changing the vehicle',
  'plan.catalogue.reducir_el_coste_de_desplazarse':
    'Lower the cost of getting around, if the alternative works.',
  'plan.catalogue.has_dicho_que_hay_alternativas':
    "You said there are alternatives. Before deciding, check what it would sell for and what is owed: if they don't match, part of the payment would remain.",
  'plan.catalogue.comparar_el_coste_completo_con':
    "Compare the full cost with the alternative's.",
  'plan.catalogue.pedir_el_importe_pendiente_de':
    'Ask for the amount outstanding on the finance and several valuations.',
  'plan.catalogue.que_la_alternativa_cubra_los':
    'The alternative must cover the journeys you need.',
  'plan.catalogue.puede_venderse_por_menos_de':
    'It may sell for less than what is owed.',
  'plan.catalogue.se_puede_perder_movilidad': 'You may lose mobility.',
  'plan.catalogue.transporte_publico_compartir_o_un':
    'Public transport, sharing or a cheaper vehicle.',
  'plan.catalogue.el_coste_mensual_de_desplazarse':
    'The monthly cost of getting around has fallen, or you have decided to keep it.',
  'plan.catalogue.abaratar_un_vehiculo_que_necesitas':
    'Make a vehicle you need cheaper',
  'plan.catalogue.pagar_menos_por_el_mismo': 'Pay less for the same service.',
  'plan.catalogue.necesitas_el_vehiculo_lo_que':
    'You need the vehicle. What can be looked at is what it costs to have.',
  'plan.catalogue.comparar_el_seguro': 'Compare the insurance.',
  'plan.catalogue.revisar_las_condiciones_de_la': 'Review the finance terms.',
  'plan.catalogue.no_rebajar_el_seguro_obligatorio':
    "Don't cut compulsory insurance or safety maintenance.",
  'plan.catalogue.menos_cobertura_en_el_seguro': 'Less insurance cover.',
  'plan.catalogue.cambiar_la_financiacion_puede_tener':
    'Changing the finance may have fees.',
  'plan.catalogue.mantenerlo_como_esta': 'Keep it as it is.',
  'plan.catalogue.se_han_comparado_al_menos':
    'At least the insurance and finance have been compared.',
  'plan.catalogue.reunir_los_datos_de_las': 'Gather the debt information',
  'plan.catalogue.poder_comparar_deudas_y_costes':
    'Be able to compare debts and costs.',
  'plan.catalogue.para_comparar_deudas_hace_falta':
    'To compare debts you need to know for each how much is left, what you pay, its nominal interest rate, the term and whether early repayment is charged.',
  'plan.catalogue.pedir_esos_datos_a_cada':
    'Ask each institution for the information or look at the contract.',
  'plan.catalogue.la_tae_sirve_para_comparar':
    'The APR (TAE) is useful to compare offers, but not enough to calculate future payments and interest.',
  'plan.catalogue.cada_deuda_tiene_saldo_cuota':
    'Each debt has its balance, payment, nominal rate, term and fees.',
  'plan.catalogue.frenar_la_deuda_que_crece': 'Stop the debt that grows',
  'plan.catalogue.que_la_deuda_deje_de': 'Stop the debt increasing.',
  'plan.catalogue.con_pagos_pequenos_en_una':
    'With small payments on a deferred card, the debt can take very long to fall or even grow.',
  'plan.catalogue.no_hacer_compras_nuevas_a':
    "Don't make new purchases on credit if they can be covered another way.",
  'plan.catalogue.subir_la_cuota_si_el':
    'Raise the payment if the month allows.',
  'plan.catalogue.pedir_por_escrito_el_saldo':
    'Ask in writing for the balance, interest rate and terms.',
  'plan.catalogue.no_dejar_de_cubrir_los':
    "Don't stop covering essential spending to pay faster.",
  'plan.catalogue.subir_la_cuota_deja_menos':
    'Raising the payment leaves less money available.',
  'plan.catalogue.informarse_de_ayudas_si_el':
    'Find out about support if credit covers basics.',
  'plan.catalogue.no_se_usa_credito_nuevo':
    'No new credit is used for basics and the balance falls each month.',
  'plan.catalogue.pagar_mas_de_la_cuota': 'Pay more than the instalment',
  'plan.catalogue.reducir_deuda_sin_quedarse_sin':
    'Reduce debt without losing your cushion.',
  'plan.catalogue.pagar_algo_mas_reduce_intereses':
    'Paying a bit more reduces interest, but that money is no longer available if something unexpected happens.',
  'plan.catalogue.elegir_un_importe_extra_que':
    'Choose an extra amount you can keep up and simulate it.',
  'plan.catalogue.sin_pagos_atrasados': 'No overdue payments.',
  'plan.catalogue.conservar_el_colchon_de_referencia':
    'Keep the reference cushion after the payment.',
  'plan.catalogue.menos_dinero_para_imprevistos':
    'Less money for the unexpected.',
  'plan.catalogue.guardar_ese_dinero_en_el': 'Keep that money in the cushion.',
  'plan.catalogue.el_saldo_baja_segun_lo':
    'The balance falls as planned and the cushion is maintained.',
  'plan.catalogue.comparar_avalancha_y_bola_de':
    'Compare avalanche and snowball',
  'plan.catalogue.elegir_en_que_orden_adelantar':
    'Choose the order in which to repay debts early.',
  'plan.catalogue.la_avalancha_empieza_por_el':
    'Avalanche starts with the highest rate and snowball with the smallest balance. Here they are compared with the same figures; the choice is yours.',
  'plan.catalogue.completar_saldo_cuota_y_tipo':
    'Fill in the balance, payment and nominal rate of each debt and compare both orders.',
  'plan.catalogue.seguir_pagando_la_cuota_de':
    'Keep paying the instalment on all debts.',
  'plan.catalogue.no_adelantar_nada': "Don't repay anything early.",
  'plan.catalogue.repartir_el_extra_a_tu': 'Spread the extra your own way.',
  'plan.catalogue.se_ha_elegido_un_orden':
    'An order has been chosen, or no early repayment, and it is being followed.',
  'plan.catalogue.mirar_una_reunificacion_solo_con':
    'Look at consolidation only with both figures in front of you',
  'plan.catalogue.no_cambiar_una_cuota_mas':
    "Don't swap a lower payment for a higher total cost without knowing.",
  'plan.catalogue.una_cuota_mas_baja_suele':
    'A lower payment usually means paying for longer and more in total. Compare both figures before signing anything.',
  'plan.catalogue.si_ya_tienes_una_oferta':
    'If you already have an offer, enter the payment, term, costs and cancellation fees.',
  'plan.catalogue.tener_una_oferta_por_escrito':
    'Have an offer in writing. ENCLARO does not look for offers.',
  'plan.catalogue.mayor_coste_total_y_mas':
    'Higher total cost and more years of payments.',
  'plan.catalogue.comisiones_de_cancelacion_y_de':
    'Cancellation and broker fees.',
  'plan.catalogue.si_se_pone_la_vivienda':
    'If the home is used as security, the home is at risk.',
  'plan.catalogue.negociar_con_cada_entidad_por':
    'Negotiate with each institution separately.',
  'plan.catalogue.se_ha_comparado_el_coste_2':
    'The total cost has been compared before deciding.',
  'plan.catalogue.hablar_con_la_entidad': 'Talk to the institution',
  'plan.catalogue.ajustar_pagos_antes_de_dejar':
    'Adjust payments before missing them.',
  'plan.catalogue.se_pueden_pedir_condiciones_distintas':
    'You can ask for different terms before you stop paying. Ask for the proposal in writing and look at the total cost.',
  'plan.catalogue.explicar_que_se_puede_pagar':
    'Explain what you can pay and ask for options.',
  'plan.catalogue.no_aceptar_nada_sin_ver':
    "Don't accept anything without seeing the total cost.",
  'plan.catalogue.la_entidad_puede_decir_que': 'The institution may say no.',
  'plan.catalogue.una_carencia_o_mas_plazo':
    'A payment holiday or longer term usually makes the debt more expensive.',
  'plan.catalogue.asesoramiento_independiente': 'Independent advice.',
  'plan.catalogue.hay_una_respuesta_por_escrito':
    'You have a written reply from the institution.',
  'plan.catalogue.dar_de_baja_las_suscripciones':
    'Cancel surplus subscriptions',
  'plan.catalogue.dejar_de_pagar_lo_que': "Stop paying for what you don't use.",
  'plan.catalogue.has_dicho_que_hay_suscripciones':
    'You said some subscriptions are surplus.',
  'plan.catalogue.cancelarlas_o_bajar_de_plan':
    'Cancel them or move to a cheaper plan.',
  'plan.catalogue.si_hay_permanencia_apuntar_cuando':
    'If there is a minimum term, note when it ends.',
  'plan.catalogue.comprobar_que_nadie_mas_la': 'Check nobody else uses it.',
  'plan.catalogue.puede_haber_permanencia_o_penalizacion':
    'There may be a minimum term or penalty.',
  'plan.catalogue.bajar_a_un_plan_mas': 'Move to a cheaper plan.',
  'plan.catalogue.las_suscripciones_que_sobraban_ya':
    'Surplus subscriptions are no longer charged.',
  'plan.catalogue.decidir_sobre_las_compras_pequenas':
    'Decide about small purchases',
  'plan.catalogue.gastar_en_lo_que_merece': 'Spend on what is worth it.',
  'plan.catalogue.las_compras_pequenas_suman_tu':
    'Small purchases add up. You decide which are worth it.',
  'plan.catalogue.reducir_la_frecuencia_o_fijar':
    'Reduce how often or set your own limit.',
  'plan.catalogue.quitarlas_todas_suele_ser_poco':
    'Cutting them all is usually unrealistic.',
  'plan.catalogue.dejarlo_como_esta': 'Leave it as it is.',
  'plan.catalogue.se_ha_fijado_un_tope':
    'A limit has been set and one full month reviewed.',
  'plan.catalogue.revisar_el_gasto_no_esencial':
    'Review non-essential spending',
  'plan.catalogue.liberar_dinero_sin_tocar_lo':
    'Free up money without touching what is necessary.',
  'plan.catalogue.gasto_que_no_cubre_una':
    'Spending that does not meet a basic need. You choose how much to change: less often, less quantity, something cheaper or later.',
  'plan.catalogue.aplazar_gastos_o_fijar_un':
    'Postpone spending or set a monthly limit.',
  'plan.catalogue.no_tocar_los_gastos_esenciales':
    "Don't touch essential spending.",
  'plan.catalogue.los_recortes_muy_duros_cuestan':
    'Very harsh cuts are hard to keep up and affect wellbeing.',
  'plan.catalogue.cambiar_solo_una_categoria': 'Change just one category.',
  'plan.catalogue.el_gasto_no_esencial_del':
    "The month's non-essential spending is within the chosen amount.",
  'plan.catalogue.ajustar_algun_gasto_si_te':
    'Adjust some spending, if you wish',
  'plan.catalogue.gastar_en_lo_que_mas': 'Spend on what you value most.',
  'plan.catalogue.estos_gastos_caben_en_tu':
    'This spending fits your current situation. Changing it is a choice, not a necessity.',
  'plan.catalogue.mantener_lo_que_valoras_y':
    'Keep what you value and adjust only what is worth it to you.',
  'plan.catalogue.recortar_lo_que_se_disfruta':
    'Cutting what you enjoy is usually hard to keep up.',
  'plan.catalogue.se_ha_decidido_que_se':
    'It has been decided what stays and what changes.',
  'plan.catalogue.apartar_para_los_pagos_que':
    'Set money aside for non-monthly payments',
  'plan.catalogue.que_seguros_e_impuestos_no':
    'Stop insurance and taxes upsetting a month.',
  'plan.catalogue.seguros_e_impuestos_no_son':
    'Insurance and taxes are not unexpected. Setting some aside each month avoids surprises.',
  'plan.catalogue.dividir_el_total_anual_entre':
    'Divide the yearly total by twelve and set it aside on payday.',
  'plan.catalogue.no_restarlo_otra_vez_si':
    "Don't subtract it again if it is already counted in spending.",
  'plan.catalogue.menos_dinero_libre_cada_mes': 'Less free money each month.',
  'plan.catalogue.fraccionar_el_recibo_mirando_lo':
    'Split the bill, checking what it costs.',
  'plan.catalogue.cada_pago_anual_se_hace':
    'Each annual payment is made with money already set aside.',
  'plan.catalogue.crear_un_colchon_de_seguridad': 'Build a safety cushion',
  'plan.catalogue.aguantar_un_imprevisto_sin_pedir':
    'Withstand something unexpected without borrowing.',
  'plan.catalogue.un_colchon_da_margen_ante':
    'A cushion gives you room when something unexpected happens. The reference is indicative: it guarantees nothing and is not compulsory.',
  'plan.catalogue.apartar_cada_mes_una_cantidad':
    'Set aside each month an amount you can keep up, somewhere safe and accessible.',
  'plan.catalogue.que_el_mes_no_cierre': 'The month must not end in the red.',
  'plan.catalogue.mientras_tanto_las_deudas_siguen':
    'Meanwhile, debts keep generating interest.',
  'plan.catalogue.repartir_entre_colchon_y_deuda':
    'Split between cushion and debt.',
  'plan.catalogue.el_dinero_disponible_tras_los':
    'Available money, after known payments, covers the reference.',
  'plan.catalogue.planificar_con_el_tiempo_que':
    'Plan with the time available money gives you',
  'plan.catalogue.saber_de_cuanto_tiempo_se':
    'Know how much time you have to change something.',
  'plan.catalogue.si_el_ahorro_cubre_lo':
    'If savings cover the shortfall, that is time to look for a change, not a solution.',
  'plan.catalogue.apuntar_hasta_cuando_llegaria_y':
    'Note how long it would last and act before then.',
  'plan.catalogue.solo_cuenta_el_dinero_disponible':
    'Only available money counts, not assets, investments or term deposits.',
  'plan.catalogue.al_agotarse_lo_que_falta':
    'When it runs out, the monthly shortfall is still there.',
  'plan.catalogue.el_mes_deja_de_depender':
    'The month no longer depends on savings.',
  'plan.catalogue.prepararse_para_meses_con_menos':
    'Prepare for months with less income',
  'plan.catalogue.tener_decidido_que_hacer_antes':
    'Have decided what to do before the lower-income month arrives.',
  'plan.catalogue.si_los_ingresos_bajan_o':
    'If income falls or varies, it is better to have thought it through beforehand.',
  'plan.catalogue.calcular_lo_que_faltaria_en':
    'Work out what would be missing in a lower-income month.',
  'plan.catalogue.decidir_que_gastos_se_podrian':
    'Decide which expenses could be postponed.',
  'plan.catalogue.si_el_mes_lo_permite':
    'If the month allows, set money aside in good months.',
  'plan.catalogue.no_contar_con_ingresos_que':
    "Don't count on income that is not almost certain.",
  'plan.catalogue.apartar_reduce_el_gasto_de':
    'Setting money aside reduces spending in the good months.',
  'plan.catalogue.informarse_de_prestaciones_antes_de':
    'Find out about benefits before you need them.',
  'plan.catalogue.hay_un_plan_escrito_para':
    'There is a written plan for a month with the lowest income.',
  'plan.catalogue.saber_cuanto_aguanta_el_hogar':
    'Know how long the household lasts without the main income',
  'plan.catalogue.conocer_la_dependencia_de_un':
    'Understand the dependence on a single income.',
  'plan.catalogue.el_dinero_depende_en_gran':
    'Money depends largely on one income or one payer. It does not mean it will be lost.',
  'plan.catalogue.ver_cuantos_meses_cubriria_el':
    'See how many months available money would cover and what would stop first.',
  'plan.catalogue.cuidados_y_horarios_condicionan_cualquier':
    'Caring and working hours affect any change.',
  'plan.catalogue.reforzar_el_colchon': 'Strengthen the cushion.',
  'plan.catalogue.se_sabe_cuantos_meses_aguanta':
    'You know how many months the household lasts and which expenses would stop.',
  'plan.catalogue.probar_un_presupuesto_sencillo': 'Try a simple budget',
  'plan.catalogue.saber_en_que_se_va': 'Know where the money goes.',
  'plan.catalogue.si_te_ayuda_apunta_ingresos':
    'If it helps, note income, fixed costs and the rest, and review it once a month. It creates no money, but helps you decide.',
  'plan.catalogue.empezar_con_tres_cifras_entra':
    'Start with three figures: money in, fixed money out and variable money out.',
  'plan.catalogue.requiere_algo_de_constancia': 'It takes some consistency.',
  'plan.catalogue.mirar_solo_el_total_una':
    'Look only at the total once a month.',
  'plan.catalogue.se_ha_revisado_el_mes': 'The month has been reviewed once.',
  'plan.catalogue.hablar_en_casa_de_las':
    'Talk about the shared figures at home',
  'plan.catalogue.decidir_en_comun_como_cubrir':
    'Decide together how to cover what is shared.',
  'plan.catalogue.las_cifras_comunes_pueden_servir':
    'The shared figures can help you talk about how to cover them. We propose no split.',
  'plan.catalogue.revisar_juntos_las_cifras_compartidas':
    'Review the shared figures together.',
  'plan.catalogue.solo_si_la_conversacion_es':
    "Only if the conversation is possible and safe. Nobody has to reveal what they don't want to.",
  'plan.catalogue.la_conversacion_puede_ser_dificil':
    'The conversation may be difficult.',
  'plan.catalogue.mantener_el_acuerdo_actual': 'Keep the current arrangement.',
  'plan.catalogue.hay_un_acuerdo_sobre_lo':
    'There is an agreement about shared costs, or you have decided to keep the current one.',
  'plan.catalogue.revisar_un_habito_que_has': 'Review a habit you mentioned',
  'plan.catalogue.sentirte_con_mas_control_si':
    'Feel more in control, if you want.',
  'plan.catalogue.has_contado_que_esto_pasa':
    'You said this happens sometimes. If it helps, there are things to try. They are not proven to work for everyone.',
  'plan.catalogue.es_opcional': 'It is optional.',
  'plan.catalogue.puede_sentirse_como_un_reproche':
    'It may feel like a reproach; it is not.',
  'plan.catalogue.no_hacer_nada': 'Do nothing.',
  'plan.catalogue.lo_has_probado_un_tiempo':
    'You have tried it for a while and decide whether to carry on.',
  'plan.catalogue.mantener_lo_que_funciona': 'Keep what works',
  'plan.catalogue.conservar_la_estabilidad': 'Preserve stability.',
  'plan.catalogue.con_lo_que_has_contado_2':
    'From what you told us we see nothing urgent to change.',
  'plan.catalogue.repetir_la_revision_si_cambian':
    'Repeat the review if income, housing, debts or the household change.',
  'plan.catalogue.la_siguiente_revision_sigue_sin':
    'The next review still shows no problems.',
  'plan.catalogue.antes_de_pensar_en_invertir':
    'Before thinking about investing',
  'plan.catalogue.no_poner_en_riesgo_lo':
    "Don't put at risk what is already sorted.",
  'plan.catalogue.ahorrar_e_invertir_no_son':
    'Saving and investing are not the same. First, a separate cushion, upcoming payments covered and debts reviewed. All investment carries risk.',
  'plan.catalogue.comprobar_esas_tres_cosas_enclaro':
    'Check those three things. ENCLARO does not recommend products.',
  'plan.catalogue.mantener_el_colchon_separado_de':
    'Keep the cushion separate from any investment.',
  'plan.catalogue.seguir_ahorrando': 'Keep saving.',
  'plan.catalogue.adelantar_deuda_si_la_hay':
    'Repay debt early, if there is any.',
  'plan.catalogue.colchon_pagos_proximos_y_deudas':
    'Cushion, upcoming payments and debts have been reviewed.',
  'plan.debt.hay_un_dato_que_no': '{0}: some information is not valid.',
  'plan.debt.falta_el_tipo_de_interes':
    "{0}: the nominal interest rate is missing. It can't be calculated from the APR (TAE).",
  'plan.debt.falta_la_cuota_o_el':
    '{0}: the payment or remaining term is missing.',
  'plan.debt.con_esta_cuota_la_deuda':
    '{0}: with this payment the debt would not go down.',
  'plan.debt.la_cuota_el_tipo_y':
    "{0}: the payment, rate and term don't match each other.",
  'plan.debt.cuota_constante_e_interes_mensual':
    'Fixed payment and monthly interest of one twelfth of the nominal rate.',
  'plan.debt.tipo_sin_cambios_sin_compras':
    'Unchanged rate, no new purchases or drawdowns and no linked insurance.',
  'plan.debt.falta_el_importe_extra': 'The extra amount is missing.',
  'plan.debt.con_pagos_atrasados_antes_hay':
    'With overdue payments, first get up to date or agree how to.',
  'plan.debt.ese_extra_no_sale_de':
    'That extra does not come out of what is left over in a lower-income month.',
  'plan.debt.ese_pago_supera_el_dinero':
    'That payment is more than the available money.',
  'plan.debt.no_se_puede_calcular': 'It cannot be calculated.',
  'plan.debt.no_se_conoce_la_comision':
    'The early repayment fee is unknown: the saving may be smaller or not exist.',
  'plan.debt.sin_el_plazo_restante_no':
    "Without the remaining term the payment can't be checked.",
  'plan.debt.no_se_puede_comprobar_como':
    "We can't check how the cushion ends up.",
  'plan.debt.el_colchon_quedaria_por_debajo':
    'The cushion would fall below the protection reference.',
  'plan.debt.con_la_comision_adelantar_no':
    'With the fee, repaying early saves nothing.',
  'plan.debt.falta_un_dato_de_la':
    'Some information about the offer is missing.',
  'plan.debt.sin_la_cuota_y_el':
    "Without each debt's payment and remaining term the total cost can't be compared.",
  'plan.debt.la_oferta_cuesta_mas_en':
    'The offer costs more in total, even if the payment may go down.',
  'plan.debt.el_total_actual_se_estima':
    'The current total is estimated as payment times remaining months.',
  'plan.debt.hacen_falta_al_menos_dos':
    'At least two debts, not counting the mortgage, are needed.',
  'plan.debt.falta_el_saldo_o_la':
    'The balance or payment of some debt is missing.',
  'plan.debt.las_comisiones_por_pagar_antes':
    'Early repayment fees are not included and may change the comparison.',
  'plan.debt.falta_el_tipo_nominal_de':
    'The nominal rate is missing for: {0}. Only the order by balance can be shown, without amounts.',
  'plan.debt.la_cuota_que_se_libera':
    'The payment freed by closing a debt is added to the extra.',
  'plan.liquidity.los_ingresos_no_son_estables': 'income is not stable',
  'plan.liquidity.hay_personas_que_dependen_de': 'people depend on this money',
  'plan.plan.son_opciones_educativas_basadas_solo':
    'These are educational options based only on what you told us. It is not financial, legal or tax advice, and no result is guaranteed.',
  'plan.plan.cada_persona_puede_revisar_sus':
    'Each person can review their debts and recurring spending in their own view.',
  'plan.plan.recortar_todo_lo_que_has':
    'Cutting everything you marked as non-essential would not cover the shortfall.',
  'plan.plan.mas_adelante_antes_hay_que':
    'Later: essential spending and urgent payments must be protected first.',
  'plan.plan.mas_adelante_antes_el_mes':
    'Later: first the month must stop ending in the red.',
  'plan.plan.no_se_propone_todavia_dejaria':
    'Not suggested yet: it would leave the cushion below the reference.',
  'plan.plan.no_se_propone_por_lo': 'Not suggested given what you told us.',
  'plan.plan.no_se_propone_con_un':
    'Not suggested while debt proceedings are under way.',
  'plan.plan.faltan_datos_o_hay_cifras':
    'Information is missing or figures are unconfirmed.',
  'plan.plan.has_marcado_gastos_como_no':
    'You have marked some spending as non-essential.',
  'plan.plan.has_detallado_gastos_que_se':
    'You have detailed spending that could be adjusted.',
  'plan.plan.has_indicado_gastos_anuales_o':
    'You have reported annual expenses or upcoming payments.',
  'plan.plan.el_dinero_disponible_no_llega':
    'Available money does not reach the protection reference.',
  'plan.plan.tus_ingresos_cambian_a_lo': 'Your income changes over the year.',
  'plan.plan.has_indicado_que_no_sigues':
    "You said you don't follow a budget, or only partly.",
  'plan.plan.has_senalado_algun_habito_que':
    'You flagged a habit that happens often.',
  'plan.plan.el_diagnostico_no_ha_encontrado':
    'The assessment found no urgent matters in the areas reviewed.',
  'plan.plan.tienes_margen_mensual_colchon_de':
    'You have a monthly margin, a reference cushion and no urgent matters.',
  'plan.plan.el_hogar': 'The household',
  'plan.plan.tu': 'You',
  'plan.plan.se_basa_en_las_cifras': 'Based on the figures you gave.',
  'plan.plan.mirar_si_procede': 'See whether it applies: {0}',
  'plan.plan.lo_marcas_como_necesario': ' (you mark it as necessary)',
  'plan.plan.al_mes': '{0}: {1} a month{2}.',
  'plan.plan.x': ' {0}',
  'plan.plan.faltan_al_mes': 'You are {0} a month short. {1}{2}',
  'plan.plan.el_efecto_depende_de_que':
    'The effect depends on what is changed: try it in a simulation.',
  'plan.plan.para_que_hace_falta_el': 'What the vehicle is needed for.',
  'plan.plan.cuota_uso_y_gastos_fijos':
    'Payment, use and fixed costs of the vehicle.',
  'plan.plan.el_vehiculo_cuesta_al_mes':
    'The vehicle costs {0} a month. What you would save depends on the alternative, the sale and what is left to pay.',
  'plan.plan.falta_el_coste_completo': 'The full cost is missing.',
  'plan.plan.coste_de_la_alternativa_precio':
    'Cost of the alternative, sale price and amount owed.',
  'plan.plan.tipo_de_interes_nominal_plazo':
    'Nominal interest rate, remaining term and fees of each debt.',
  'plan.plan.si_ya_estan_dentro_del':
    'If they are already within non-essential spending, they are not added to it.',
  'plan.plan.como_mucho_al_mes_no':
    'At most {0} a month: {1}. There is no need to cut it all.',
  'plan.plan.como_mucho_al_mes_no_2':
    'At most {0} a month. Nothing needs to change.',
  'plan.plan.a': ' to {0}',
  'plan.plan.sin_otros_cambios_el_dinero':
    'With no other changes, available money would last {0}{1} months.',
  'plan.plan.y': ' and ',
  'plan.plan.porque': ', because {0}',
  'plan.plan.referencia_meses_de_gastos_esenciales':
    'Reference: {0} months of essential spending and debt payments{1}. It is indicative.',
  'plan.plan.dejar_pasar_un_tiempo_antes':
    'Wait a while before an unplanned purchase.',
  'plan.plan.elegir_un_momento_fijo_para':
    'Choose a fixed time to look at accounts and letters.',
  'plan.plan.pensar_si_quieres_y_puedes':
    'Think about whether you want and are able to mention those purchases or debts at home, with no obligation.',
  'plan.plan.en_las_cifras_compartidas_no':
    'In the shared figures we see nothing urgent to change.',
  'plan.plan.completar_los_datos_que_faltan':
    'Complete the missing information',
  'plan.plan.poder_valorar_las_areas_que':
    'Be able to assess the areas still open.',
  'plan.plan.faltan_datos_para_valorar_algunas':
    'Information is missing to assess some areas. It does not mean there is a problem: completing it is the next step.',
  'plan.plan.primera_etapa': 'First stage: {0}.',
  'plan.plan.con_estos_datos_no_se':
    'Nothing can be suggested yet with this information.',
  'plan.plan.faltan_al_mes_2': 'You are {0} a month short.',
  'plan.simulate.es_una_simulacion_con_las':
    'It is a simulation with the figures given: no result is guaranteed.',
  'plan.simulate.hay_un_importe_que_no': 'One of the amounts is not valid.',
  'plan.simulate.no_sabemos_cuanto_supone_esta':
    "We don't know how much this item represents.",
  'plan.simulate.no_se_puede_recortar_mas':
    "You can't cut more than you spend.",
  'plan.simulate.indica_al_menos_una_cantidad': 'Enter at least one amount.',
  'plan.simulate.no_se_puede_recortar_mas_2':
    "You can't cut more than you spend on {0}.",
  'plan.simulate.su_categoria': 'its category',
  'plan.simulate.ya_esta_dentro_de_indica':
    '{0} is already within {1}: give only one of the two.',
  'plan.simulate.no_sabemos_cuanto_cuesta_hoy':
    "We don't know what housing costs today.",
  'plan.simulate.con_estas_cifras_no_se':
    'Nothing is saved with these figures.',
  'plan.simulate.los_gastos_del_cambio_superan':
    'The costs of the change are more than the available money.',
  'plan.simulate.no_incluye_impuestos_ni_costes':
    'It does not include taxes or buying and selling costs.',
  'plan.simulate.falta_el_coste_completo_del':
    "The vehicle's full cost is missing.",
  'plan.simulate.sin_precio_de_venta_y':
    "Without the sale price and amount owed we don't know whether the payment disappears: both extremes are shown.",
  'plan.simulate.la_venta_no_cubre_la':
    'The sale does not cover the debt: the payment would continue.',
  'plan.simulate.no_incluye_depreciacion_impuestos_de':
    'It does not include depreciation, sale taxes or repairs.',
  'plan.simulate.el_ingreso_es_hipotetico_e':
    'The income is hypothetical and given net; ENCLARO does not calculate taxes or the effect on benefits.',
  'plan.simulate.faltan_datos_para_calcularlo':
    'Information is missing to calculate it.',
  'plan.simulate.con_el_mes_en_negativo':
    'With the month in the red or at the limit there is nothing to set aside from.',
  'plan.simulate.esa_cantidad_supera_lo_que':
    'That amount is more than what is left over in a lower-income month.',
  'plan.simulate.supone_que_no_cambian_ingresos':
    "It assumes income and spending don't change and nothing unexpected happens.",
  'plan.simulate.no_se_conocen_pagos_grandes':
    'No large payments are known to be coming.',
  'plan.simulate.hay_una_simulacion_que_no':
    "One of the simulations can't be calculated.",
  'plan.simulate.estas_opciones_usan_el_mismo':
    'These options use the same money: they are alternatives and are not added together.',
  'plan.simulate.entre_las_dos_cosas_se':
    'Between the two, more is spent than is left over.',
  'plan.types.proteccion': 'Protection',
  'plan.types.estabilizacion': 'Stabilisation',
  'plan.types.recuperacion': 'Recovery',
  'plan.types.consolidacion': 'Consolidation',
  'questionnaire.analysis.tus_cifras': ' (your figures)',
  'questionnaire.analysis.el_hogar': ' (the household)',
  'questionnaire.analysis.los_gastos_y_cuotas_superan':
    'Spending and debt payments are higher than income{0}.',
  'questionnaire.analysis.el_ahorro_mensual_supera_el':
    'Monthly saving is higher than the margin of a usual month{0}.',
  'questionnaire.analysis.queda_saldo_en_pero_no':
    'There is a balance left on “{0}”, but no payment or arrears.',
  'questionnaire.analysis.la_cuota_de_es_mayor':
    'The payment on “{0}” is larger than what is left to pay.',
  'questionnaire.analysis.indicas_que_usas_credito_para':
    'You say you use credit for basics, but report no debt.',
  'questionnaire.analysis.el_gasto_en_alimentacion_es':
    'Food spending is zero.',
  'questionnaire.analysis.tu_aportacion_es_mayor_que':
    'Your contribution is larger than all shared expenses.',
  'questionnaire.analysis.tu_aportacion_a_los_gastos':
    'Your contribution to shared expenses is larger than your income.',
  'questionnaire.analysis.tu_dinero_no_disponible_supera':
    'Your unavailable money is more than the total unavailable.',
  'questionnaire.analysis.tu_dinero_no_disponible_supera_2':
    'Your unavailable money is more than your own money.',
  'questionnaire.analysis.lo_vencido_supera_lo_que':
    'The overdue amount is more than what you say you also owe.',
  'questionnaire.analysis.lo_que_debes_tu_supera':
    'What you owe is more than the total of other debts.',
  'questionnaire.analysis.tu_parte_del_dinero_supera':
    'Your share of the money is more than the household total.',
  'questionnaire.analysis.tu_ahorro_supera_el_ahorro':
    "Your savings are more than the household's savings.",
  'questionnaire.analysis.la_reserva_para_emergencias_supera':
    'The emergency reserve is more than the available money.',
  'questionnaire.analysis.el_dinero_no_disponible_supera':
    'The unavailable money is more than the total.',
  'questionnaire.analysis.el_imprevisto_que_podrias_pagar':
    'The unexpected expense you could pay is more than the money there is.',
  'questionnaire.analysis.las_partes_de_suman_mas':
    'The parts of “{0}” add up to more than the total.',
  'questionnaire.analysis.lo_que_paga_cada_persona':
    'What each person pays of “{0}” is more than the instalment.',
  'questionnaire.analysis.los_gastos_esenciales_superan_tus':
    'Essential spending is more than your personal spending.',
  'questionnaire.analysis.los_gastos_esenciales_superan_los':
    "Essential spending is more than {0}'s personal spending.",
  'questionnaire.analysis.tu_dinero_y_el_de':
    'Your money and the joint accounts are more than the household total.',
  'questionnaire.analysis.la_misma_deuda': 'the same debt',
  'questionnaire.analysis.el_mismo_bien': 'the same asset',
  'questionnaire.analysis.y_tienen_las_mismas_cifras':
    '“{0}” and “{1}” have the same figures: is it {2}?',
  'questionnaire.analysis.el_dinero_disponible_no_alcanza':
    'Available money does not last for the time you say you could manage without income.',
  'questionnaire.calculations.faltan_datos_es_solo_la':
    'Information is missing: this is only the sum of what is known.',
  'questionnaire.calculations.faltan_los_datos': 'The information is missing.',
  'questionnaire.calculations.faltan_datos_para_calcularlo':
    'Information is missing to calculate it.',
  'questionnaire.calculations.se_atribuye_solo_a_quien':
    '“{0}”: attributed only to the respondent, as no other people are involved.',
  'questionnaire.calculations.media_de_tres_meses_no':
    'Three-month average; it is not a stable income.',
  'questionnaire.calculations.no_se_puede_saber_cuanto':
    "We can't know how much will come in.",
  'questionnaire.calculations.no_hay_un_importe_regular':
    'No regular amount has been declared.',
  'questionnaire.calculations.no_hay_tres_meses_completos':
    'There are not three full months.',
  'questionnaire.calculations.no_se_han_dado_los':
    'The last twelve months have not been given.',
  'questionnaire.calculations.no_hay_un_criterio_aprobado':
    'There is no approved criterion for considering an income sustainable.',
  'questionnaire.calculations.no_hay_ingresos_con_los':
    'There is no income to compare with.',
  'questionnaire.calculations.los_gastos_anuales_o_imprevistos':
    'Annual or unexpected expenses are not classified.',
  'questionnaire.calculations.lo_no_disponible_supera_el':
    'The unavailable amount is more than the money declared.',
  'questionnaire.calculations.no_hay_gasto_esencial_que':
    'There is no essential spending to cover.',
  'questionnaire.calculations.sin_ingresos_seguros_no_hay':
    'Without certain income there is no ratio to calculate.',
  'questionnaire.catalog.los_gastos_y_cuotas_superan':
    'spending and debt payments are higher than income',
  'questionnaire.catalog.se_usa_credito_para_pagar':
    'credit is used to pay for basic expenses',
  'questionnaire.catalog.hay_pagos_atrasados': 'some payments are overdue',
  'questionnaire.catalog.no_queda_ahorro_a_final':
    'nothing is left to save at the end of the month',
  'questionnaire.catalog.los_ingresos_cambian_de_un':
    'income changes from one month to the next',
  'questionnaire.catalog.se_espera_que_bajen_los': 'income is expected to fall',
  'questionnaire.catalog.solo_una_persona_del_hogar':
    'only one person in the household has income',
  'questionnaire.catalog.hace_falta_saber_que_parte':
    'we need to know which part belongs to each person',
  'questionnaire.catalog.todavia_no_sabemos_que_bienes':
    "we don't yet know what assets there are",
  'questionnaire.catalog.las_cifras_no_dicen_como':
    "the figures don't say how a fall in income would be withstood",
  'questionnaire.catalog.se_esperan_cambios_en_los':
    'changes in income are expected',
  'questionnaire.catalog.ayuda_a_ver_donde_hay':
    'it helps to see where there is room without touching what is necessary',
  'questionnaire.catalog.bares_restaurantes_y_salidas':
    'Bars, restaurants and going out',
  'questionnaire.catalog.comida_a_domicilio': 'Food delivery',
  'questionnaire.catalog.ropa_accesorios_y_lujo':
    'Clothes, accessories and luxury',
  'questionnaire.catalog.electronica': 'Electronics',
  'questionnaire.catalog.vacaciones': 'Holidays',
  'questionnaire.catalog.hay_gasto_en_ocio': 'There is leisure spending',
  'questionnaire.catalog.del_ocio_cuanto_es_en':
    'Of your leisure spending, how much is bars, restaurants and going out?',
  'questionnaire.catalog.del_ocio_bares_restaurantes_y':
    'Of leisure: bars, restaurants and going out',
  'questionnaire.catalog.es_parte_de_lo_ya':
    'It is part of what you already gave: it is not added again.',
  'questionnaire.catalog.detalle_del_ocio': 'Leisure detail.',
  'questionnaire.catalog.el_ocio_se_lee_en': 'Leisure is read as a whole.',
  'questionnaire.catalog.hay_gasto_en_salidas':
    'There is spending on going out',
  'questionnaire.catalog.cuantas_salidas_son_al_mes':
    'Roughly how many times a month do you go out?',
  'questionnaire.catalog.salidas_al_mes': 'Outings per month',
  'questionnaire.catalog.permite_calcular_lo_que_supone':
    'Makes it possible to work out what one outing less means.',
  'questionnaire.catalog.no_se_calculara_el_efecto':
    "The effect of going out less won't be calculated.",
  'questionnaire.catalog.hay_gasto_en_alimentacion': 'There is food spending',
  'questionnaire.catalog.de_la_alimentacion_cuanto_es':
    'Of your food spending, how much is food delivery?',
  'questionnaire.catalog.de_la_alimentacion_comida_a': 'Of food: delivery',
  'questionnaire.catalog.separa_la_comida_basica_de':
    'Separates basic food from delivery.',
  'questionnaire.catalog.la_alimentacion_se_lee_en': 'Food is read as a whole.',
  'questionnaire.catalog.hay_comida_a_domicilio': 'There is food delivery',
  'questionnaire.catalog.cuantos_pedidos_son_al_mes':
    'Roughly how many orders do you place a month?',
  'questionnaire.catalog.pedidos_al_mes': 'Orders per month',
  'questionnaire.catalog.permite_calcular_lo_que_supone_2':
    'Makes it possible to work out what one order less means.',
  'questionnaire.catalog.no_se_calculara_el_efecto_2':
    "The effect of ordering less won't be calculated.",
  'questionnaire.catalog.hay_otros_gastos': 'There are other expenses',
  'questionnaire.catalog.de_otros_gastos_cuanto_es':
    'Of “other expenses”, how much is clothes, accessories or luxury items?',
  'questionnaire.catalog.de_otros_gastos_ropa_accesorios':
    'Of “other expenses”: clothes, accessories and luxury',
  'questionnaire.catalog.detalle_de_otros_gastos': 'Other expenses detail.',
  'questionnaire.catalog.los_otros_gastos_se_leen':
    'Other expenses are read as a whole.',
  'questionnaire.catalog.de_otros_gastos_cuanto_es_2':
    'Of “other expenses”, how much is electronics?',
  'questionnaire.catalog.de_otros_gastos_electronica':
    'Of “other expenses”: electronics',
  'questionnaire.catalog.hay_gastos_anuales': 'There are annual expenses',
  'questionnaire.catalog.de_los_gastos_anuales_cuanto':
    'Of your annual expenses, how much is holidays?',
  'questionnaire.catalog.de_los_gastos_anuales_vacaciones':
    'Of annual expenses: holidays',
  'questionnaire.catalog.separa_las_vacaciones_de_seguros':
    'Separates holidays from insurance and taxes.',
  'questionnaire.catalog.los_gastos_anuales_se_leen':
    'Annual expenses are read as a whole.',
  'questionnaire.catalog.hay_compras_o_vacaciones_detalladas':
    'There are detailed purchases or holidays',
  'questionnaire.catalog.ninguno': 'None',
  'questionnaire.catalog.alguno_esta_ya_comprometido':
    'Is any of them already committed?',
  'questionnaire.catalog.ya_comprometido': 'Already committed',
  'questionnaire.catalog.una_reserva_pagada_una_compra':
    'A paid booking, a purchase in instalments or a minimum term.',
  'questionnaire.catalog.lo_comprometido_no_se_puede':
    "What is committed can't be cut now.",
  'questionnaire.catalog.se_tratara_como_no_comprometido':
    'It will be treated as not committed.',
  'questionnaire.catalog.hay_algun_gasto_detallado':
    'Some spending is detailed',
  'questionnaire.catalog.cuales_quieres_mantener_como_estan':
    'Which do you want to keep as they are?',
  'questionnaire.catalog.quiero_mantener': 'I want to keep',
  'questionnaire.catalog.no_se_propone_recortar_lo':
    'No cut is suggested for affordable things you value.',
  'questionnaire.catalog.no_se_conoceran_tus_preferencias':
    "Your preferences won't be known.",
  'questionnaire.catalog.en_casa_cuanto_gastais_en':
    'At home, how much do you spend on housing, utilities and food?',
  'questionnaire.catalog.cuanto_gastas_en_vivienda_suministros':
    'How much do you spend on housing, utilities and food?',
  'questionnaire.catalog.en_casa_cuanto_gastais_en_2':
    'At home, how much do you spend on transport, health, education and care?',
  'questionnaire.catalog.cuanto_gastas_en_transporte_salud':
    'How much do you spend on transport, health, education and care?',
  'questionnaire.catalog.en_casa_cuanto_gastais_en_3':
    'At home, how much do you spend on other things?',
  'questionnaire.catalog.cuanto_gastas_en_otros_conceptos':
    'How much do you spend on other things?',
  'questionnaire.catalog.cuanto_cobraste_en_los_tres':
    'How much did you receive in the last three months?',
  'questionnaire.catalog.cuanto_cobro_x_en_los':
    'How much did {x} receive in the last three months?',
  'questionnaire.catalog.saldo_y_cuota_de': 'Balance and payment for: {0}',
  'questionnaire.catalog.cuantas_deudas_de_cada_tipo':
    'How many debts of each type are there?',
  'questionnaire.catalog.importe_neto_despues_de_impuestos':
    'Net amount, after tax. A month without pay is 0.',
  'questionnaire.catalog.nunca': 'Never',
  'questionnaire.catalog.casi_siempre': 'Almost always',
  'questionnaire.catalog.menos_de_un_mes': 'Less than a month',
  'questionnaire.catalog.entre_uno_y_tres_meses':
    'Between one and three months',
  'questionnaire.catalog.entre_tres_y_seis_meses':
    'Between three and six months',
  'questionnaire.catalog.mas_de_seis_meses': 'More than six months',
  'questionnaire.catalog.hipoteca': 'Mortgage',
  'questionnaire.catalog.prestamo_personal': 'Personal loan',
  'questionnaire.catalog.tarjeta_de_credito': 'Credit card',
  'questionnaire.catalog.compra_a_plazos': 'Purchase in instalments',
  'questionnaire.catalog.prestamo_de_familiares_o_conocidos':
    'Loan from family or friends',
  'questionnaire.catalog.otra_deuda': 'Other debt',
  'questionnaire.catalog.vivienda_habitual': 'Main home',
  'questionnaire.catalog.otros_inmuebles': 'Other property',
  'questionnaire.catalog.vehiculos': 'Vehicles',
  'questionnaire.catalog.depositos_a_plazo': 'Term deposits',
  'questionnaire.catalog.acciones_y_fondos': 'Shares and funds',
  'questionnaire.catalog.criptomonedas': 'Cryptocurrencies',
  'questionnaire.catalog.otros_bienes_de_valor': 'Other valuables',
  'questionnaire.catalog.vivienda_alquiler_o_comunidad_sin':
    'housing (rent or service charges, without the mortgage)',
  'questionnaire.catalog.suministros_luz_agua_gas_internet':
    'utilities (electricity, water, gas, internet and mobile)',
  'questionnaire.catalog.alimentacion': 'food',
  'questionnaire.catalog.educacion': 'education',
  'questionnaire.catalog.cuidado_de_personas_dependientes':
    'care of dependants',
  'questionnaire.catalog.otros_gastos_que_no_hayan':
    'other expenses not yet mentioned',
  'questionnaire.catalog.no_incluyas_cuotas_de_deudas':
    "Don't include debt payments or purchases in instalments.",
  'questionnaire.catalog.de_lo_compartido_pon_solo':
    'For shared costs, enter only your part. {0}',
  'questionnaire.catalog.solo_lo_que_pagais_en':
    'Only what you pay jointly. {0}',
  'questionnaire.catalog.si_no_hay_un_gasto':
    'If there is no such expense, enter 0. {0}',
  'questionnaire.catalog.vivienda_alquiler_o_comunidad_sin_2':
    'Housing (rent or service charges, without the mortgage)',
  'questionnaire.catalog.suministros_luz_agua_gas_internet_2':
    'Utilities (electricity, water, gas, internet and mobile)',
  'questionnaire.catalog.alimentacion_2': 'Food',
  'questionnaire.catalog.transporte': 'Transport',
  'questionnaire.catalog.salud': 'Health',
  'questionnaire.catalog.educacion_2': 'Education',
  'questionnaire.catalog.cuidado_de_personas_dependientes_2':
    'Care of dependants',
  'questionnaire.catalog.suscripciones': 'Subscriptions',
  'questionnaire.catalog.ocio': 'Leisure',
  'questionnaire.catalog.otros_gastos_que_no_hayan_2':
    'Other expenses not yet mentioned',
  'questionnaire.catalog.cuanto_gasta_el_hogar_en':
    'How much does the household spend jointly on {0}?',
  'questionnaire.catalog.cuanto_pagas_tu_en': 'How much do you pay for {0}?',
  'questionnaire.catalog.hay_al_menos_una_persona':
    'There is at least one dependant',
  'questionnaire.catalog.parte_del_gasto_mensual_y':
    'Part of monthly spending and of the available margin.',
  'questionnaire.catalog.el_gasto_total_queda_incompleto':
    'Total spending is incomplete and the margin may look larger.',
  'questionnaire.catalog.hay_otras_personas_en_casa':
    'There are other people at home or in the household, or it is housing, a mortgage or a personal loan',
  'questionnaire.catalog.de': "{0}'s",
  'questionnaire.catalog.en_el_hogar': '{0}, within the household',
  'questionnaire.catalog.con_alguien_de_fuera': '{0}, with someone outside',
  'questionnaire.catalog.solo': 'Only {0}',
  'questionnaire.catalog.con_otra_persona': '{0} with another person',
  'questionnaire.catalog.la_pago_yo': 'I pay it',
  'questionnaire.catalog.la_paga': '{0} pays it',
  'questionnaire.catalog.entre_varias_personas_del_hogar':
    'Several people in the household',
  'questionnaire.catalog.a_medias_con_alguien_de': 'Half with someone outside',
  'questionnaire.catalog.la_pagamos_entre_varias_personas':
    'Several of us pay it',
  'questionnaire.catalog.la_paga_otra_persona': 'Someone else pays it',
  'questionnaire.catalog.te_corresponde': 'is yours',
  'questionnaire.catalog.corresponde_a': 'belongs to {0}',
  'questionnaire.catalog.compartido_por_cada_persona_adulta':
    'Shared; for each adult',
  'questionnaire.catalog.esa_parte_queda_sin_atribuir':
    'That part is left unattributed; it is not split.',
  'questionnaire.catalog.como_quieres_decir_que_parte':
    'How do you want to say what share {0} of: {1}?',
  'questionnaire.catalog.no_se_hace_ningun_reparto':
    'No split is made automatically.',
  'questionnaire.catalog.en_porcentaje': 'As a percentage',
  'questionnaire.catalog.en_euros': 'In euros',
  'questionnaire.catalog.parte_economica_de_cada_persona':
    "Each person's financial share.",
  'questionnaire.catalog.se_conoce_en_porcentaje': 'Known as a percentage',
  'questionnaire.catalog.que_porcentaje_de': 'What percentage {0} of: {1}?',
  'questionnaire.catalog.se_conoce_en_euros': 'Known in euros',
  'questionnaire.catalog.cuantos_euros_de': 'How many euros {0} of: {1}?',
  'questionnaire.catalog.modos_hogar_y_combinado':
    'Household and combined modes',
  'questionnaire.catalog.contando_contigo_cuantas_personas_adultas':
    'Including you, how many adults live at home?',
  'questionnaire.catalog.cuantas_personas_adultas_hay_en':
    'How many adults live at home?',
  'questionnaire.catalog.no_hacen_falta_nombres': 'No names needed.',
  'questionnaire.catalog.define_los_miembros_del_hogar':
    'Defines the household members.',
  'questionnaire.catalog.solo_se_preguntara_por_una':
    'Only one person will be asked about and the household will be incomplete.',
  'questionnaire.catalog.modo_personal_o_una_sola':
    'Personal mode, or a single adult',
  'questionnaire.catalog.con_quien_vives': 'Who do you live with?',
  'questionnaire.catalog.sin_nadie_mas': 'Nobody else',
  'questionnaire.catalog.con_mi_pareja': 'With my partner',
  'questionnaire.catalog.con_mi_familia': 'With my family',
  'questionnaire.catalog.en_un_piso_compartido': 'In a shared flat',
  'questionnaire.catalog.determina_si_puede_haber_gastos':
    'Determines whether there can be shared expenses or debts.',
  'questionnaire.catalog.no_se_preguntara_por_lo':
    "Shared items won't be asked about in personal mode.",
  'questionnaire.catalog.cuantas_personas_dependen_del_dinero':
    "How many people depend on the household's money?",
  'questionnaire.catalog.cuantas_personas_dependen_de_tu':
    'How many people depend on your money?',
  'questionnaire.catalog.por_ejemplo_hijas_hijos_o':
    'For example, children or elderly relatives. If none, enter 0.',
  'questionnaire.catalog.obligaciones_que_no_se_pueden':
    "Obligations that can't easily be reduced.",
  'questionnaire.catalog.no_se_preguntara_por_los':
    "Care costs won't be asked about.",
  'questionnaire.catalog.hay_personas_que_dependen_economicamente':
    'people depend on you financially',
  'questionnaire.catalog.que_gastos_hay_por_esas':
    'What expenses are there for those people?',
  'questionnaire.catalog.cuidado_infantil': 'Childcare',
  'questionnaire.catalog.estudios': 'Studies',
  'questionnaire.catalog.atencion_a_mayores_o_personas':
    'Care for elderly or disabled people',
  'questionnaire.catalog.pension_o_manutencion_que_se': 'Maintenance paid',
  'questionnaire.catalog.ninguna_de_estas': 'None of these',
  'questionnaire.catalog.identifica_obligaciones_fijas':
    'Identifies fixed obligations.',
  'questionnaire.catalog.las_obligaciones_familiares_quedan_sin':
    'Family obligations remain unidentified.',
  'questionnaire.catalog.vamos_a_comparar_tus_cifras':
    "we are going to compare your figures with the household's",
  'questionnaire.catalog.no_vive_sin_nadie_mas':
    "You don't live alone, or the household has two or more adults",
  'questionnaire.catalog.como_organizais_el_dinero_en':
    'How do you organise money at home?',
  'questionnaire.catalog.todo_en_comun': 'Everything shared',
  'questionnaire.catalog.una_parte_en_comun_y': 'Part shared and part separate',
  'questionnaire.catalog.cada_cual_lo_suyo': 'Each their own',
  'questionnaire.catalog.distingue_finanzas_individuales_y_compartidas':
    'Distinguishes individual and shared finances.',
  'questionnaire.catalog.no_se_sabra_cuanto_depende':
    "We won't know how much each person depends on the others.",
  'questionnaire.catalog.hay_gastos_o_deudas_a':
    'Are there expenses or debts in the name of several people?',
  'questionnaire.catalog.por_ejemplo_el_alquiler_o':
    'For example, rent or a loan signed by several people.',
  'questionnaire.catalog.responsabilidad_compartida_ante_terceros':
    'Shared liability towards third parties.',
  'questionnaire.catalog.no_se_podra_valorar_la':
    "Shared liability can't be assessed.",
  'questionnaire.catalog.cual_es_tu_situacion_laboral':
    'What is your employment status?',
  'questionnaire.catalog.cual_es_la_situacion_laboral':
    "What is {x}'s employment status?",
  'questionnaire.catalog.contrato_indefinido': 'Permanent contract',
  'questionnaire.catalog.contrato_temporal': 'Temporary contract',
  'questionnaire.catalog.trabajo_por_cuenta_propia': 'Self-employed',
  'questionnaire.catalog.en_desempleo': 'Unemployed',
  'questionnaire.catalog.jubilacion': 'Retired',
  'questionnaire.catalog.otra': 'Other',
  'questionnaire.catalog.estabilidad_de_los_ingresos': 'Income stability.',
  'questionnaire.catalog.no_se_podra_valorar_la_2':
    "Job stability can't be assessed.",
  'questionnaire.catalog.tienes_ingresos': 'Do you have income?',
  'questionnaire.catalog.tiene_ingresos_x': 'Does {x} have income?',
  'questionnaire.catalog.no_incluyas_transferencias_entre_miembros':
    "Don't include transfers between household members.",
  'questionnaire.catalog.base_de_cualquier_comparacion':
    'The basis of any comparison.',
  'questionnaire.catalog.no_se_pueden_comparar_ingresos':
    "Income and spending can't be compared.",
  'questionnaire.catalog.la_persona_tiene_ingresos': 'The person has income',
  'questionnaire.catalog.de_donde_vienen_tus_ingresos':
    'Where does your income come from?',
  'questionnaire.catalog.de_donde_vienen_los_ingresos':
    "Where does {x}'s income come from?",
  'questionnaire.catalog.nomina': 'Salary',
  'questionnaire.catalog.negocio_o_actividad_propia':
    'Own business or activity',
  'questionnaire.catalog.pension': 'Pension',
  'questionnaire.catalog.prestaciones_o_ayudas': 'Benefits or support',
  'questionnaire.catalog.alquileres': 'Rental income',
  'questionnaire.catalog.otra_fuente': 'Another source',
  'questionnaire.catalog.concentracion_de_ingresos': 'Income concentration.',
  'questionnaire.catalog.no_se_podra_valorar_la_3':
    "Dependence on a single source can't be assessed.",
  'questionnaire.catalog.cobras_una_cantidad_parecida_cada':
    'Do you receive a similar amount each month?',
  'questionnaire.catalog.cobra_x_una_cantidad_parecida':
    'Does {x} receive a similar amount each month?',
  'questionnaire.catalog.si_es_parecida': 'Yes, it is similar',
  'questionnaire.catalog.no_cambia_bastante': 'No, it changes quite a lot',
  'questionnaire.catalog.decide_si_basta_un_importe':
    'Decides whether one amount is enough or the history is needed.',
  'questionnaire.catalog.no_se_preguntan_importes_y':
    'No amounts are asked and income stays unknown.',
  'questionnaire.catalog.ingresos_regulares': 'Regular income',
  'questionnaire.catalog.cuales_son_tus_ingresos_netos':
    'What is your net income?',
  'questionnaire.catalog.cuales_son_los_ingresos_netos':
    "What is {x}'s net income?",
  'questionnaire.catalog.el_ingreso_principal_tal_como':
    'The main income, as it reaches the account.',
  'questionnaire.catalog.ingreso_mensual_neto': 'Net monthly income.',
  'questionnaire.catalog.el_mes_pasado': 'Last month',
  'questionnaire.catalog.hace_dos_meses': 'Two months ago',
  'questionnaire.catalog.hace_tres_meses': 'Three months ago',
  'questionnaire.catalog.ingresos_irregulares': 'Irregular income',
  'questionnaire.catalog.cobro': 'did {0} receive',
  'questionnaire.catalog.el_mes_pasado_2': 'last month',
  'questionnaire.catalog.hace_dos_meses_2': 'two months ago',
  'questionnaire.catalog.hace_tres_meses_2': 'three months ago',
  'questionnaire.catalog.cuanto': 'How much {0} {1}?',
  'questionnaire.catalog.variabilidad_de_los_ingresos': 'Income variability.',
  'questionnaire.catalog.el_ingreso_irregular_queda_incompleto':
    'Irregular income stays incomplete.',
  'questionnaire.catalog.cuanto_ingresaste_en_los_ultimos':
    'How much did you earn in the last twelve months?',
  'questionnaire.catalog.cuanto_ingreso_x_en_los':
    'How much did {x} earn in the last twelve months?',
  'questionnaire.catalog.sirve_para_ver_si_los':
    'Helps to see whether the last three months are representative.',
  'questionnaire.catalog.contexto_historico_de_los_ingresos':
    'Historical context for irregular income.',
  'questionnaire.catalog.solo_se_conoceran_los_tres':
    'Only the last three months will be known.',
  'questionnaire.catalog.tienes_algun_otro_ingreso':
    'Do you have any other income?',
  'questionnaire.catalog.tiene_x_algun_otro_ingreso':
    'Does {x} have any other income?',
  'questionnaire.catalog.solo_lo_que_falte_por':
    'Only what is still left to count: extra payments, rent or support.',
  'questionnaire.catalog.ingresos_adicionales': 'Additional income.',
  'questionnaire.catalog.se_considera_solo_el_ingreso':
    'Only the main income is considered.',
  'questionnaire.catalog.como_valoras_la_estabilidad_de':
    'How stable do you consider your income?',
  'questionnaire.catalog.como_valoras_la_estabilidad_de_2':
    "How stable do you consider {x}'s income?",
  'questionnaire.catalog.estables': 'Stable',
  'questionnaire.catalog.con_cierta_incertidumbre': 'Somewhat uncertain',
  'questionnaire.catalog.poco_estables': 'Not very stable',
  'questionnaire.catalog.riesgo_percibido_de_perder_ingresos':
    'Perceived risk of losing income.',
  'questionnaire.catalog.no_se_conocera_la_estabilidad':
    "Perceived stability won't be known.",
  'questionnaire.catalog.esperas_que_cambien_tus_ingresos':
    'Do you expect your income to change?',
  'questionnaire.catalog.se_esperan_cambios_en_los_2':
    "Are changes expected in {x}'s income?",
  'questionnaire.catalog.van_a_subir': 'It will go up',
  'questionnaire.catalog.van_a_bajar': 'It will go down',
  'questionnaire.catalog.sin_cambios': 'No changes',
  'questionnaire.catalog.cambios_previstos': 'Expected changes.',
  'questionnaire.catalog.no_se_tendran_en_cuenta':
    "Future changes won't be taken into account.",
  'questionnaire.catalog.se_espera_que_los_ingresos':
    'Income is expected to rise or fall',
  'questionnaire.catalog.desde_que_mes': 'From which month?',
  'questionnaire.catalog.momento_del_cambio': 'When the change happens.',
  'questionnaire.catalog.no_se_sabra_cuando_ocurre':
    "We won't know when it happens.",
  'questionnaire.catalog.cuanto_esperas_cobrar_despues_del':
    'How much do you expect to receive after the change?',
  'questionnaire.catalog.cuanto_se_espera_que_cobre':
    'How much is {x} expected to receive after the change?',
  'questionnaire.catalog.importe_neto_despues_de_impuestos_2':
    'Net amount, after tax.',
  'questionnaire.catalog.ingreso_esperado_distinto_del_actual':
    'Expected income, different from the current one.',
  'questionnaire.catalog.no_habra_una_cifra_de':
    'There will be no expected income figure.',
  'questionnaire.catalog.modos_hogar_y_combinado_por':
    'Household and combined modes, for each dependant',
  'questionnaire.catalog.aporta_algun_dinero_en_casa':
    'Does {0} bring in any money at home?',
  'questionnaire.catalog.por_ejemplo_una_pension': 'For example, a pension.',
  'questionnaire.catalog.ingresos_del_hogar': 'Household income.',
  'questionnaire.catalog.no_se_suma_ningun_ingreso':
    'No income from this person is added.',
  'questionnaire.catalog.anuales_o_imprevistos_seguros_impuestos':
    'Annual or unexpected (insurance, taxes, holidays…)',
  'questionnaire.catalog.seguros': 'Insurance',
  'questionnaire.catalog.impuestos': 'Taxes',
  'questionnaire.catalog.reparaciones': 'Repairs',
  'questionnaire.catalog.otros_gastos_no_mensuales':
    'Other non-monthly expenses',
  'questionnaire.catalog.cuanto_paga_el_hogar_en':
    'How much does the household pay in annual or unexpected expenses?',
  'questionnaire.catalog.cuanto_pagas_en_gastos_anuales':
    'How much do you pay in annual or unexpected expenses?',
  'questionnaire.catalog.seguros_impuestos_reparaciones_o_vacaciones':
    'Insurance, taxes, repairs or holidays. {0}',
  'questionnaire.catalog.gastos_que_suelen_olvidarse_en':
    'Expenses often forgotten in the monthly budget.',
  'questionnaire.catalog.el_gasto_real_puede_ser':
    'Actual spending may be higher than declared.',
  'questionnaire.catalog.cuales_de_estos_gastos_son':
    'Which of these expenses are essential?',
  'questionnaire.catalog.lo_decides_tu': 'You decide.',
  'questionnaire.catalog.separa_gasto_esencial_del_resto':
    'Separates essential spending from the rest.',
  'questionnaire.catalog.no_se_calcula_la_cobertura':
    'Essential spending cover is not calculated.',
  'questionnaire.catalog.hogar_o_combinado_con_dos':
    'Household or combined with two or more adults',
  'questionnaire.catalog.cuanto_gastas_al_mes_en':
    'How much do you spend a month on things that are only yours?',
  'questionnaire.catalog.cuanto_gasta_x_en_cosas':
    'How much does {x} spend a month on things that are only theirs?',
  'questionnaire.catalog.lo_que_no_sea_gasto':
    'Anything that is not a joint expense. {0}',
  'questionnaire.catalog.separa_lo_personal_de_lo':
    'Separates personal from shared.',
  'questionnaire.catalog.el_gasto_del_hogar_queda':
    'Household spending stays incomplete.',
  'questionnaire.catalog.de_tus_gastos_personales_cuanto':
    'Of your personal expenses, how much is essential?',
  'questionnaire.catalog.de_los_gastos_de_x':
    "Of {x}'s expenses, how much is essential?",
  'questionnaire.catalog.combinado_con_dos_o_mas':
    'Combined with two or more adults',
  'questionnaire.catalog.cuanto_aportas_tu_a_los':
    'How much do you contribute to shared expenses?',
  'questionnaire.catalog.el_importe_que_aportas_realmente':
    'The amount you actually contribute, without debt payments: those go separately.',
  'questionnaire.catalog.gasto_individual_sin_suponer_un':
    'Individual spending without assuming a split.',
  'questionnaire.catalog.no_se_puede_calcular_tu':
    "Your individual spending can't be calculated.",
  'questionnaire.catalog.que_deudas_pendientes_hay_en':
    'What outstanding debts are there in the household?',
  'questionnaire.catalog.que_deudas_pendientes_tienes':
    'What outstanding debts do you have?',
  'questionnaire.catalog.cuenta_tambien_lo_que_debas':
    'Include what you owe family and purchases in instalments.',
  'questionnaire.catalog.ninguna': 'None',
  'questionnaire.catalog.obligaciones_de_pago': 'Payment obligations.',
  'questionnaire.catalog.las_deudas_quedan_sin_conocer':
    'Debts stay unknown; it is not assumed there are none.',
  'questionnaire.catalog.se_ha_marcado': 'You selected “{0}”',
  'questionnaire.catalog.cuantas_deudas_de_este_tipo':
    'How many debts of this type are there: {0}?',
  'questionnaire.catalog.distingue_deudas_individuales_y_compartidas':
    'Distinguishes individual and shared debts.',
  'questionnaire.catalog.se_preguntara_por_una_sola':
    'Only one will be asked about.',
  'questionnaire.catalog.importe_pendiente': 'Amount outstanding',
  'questionnaire.catalog.cual_es_el_importe_pendiente':
    'What is the amount outstanding on: {0}?',
  'questionnaire.catalog.pasivo_pendiente': 'Outstanding liability.',
  'questionnaire.catalog.el_endeudamiento_total_queda_incompleto':
    'Total debt stays incomplete.',
  'questionnaire.catalog.cuota_completa_0_si_ahora':
    'Full payment (0 if nothing is paid now)',
  'questionnaire.catalog.cual_es_la_cuota_de': 'What is the payment on: {0}?',
  'questionnaire.catalog.la_cuota_entera_si_ahora':
    'The whole instalment. If nothing is paid now, enter 0.',
  'questionnaire.catalog.carga_mensual_de_la_deuda': 'Monthly debt burden.',
  'questionnaire.catalog.no_se_conocera_la_carga':
    "The monthly debt burden won't be known.",
  'questionnaire.catalog.tae_el_coste_anual': 'APR (TAE), the annual cost',
  'questionnaire.catalog.hay_deudas_y_el_interes':
    'there are debts and the interest changes what they cost',
  'questionnaire.catalog.que_interes_tae_tiene':
    'What interest rate (APR/TAE) does it have: {0}?',
  'questionnaire.catalog.la_tae_indica_el_coste':
    'The APR (TAE) shows the annual cost. It is in the contract or statement.',
  'questionnaire.catalog.coste_del_credito': 'Cost of credit.',
  'questionnaire.catalog.no_se_podra_valorar_lo':
    "How expensive the debt is can't be assessed.",
  'questionnaire.catalog.a_nombre_de_quien_esta': 'Whose name the debt is in',
  'questionnaire.catalog.a_nombre_de_quien_esta_2':
    'Whose name is this debt in: {0}?',
  'questionnaire.catalog.quien_tiene_que_responder_si':
    'Who has to answer for it if it is not paid.',
  'questionnaire.catalog.tuya': 'Yours',
  'questionnaire.catalog.compartida': 'Shared',
  'questionnaire.catalog.responsabilidad_legal': 'Legal liability.',
  'questionnaire.catalog.no_se_asigna_a_nadie':
    'It is not assigned to anyone or split.',
  'questionnaire.catalog.quien_responde_en_casa': 'Who is liable at home',
  'questionnaire.catalog.hogar_con_varias_personas_adultas':
    'Household with several adults and a debt shared with someone outside, or among three or more',
  'questionnaire.catalog.que_personas_del_hogar_responden':
    'Which people in the household are liable for: {0}?',
  'questionnaire.catalog.tu': 'You',
  'questionnaire.catalog.responsabilidad_legal_de_cada_persona':
    "Each person's legal liability.",
  'questionnaire.catalog.no_se_sabra_a_quien':
    "We won't know who can be held to it.",
  'questionnaire.catalog.quien_paga_la_cuota': 'Who pays the instalment',
  'questionnaire.catalog.quien_paga_habitualmente_la_cuota':
    'Who usually pays the instalment on: {0}?',
  'questionnaire.catalog.puede_ser_otra_persona_distinta':
    'It may be a different person.',
  'questionnaire.catalog.carga_mensual_de_cada_persona':
    "Each person's monthly burden.",
  'questionnaire.catalog.no_se_sabra_quien_soporta':
    "We won't know who bears the payment.",
  'questionnaire.catalog.la_cuota_se_paga_entre':
    'Several people pay the instalment (personal or combined)',
  'questionnaire.catalog.cuanto_pagas_tu_de_esa':
    'How much of that instalment do you pay a month?',
  'questionnaire.catalog.no_se_presupone_un_reparto':
    'An equal split is not assumed.',
  'questionnaire.catalog.tu_carga_individual': 'Your individual burden.',
  'questionnaire.catalog.tu_carga_de_deuda_queda':
    'Your debt burden stays incomplete.',
  'questionnaire.catalog.como_pagas_la_tarjeta': 'How you pay the card',
  'questionnaire.catalog.la_deuda_es_una_tarjeta': 'The debt is a credit card',
  'questionnaire.catalog.como_pagas_normalmente_esta_tarjeta':
    'How do you usually pay this card?',
  'questionnaire.catalog.todo_el_saldo_cada_mes':
    'The whole balance every month',
  'questionnaire.catalog.una_parte': 'Part of it',
  'questionnaire.catalog.solo_el_minimo': 'Only the minimum',
  'questionnaire.catalog.deuda_revolvente': 'Revolving debt.',
  'questionnaire.catalog.no_se_sabra_si_la':
    "We won't know whether the card generates interest.",
  'questionnaire.catalog.hay_algun_pago_atrasado': 'Is any payment overdue?',
  'questionnaire.catalog.hay_algun_pago_atrasado_en':
    'Is any payment overdue on: {0}?',
  'questionnaire.catalog.impagos': 'Missed payments.',
  'questionnaire.catalog.no_se_podra_saber_si':
    "We can't know whether there are missed payments.",
  'questionnaire.catalog.la_cuota_se_paga_entre_2':
    'Several people pay the instalment; in household and combined, for each other adult',
  'questionnaire.catalog.cuanto_paga_al_mes_de':
    'How much does {0} pay a month of: {1}?',
  'questionnaire.catalog.carga_de_cada_persona': "Each person's burden.",
  'questionnaire.catalog.la_cuota_que_asume_el':
    'The instalment the household takes on stays incomplete.',
  'questionnaire.catalog.tienes_otros_importes_pendientes_como':
    'Do you have other amounts outstanding, such as taxes or bills?',
  'questionnaire.catalog.lo_que_falte_por_contar':
    'Anything not yet counted, overdue or not. If there is nothing else, enter 0.',
  'questionnaire.catalog.pasivo_no_financiero': 'Non-financial liability.',
  'questionnaire.catalog.puede_haber_obligaciones_sin_contar':
    'There may be obligations not counted.',
  'questionnaire.catalog.combinado_con_varias_personas_adultas':
    'Combined with several adults and there are other debts',
  'questionnaire.catalog.de_eso_cuanto_debes_tu':
    'Of that, how much do you owe?',
  'questionnaire.catalog.pasivo_individual': 'Individual liability.',
  'questionnaire.catalog.tu_patrimonio_neto_queda_incompleto':
    'Your net worth stays incomplete.',
  'questionnaire.catalog.hay_en_casa_algun_impuesto':
    'Is there any tax or bill at home overdue and unpaid?',
  'questionnaire.catalog.tienes_algun_impuesto_o_recibo':
    'Do you have any tax or bill overdue and unpaid?',
  'questionnaire.catalog.uno_cuyo_plazo_ya_ha':
    'One whose deadline has passed. Debts already given go separately.',
  'questionnaire.catalog.distingue_lo_atrasado_de_lo':
    'Distinguishes what is overdue from what is pending.',
  'questionnaire.catalog.no_se_sabra_si_hay':
    "We won't know whether there are overdue payments.",
  'questionnaire.catalog.hay_algun_impuesto_o_recibo':
    'Some tax or bill is overdue',
  'questionnaire.catalog.cuanto_suma_lo_vencido':
    'How much is overdue in total?',
  'questionnaire.catalog.es_parte_de_lo_que':
    'It is part of what you also owe: it is not added again.',
  'questionnaire.catalog.importe_atrasado': 'Amount overdue.',
  'questionnaire.catalog.no_se_conocera_cuanto_esta':
    "How much is overdue won't be known.",
  'questionnaire.catalog.recurres_al_credito_para_pagar':
    'Do you use credit to pay for basic expenses, such as food or bills?',
  'questionnaire.catalog.alguna_vez': 'Occasionally',
  'questionnaire.catalog.varias_veces_al_ano': 'Several times a year',
  'questionnaire.catalog.casi_todos_los_meses': 'Almost every month',
  'questionnaire.catalog.senal_de_que_el_presupuesto':
    'A sign that the budget is not enough.',
  'questionnaire.catalog.no_se_detectara_el_uso':
    "The use of credit for basics won't be detected.",
  'questionnaire.catalog.usa_credito_para_gastos_basicos':
    'Uses credit for basic expenses',
  'questionnaire.catalog.el_mes_que_pasa_cuanto':
    'In a month when it happens, how much do you pay this way?',
  'questionnaire.catalog.tamano_del_descuadre': 'Size of the gap.',
  'questionnaire.catalog.no_se_conocera_cuanto_falta':
    "How much is missing won't be known.",
  'questionnaire.catalog.cual_suele_ser_el_motivo':
    'What is usually the reason money runs short?',
  'questionnaire.catalog.los_ingresos_no_alcanzan': 'Income is not enough',
  'questionnaire.catalog.los_ingresos_cambian': 'Income varies',
  'questionnaire.catalog.gastos_imprevistos': 'Unexpected expenses',
  'questionnaire.catalog.las_fechas_de_cobro_y':
    "Pay and due dates don't match",
  'questionnaire.catalog.gasto_mas_de_lo_previsto': 'I spend more than planned',
  'questionnaire.catalog.origen_del_descuadre': 'Origin of the gap.',
  'questionnaire.catalog.no_se_conocera_la_causa': "The cause won't be known.",
  'questionnaire.catalog.entre_todos_cuanto_dinero_hay':
    'Between all of you, how much money is there in accounts and cash?',
  'questionnaire.catalog.cuanto_dinero_tienes_en_cuentas':
    'How much money do you have in accounts and cash?',
  'questionnaire.catalog.sin_contar_depositos_a_plazo':
    'Not counting term deposits or investments.',
  'questionnaire.catalog.liquidez_inmediata': 'Immediate liquidity.',
  'questionnaire.catalog.no_se_podra_valorar_la_4':
    "Liquidity can't be assessed.",
  'questionnaire.catalog.de_esa_cantidad_cuanto_es':
    'Of that amount, how much is yours alone?',
  'questionnaire.catalog.liquidez_individual': 'Individual liquidity.',
  'questionnaire.catalog.no_se_conocera_tu_liquidez':
    "Your own liquidity won't be known.",
  'questionnaire.catalog.combinado_con_varias_personas_adultas_2':
    'Combined with several adults, or personal and not living alone',
  'questionnaire.catalog.de_esa_cantidad_cuanto_esta':
    'Of that amount, how much is in joint accounts?',
  'questionnaire.catalog.aparte_cuanto_hay_en_cuentas':
    'Separately, how much is there in joint accounts that you can use?',
  'questionnaire.catalog.no_se_asigna_a_nadie_2':
    'It is not assigned to anyone.',
  'questionnaire.catalog.dinero_accesible_pero_compartido':
    'Accessible but shared money.',
  'questionnaire.catalog.no_se_distinguira_el_dinero':
    "Joint money won't be distinguished.",
  'questionnaire.catalog.cuanto_ahorra_el_hogar_en':
    'How much does the household save in a normal month?',
  'questionnaire.catalog.cuanto_ahorras_en_un_mes':
    'How much do you save in a normal month?',
  'questionnaire.catalog.un_mes_habitual_sin_seguros':
    'A usual month, without insurance, holidays or other one-off payments. If nothing is left, enter 0.',
  'questionnaire.catalog.capacidad_de_ahorro_declarada':
    'Declared saving capacity.',
  'questionnaire.catalog.no_se_podra_contrastar_el':
    "Savings can't be checked against the margin.",
  'questionnaire.catalog.de_ese_ahorro_mensual_cuanto':
    'Of that monthly saving, how much is yours?',
  'questionnaire.catalog.ahorro_individual': 'Individual savings.',
  'questionnaire.catalog.no_se_conocera_tu_ahorro':
    "Your own savings won't be known.",
  'questionnaire.catalog.de_ese_dinero_cuanto_esta':
    'Of that money, how much is set aside for emergencies?',
  'questionnaire.catalog.colchon_separado_del_gasto_corriente':
    'A cushion separate from everyday spending.',
  'questionnaire.catalog.no_se_distinguira_el_colchon':
    "The cushion won't be distinguished from the rest.",
  'questionnaire.catalog.ante_un_imprevisto_hoy_hasta':
    'Faced with something unexpected today, how much could you pay without borrowing?',
  'questionnaire.catalog.si_no_podrias_pagar_nada':
    "If you couldn't pay anything, enter 0.",
  'questionnaire.catalog.respuesta_ante_imprevistos':
    'Response to the unexpected.',
  'questionnaire.catalog.no_se_podra_valorar_la_5':
    "The response to something unexpected can't be assessed.",
  'questionnaire.catalog.hay_parte_de_ese_dinero':
    'Is any of that money not immediately available?',
  'questionnaire.catalog.por_ejemplo_dinero_bloqueado_o':
    'For example, money that is locked or carries a penalty.',
  'questionnaire.catalog.disponibilidad_real_del_ahorro':
    'Real availability of savings.',
  'questionnaire.catalog.se_desconoce_si_todo_el':
    'It is unknown whether all savings are available.',
  'questionnaire.catalog.hay_ahorro_no_disponible':
    'Some savings are not available',
  'questionnaire.catalog.cuanto_dinero_no_esta_disponible':
    'How much money is not available?',
  'questionnaire.catalog.liquidez_efectiva': 'Effective liquidity.',
  'questionnaire.catalog.la_liquidez_disponible_queda_sin':
    'Available liquidity is left unclear.',
  'questionnaire.catalog.combinado_con_varias_personas_adultas_3':
    'Combined with several adults and unavailable money',
  'questionnaire.catalog.cuanto_de_lo_no_disponible':
    'Of what is not available, how much is yours?',
  'questionnaire.catalog.no_se_conocera_tu_dinero':
    "Your available money won't be known.",
  'questionnaire.catalog.que_bienes_o_inversiones_hay':
    'What assets or investments are there in the household?',
  'questionnaire.catalog.que_bienes_o_inversiones_tienes':
    'What assets or investments do you have?',
  'questionnaire.catalog.el_dinero_en_cuentas_ya':
    'Money in accounts is already counted.',
  'questionnaire.catalog.patrimonio_separando_lo_liquido_de':
    'Assets, separating what is liquid from what is not.',
  'questionnaire.catalog.el_patrimonio_queda_sin_conocer':
    'Assets stay unknown.',
  'questionnaire.catalog.se_ha_marcado_y_hay':
    'You selected “{0}” and other people are involved',
  'questionnaire.catalog.cuantos_hay_de_este_tipo':
    'How many of this type are there: {0}?',
  'questionnaire.catalog.util_si_son_de_personas':
    'Useful if they belong to different people.',
  'questionnaire.catalog.permite_titulares_distintos':
    'Allows for different owners.',
  'questionnaire.catalog.se_preguntara_por_uno_solo':
    'Only one will be asked about, with its total value.',
  'questionnaire.catalog.valor_aproximado': 'Approximate value',
  'questionnaire.catalog.cual_es_el_valor_aproximado':
    'What is the approximate value of: {0}?',
  'questionnaire.catalog.el_valor_completo_aunque_sea':
    "The full value, even if shared. Don't subtract debts.",
  'questionnaire.catalog.activo_del_patrimonio': 'Asset.',
  'questionnaire.catalog.el_patrimonio_queda_incompleto':
    'Assets stay incomplete.',
  'questionnaire.catalog.a_nombre_de_quien_esta_3': 'Whose name it is in',
  'questionnaire.catalog.a_nombre_de_quien_esta_4': 'Whose name is it in: {0}?',
  'questionnaire.catalog.tuyo': 'Yours',
  'questionnaire.catalog.compartido': 'Shared',
  'questionnaire.catalog.titularidad_legal': 'Legal ownership.',
  'questionnaire.catalog.con_que_frecuencia_haces_compras':
    'How often do you make unplanned purchases?',
  'questionnaire.catalog.gasto_no_planificado': 'Unplanned spending.',
  'questionnaire.catalog.con_que_frecuencia_compras_algo':
    'How often do you buy something you later hardly use?',
  'questionnaire.catalog.gasto_prescindible': 'Non-essential spending.',
  'questionnaire.catalog.con_que_frecuencia_tus_gastos':
    'How often is your spending higher than your income?',
  'questionnaire.catalog.gasto_por_encima_del_ingreso':
    'Spending above income.',
  'questionnaire.catalog.con_que_frecuencia_pospones_revisar':
    'How often do you put off checking your accounts or letters from the bank?',
  'questionnaire.catalog.evitacion_financiera': 'Financial avoidance.',
  'questionnaire.catalog.faltan_datos_para_comparar_ingresos':
    'figures are missing to compare income and spending',
  'questionnaire.catalog.no_se_valorara_este_habito':
    "This habit won't be assessed.",
  'questionnaire.catalog.hay_compras_o_deudas_tuyas':
    "Do you have purchases or debts your household doesn't know about?",
  'questionnaire.catalog.solo_sobre_ti_quien_mire':
    'Only about you. Anyone looking at this screen will be able to see it.',
  'questionnaire.catalog.obligaciones_ocultas_que_afectan_al':
    'Hidden obligations that affect the household.',
  'questionnaire.catalog.sigues_un_presupuesto': 'Do you follow a budget?',
  'questionnaire.catalog.si_y_lo_cumplo': 'Yes, and I stick to it',
  'questionnaire.catalog.no_tengo': "I don't have one",
  'questionnaire.catalog.planificacion_del_gasto': 'Spending planning.',
  'questionnaire.catalog.no_se_valorara_la_planificacion':
    "Planning won't be assessed.",
  'questionnaire.catalog.hay_alguna_deuda': 'There is some debt',
  'questionnaire.catalog.antes_de_pedir_credito_comparas':
    'Before taking credit, do you compare what it costs in total?',
  'questionnaire.catalog.siempre': 'Always',
  'questionnaire.catalog.forma_de_decidir_sobre_el':
    'How credit decisions are made.',
  'questionnaire.catalog.sin_ingresos_cuanto_tiempo_podria':
    'Without income, how long could the household cover its expenses?',
  'questionnaire.catalog.sin_ingresos_cuanto_tiempo_podrias':
    'Without income, how long could you cover your expenses?',
  'questionnaire.catalog.resistencia_ante_la_perdida_de':
    'Resilience to losing income.',
  'questionnaire.catalog.no_se_conocera_la_resistencia':
    "Perceived resilience won't be known.",
  'questionnaire.catalog.si_los_ingresos_bajaran_un':
    'If income fell by 30%, what would happen?',
  'questionnaire.catalog.se_podria_pagar_todo': 'Everything could be paid',
  'questionnaire.catalog.habria_que_recortar_gastos_no':
    'Non-essential spending would have to be cut',
  'questionnaire.catalog.costaria_pagar_gastos_basicos':
    'It would be hard to pay for basics',
  'questionnaire.catalog.no_se_podrian_pagar_las': 'Debts could not be paid',
  'questionnaire.catalog.escenario_adverso': 'Adverse scenario.',
  'questionnaire.catalog.no_se_valorara_el_escenario':
    "The scenario of a fall in income won't be assessed.",
  'questionnaire.catalog.con_un_30_menos_costaria':
    'with 30% less it would be hard to pay for everything',
  'questionnaire.catalog.con_un_30_menos_costaria_2':
    'With 30% less it would be hard to pay for basics or debts',
  'questionnaire.catalog.que_pagos_costaria_mas_mantener':
    'Which payments would be hardest to keep up?',
  'questionnaire.catalog.vivienda': 'Housing',
  'questionnaire.catalog.suministros': 'Utilities',
  'questionnaire.catalog.deudas': 'Debts',
  'questionnaire.catalog.cuidado_de_dependientes': 'Care of dependants',
  'questionnaire.catalog.otros': 'Others',
  'questionnaire.catalog.obligaciones_en_riesgo': 'Obligations at risk.',
  'questionnaire.catalog.no_se_sabra_que_pagos':
    "We won't know which payments are at risk.",
  'questionnaire.catalog.en_una_emergencia_alguien_podria':
    'In an emergency, could someone help you with money?',
  'questionnaire.catalog.apoyo_externo': 'External support.',
  'questionnaire.catalog.no_se_tendra_en_cuenta':
    'No support will be taken into account.',
  'questionnaire.catalog.en_el_ultimo_ano_cuantos':
    'In the last year, how many significant unexpected expenses were there?',
  'questionnaire.catalog.uno': 'One',
  'questionnaire.catalog.varios': 'Several',
  'questionnaire.catalog.frecuencia_de_imprevistos':
    'Frequency of unexpected expenses.',
  'questionnaire.catalog.no_se_conocera_la_frecuencia':
    "The frequency of unexpected expenses won't be known.",
  'questionnaire.catalog.hay_en_marcha_alguna_de':
    'Is any of these situations under way?',
  'questionnaire.catalog.es_opcional_lo_que_marques':
    'It is optional. What you select may show in the household results.',
  'questionnaire.catalog.es_opcional': 'It is optional.',
  'questionnaire.catalog.un_embargo': 'A seizure',
  'questionnaire.catalog.un_desahucio_una_ejecucion_o':
    'An eviction, enforcement or claim for non-payment',
  'questionnaire.catalog.un_concurso_o_una_exoneracion':
    'Insolvency or debt discharge proceedings',
  'questionnaire.catalog.situaciones_graves_que_requieren_ayuda':
    'Serious situations that need specialist help.',
  'questionnaire.catalog.no_se_tendran_en_cuenta_2':
    "They won't be taken into account.",
  'questionnaire.catalog.modo_personal_con_ingresos_de':
    'Personal mode with income from a single source',
  'questionnaire.catalog.todos_esos_ingresos_proceden_de':
    'Does all that income come from a single company, client or payer?',
  'questionnaire.catalog.no_se_valorara_la_concentracion':
    "Concentration won't be assessed.",
  'questionnaire.catalog.hogar_con_dos_o_mas':
    'Household with two or more adults and only one with income (the others confirmed to have none)',
  'questionnaire.catalog.podria_otra_persona_del_hogar':
    'Could another person in the household start earning soon?',
  'questionnaire.catalog.capacidad_de_reaccion': 'Ability to react.',
  'questionnaire.catalog.no_se_tendra_en_cuenta_2':
    'No other source will be taken into account.',
  'questionnaire.catalog.queremos_entender_cuanto_pesa_la':
    'we want to understand how much housing weighs',
  'questionnaire.catalog.en_que_situacion_esta_la':
    'What is the status of your main home?',
  'questionnaire.catalog.de_alquiler': 'Rented',
  'questionnaire.catalog.en_propiedad_con_hipoteca': 'Owned, with a mortgage',
  'questionnaire.catalog.en_propiedad_sin_hipoteca':
    'Owned, without a mortgage',
  'questionnaire.catalog.cedida_o_sin_coste': 'Lent or at no cost',
  'questionnaire.catalog.distingue_alquiler_y_propiedad':
    'Distinguishes renting and owning.',
  'questionnaire.catalog.no_se_sabra_si_el':
    "We won't know whether the housing payment is rent or ownership.",
  'questionnaire.catalog.la_vivienda_no_es_cedida':
    'The home is not lent at no cost',
  'questionnaire.catalog.de_los_gastos_anuales_que':
    'Of the annual expenses you gave, how much is for housing?',
  'questionnaire.catalog.ibi_seguro_de_casa_y':
    'Property tax, home insurance and repairs. It is not added again.',
  'questionnaire.catalog.coste_completo_de_la_vivienda':
    'Full cost of housing.',
  'questionnaire.catalog.el_coste_completo_de_la':
    'The full cost of housing stays incomplete.',
  'questionnaire.catalog.hay_una_opcion_de_vivienda':
    'Is there a cheaper housing option that is realistic?',
  'questionnaire.catalog.cuenta_donde_necesitas_vivir_y':
    'Take into account where you need to live and with whom.',
  'questionnaire.catalog.contexto_no_todo_coste_alto':
    'Context: not every high cost can be changed.',
  'questionnaire.catalog.no_se_sabra_si_hay_2':
    "We won't know whether there is room to change.",
  'questionnaire.catalog.el_dinero_no_esta_alcanzando':
    'money is not reaching and there is a card',
  'questionnaire.catalog.sacas_dinero_en_efectivo_a':
    'Do you withdraw cash on credit with this card?',
  'questionnaire.catalog.disposiciones_de_efectivo_a_credito':
    'Cash advances on credit.',
  'questionnaire.catalog.no_se_sabra_si_se':
    "We won't know whether cash is withdrawn on credit.",
  'questionnaire.catalog.el_dinero_no_esta_alcanzando_2':
    'money is not reaching and there is a vehicle',
  'questionnaire.catalog.hay_algun_vehiculo': 'There is a vehicle',
  'questionnaire.catalog.para_que_hace_falta_el':
    'What is the vehicle needed for?',
  'questionnaire.catalog.para_trabajar_sin_otra_alternativa':
    'For work, with no alternative',
  'questionnaire.catalog.para_cuidar_o_llevar_a':
    'To care for or drive other people, with no alternative',
  'questionnaire.catalog.por_movilidad_o_discapacidad':
    'Because of mobility or disability',
  'questionnaire.catalog.hay_alternativas_razonables':
    'There are reasonable alternatives',
  'questionnaire.catalog.contexto_antes_de_valorar_su':
    'Context before assessing its cost.',
  'questionnaire.catalog.no_se_sabra_si_el_2':
    "We won't know whether the vehicle is essential.",
  'questionnaire.catalog.de_las_cuotas_cuanto_al':
    'Of the debt payments, how much a month is for vehicles?',
  'questionnaire.catalog.si_no_hay_financiacion_pon':
    'If there is no finance, enter 0. It is not added again.',
  'questionnaire.catalog.separa_la_financiacion_del_coste':
    'Separates finance from running costs.',
  'questionnaire.catalog.el_coste_del_vehiculo_queda':
    "The vehicle's cost stays incomplete.",
  'questionnaire.catalog.cuanto_cuesta_usar_el_vehiculo':
    'How much does it cost to run the vehicle?',
  'questionnaire.catalog.combustible_o_luz_aparcamiento_y':
    'Fuel or electricity, parking and tolls. It is not added again.',
  'questionnaire.catalog.coste_de_uso_del_vehiculo': 'Vehicle running cost.',
  'questionnaire.catalog.seguro': 'Insurance',
  'questionnaire.catalog.taller_y_reparaciones': 'Garage and repairs',
  'questionnaire.catalog.cuanto_pagas_de_seguro_impuestos':
    'How much do you pay for insurance, taxes and the garage?',
  'questionnaire.catalog.incluye_reparaciones_no_se_suma':
    'Include repairs. It is not added again.',
  'questionnaire.catalog.coste_fijo_del_vehiculo': 'Fixed cost of the vehicle.',
  'questionnaire.catalog.el_dinero_no_esta_alcanzando_3':
    'money is not reaching',
  'questionnaire.catalog.en_una_semana_normal_cuantas':
    'In a normal week, how many small purchases do you make?',
  'questionnaire.catalog.cafes_comida_a_domicilio_compras':
    'Coffees, food delivery, quick or in-app purchases. Enter 0 if none.',
  'questionnaire.catalog.gasto_pequeno_que_se_repite':
    'Small recurring spending.',
  'questionnaire.catalog.no_se_revisaran_las_compras':
    "Small purchases won't be reviewed.",
  'questionnaire.catalog.hay_compras_pequenas': 'There are small purchases',
  'questionnaire.catalog.cuanto_suele_costar_cada_una':
    'How much does each one usually cost?',
  'questionnaire.catalog.importe_del_gasto_pequeno':
    'Amount of the small spending.',
  'questionnaire.catalog.no_se_puede_calcular_cuanto':
    "How much they add up to can't be calculated.",
  'questionnaire.catalog.te_merecen_la_pena_esas':
    'Are those purchases worth it to you?',
  'questionnaire.catalog.si': 'Yes',
  'questionnaire.catalog.solo_en_parte': 'Only partly',
  'questionnaire.catalog.no_todo_gasto_pequeno_sobra':
    'Not every small expense is surplus.',
  'questionnaire.catalog.no_se_sabra_si_hay_3':
    "We won't know whether there is room there.",
  'questionnaire.catalog.pagas_suscripciones': 'you pay subscriptions',
  'questionnaire.catalog.se_da_alguna_de_estas':
    'Do any of these apply to your subscriptions?',
  'questionnaire.catalog.hay_servicios_repetidos':
    'There are duplicate services',
  'questionnaire.catalog.alguna_casi_no_se_usa': 'One is hardly used',
  'questionnaire.catalog.se_paga_un_plan_superior':
    'You pay for a higher plan than needed',
  'questionnaire.catalog.nada_de_esto': 'None of this',
  'questionnaire.catalog.suscripciones_que_sobran': 'Surplus subscriptions.',
  'questionnaire.catalog.no_se_revisaran_las_suscripciones':
    "Subscriptions won't be reviewed.",
  'questionnaire.catalog.alguna_suscripcion_puede_sobrar':
    'some subscription may be surplus',
  'questionnaire.catalog.hay_suscripciones_repetidas_sin_uso':
    'There are duplicate, unused or oversized subscriptions',
  'questionnaire.catalog.cuanto_suman_al_mes_las':
    'How much a month do the surplus ones add up to, or how much extra is paid?',
  'questionnaire.catalog.es_parte_de_lo_que_2':
    'It is part of what you already gave: it is not added again.',
  'questionnaire.catalog.importe_que_podria_sobrar':
    'Amount that could be surplus.',
  'questionnaire.catalog.no_se_puede_calcular_cuanto_2':
    "How much it is can't be calculated.",
  'questionnaire.catalog.se_pueden_dar_de_baja':
    'Can they be cancelled or changed?',
  'questionnaire.catalog.si_sin_coste': 'Yes, at no cost',
  'questionnaire.catalog.mas_adelante_hay_permanencia':
    'Later: there is a minimum term',
  'questionnaire.catalog.solo_cuenta_como_ahorro_lo':
    'Only what can be changed counts as a saving.',
  'questionnaire.catalog.no_se_estimara_ningun_ahorro':
    'No saving will be estimated.',
  'questionnaire.catalog.un_pago_grande_cercano_puede':
    'a large payment coming soon can change the situation',
  'questionnaire.catalog.cuanto_suman_los_pagos_grandes':
    'How much do the large payments of the next three months add up to?',
  'questionnaire.catalog.los_que_no_son_de':
    'Those that are not monthly: insurance, taxes or a breakdown. If none, enter 0.',
  'questionnaire.catalog.obligaciones_proximas': 'Upcoming obligations.',
  'questionnaire.catalog.no_se_sabra_si_hay_4':
    "We won't know whether large payments are coming.",
  'questionnaire.catalog.los_ingresos_pueden_variar_durante':
    'income can vary during the year',
  'questionnaire.catalog.con_ingresos_irregulares_temporales_o':
    'With irregular, temporary or self-employed income',
  'questionnaire.catalog.hay_epocas_del_ano_en':
    'Are there times of year when you earn considerably less?',
  'questionnaire.catalog.hay_epocas_del_ano_en_2':
    'Are there times of year when {x} earns considerably less?',
  'questionnaire.catalog.estacionalidad_que_tres_meses_no':
    "Seasonality that three months don't capture.",
  'questionnaire.catalog.no_se_tendra_en_cuenta_3':
    "The low season won't be taken into account.",
  'questionnaire.catalog.hay_temporada_baja': 'There is a low season',
  'questionnaire.catalog.en_esos_meses_cuanto_ingresas':
    'In those months, how much do you earn a month?',
  'questionnaire.catalog.en_esos_meses_cuanto_ingresa':
    'In those months, how much does {x} earn a month?',
  'questionnaire.catalog.ingreso_en_temporada_baja': 'Low season income.',
  'questionnaire.catalog.no_se_podra_comparar_la':
    "The low season can't be compared with spending.",
  'questionnaire.catalog.los_gastos_y_cuotas_declarados':
    'Declared spending and debt payments are definitely higher than income',
  'questionnaire.catalog.los_gastos_y_cuotas_superan_2':
    'Spending and debt payments are higher than income. How is the difference covered?',
  'questionnaire.catalog.no_es_un_juicio_sirve':
    'This is not a judgement: it helps to understand the situation.',
  'questionnaire.catalog.con_ahorros': 'With savings',
  'questionnaire.catalog.con_credito': 'With credit',
  'questionnaire.catalog.con_ayuda_de_otras_personas':
    'With help from other people',
  'questionnaire.catalog.quedan_pagos_pendientes':
    'Payments are left outstanding',
  'questionnaire.catalog.no_se_cubre_alguna_cifra':
    "It isn't covered: some figure is wrong",
  'questionnaire.catalog.retiradas_de_ahorro_endeudamiento_e':
    'Savings withdrawals, borrowing and missed payments.',
  'questionnaire.catalog.el_indicador_de_margen_queda':
    'The margin indicator is left as unreliable.',
  'questionnaire.catalog.quiero_corregir_las_cifras':
    'I want to correct the figures',
  'questionnaire.catalog.son_correctas': 'They are correct',
  'questionnaire.catalog.no_lo_tengo_claro': "I'm not sure",
  'questionnaire.engine.tu': 'You',
  'questionnaire.engine.adulto': 'Adult {0}',
  'questionnaire.engine.dependiente': 'Dependant {0}',
  'questionnaire.engine.lo_revisamos': '{0} Shall we check?',
  'questionnaire.engine.no_significa_que_este_mal':
    "It doesn't mean something is wrong. Insurance, taxes or holidays are not paid in a normal month; here we spread them over twelve months.",
  'questionnaire.engine.puede_haber_una_buena_explicacion':
    'There may be a good explanation.',
  'questionnaire.engine.fiabilidad_de_los_datos':
    'Reliability of the information.',
  'questionnaire.engine.el_dato_queda_marcado_como':
    'The figure is marked as unreliable.',
  'questionnaire.engine.hay_datos_que_no_coinciden':
    'some information does not match',
  'questionnaire.engine.responde_o_elige_una_opcion':
    'Answer or choose an option to continue.',
  'questionnaire.engine.esa_opcion_no_esta_disponible':
    'That option is not available for this question.',
  'questionnaire.engine.completa_cada_parte_0_si':
    "Fill in each part (0 if you don't pay it), give the total or choose “I don't know”.",
  'questionnaire.engine.escribe_una_cantidad_valida_por':
    'Enter a valid amount, for example 1,250.50.',
  'questionnaire.engine.escribe_tambien_una_cantidad_maxima':
    'Also enter a valid maximum amount.',
  'questionnaire.engine.indica_cuantas_pagas_hay_al':
    'Say how many payments there are a year, from 1 to 366.',
  'questionnaire.engine.el_maximo_no_puede_ser':
    "The maximum can't be less than the minimum.",
  'questionnaire.engine.escribe_un_numero_entero_entre':
    'Enter a whole number between {0} and {1}.',
  'questionnaire.engine.escribe_un_porcentaje_entre_0':
    'Enter a percentage between 0 and 100.',
  'questionnaire.engine.escribe_un_porcentaje_por_ejemplo':
    'Enter a percentage, for example 7.5.',
  'questionnaire.engine.indica_el_mes_con_el':
    'Give the month in the format YYYY-MM.',
  'questionnaire.engine.elige_al_menos_una_opcion':
    'Choose at least one option.',
  'questionnaire.engine.elige_una_opcion_de_la':
    'Choose an option from the list.',
  'questionnaire.engine.esa_opcion_no_se_puede':
    "That option can't be combined with others.",
  'questionnaire.engine.elige_una_opcion': 'Choose an option.',
  'questionnaire.engine.no_lo_se': "I don't know",
  'questionnaire.engine.prefiero_no_responder': "I'd rather not answer",
  'questionnaire.engine.no_me_corresponde': "Doesn't apply to me",
  'questionnaire.engine.sin_responder': 'Not answered',
  'questionnaire.engine.si': 'Yes',
  'questionnaire.layout.sobre_esta_deuda': 'About this debt: {0}',
  'questionnaire.layout.convivencia': 'Living arrangements',
  'questionnaire.layout.organizacion_del_dinero_en_casa':
    'How money is organised at home',
  'questionnaire.layout.tu_trabajo_y_tus_ingresos': 'Your work and income',
  'questionnaire.layout.trabajo_e_ingresos_de_x': "{x}'s work and income",
  'questionnaire.layout.mas_informacion_sobre_tus_ingresos':
    'More about your income',
  'questionnaire.layout.mas_informacion_sobre_los_ingresos':
    "More about {x}'s income",
  'questionnaire.layout.tus_ingresos_netos': 'Your net income',
  'questionnaire.layout.ingresos_netos_de_x': "{x}'s net income",
  'questionnaire.layout.el_cambio_que_esperas': 'The change you expect',
  'questionnaire.layout.el_cambio_en_los_ingresos':
    "The change in {x}'s income",
  'questionnaire.layout.gastos_no_mensuales': 'Non-monthly expenses',
  'questionnaire.layout.estabilidad_de_tus_ingresos':
    'How stable your income is',
  'questionnaire.layout.los_ingresos_de_x_mas': "{x}'s income, looking ahead",
  'questionnaire.layout.tus_gastos_personales': 'Your personal spending',
  'questionnaire.layout.gastos_personales_de_x': "{x}'s personal spending",
  'questionnaire.layout.condiciones_de': 'Terms of: {0}',
  'questionnaire.layout.de_quien_es': 'Whose it is: {0}',
  'questionnaire.layout.tu_parte_de': 'Your share of: {0}',
  'questionnaire.layout.la_parte_de_en': "{0}'s share of: {1}",
  'questionnaire.layout.otras_deudas_y_pagos': 'Other debts and payments',
  'questionnaire.layout.cuando_hace_falta_credito': 'When credit is needed',
  'questionnaire.layout.dinero_disponible_en_casa': 'Money available at home',
  'questionnaire.layout.tu_dinero': 'Your money',
  'questionnaire.layout.capacidad_de_ahorro': 'Saving capacity',
  'questionnaire.layout.dinero_que_no_se_puede': "Money that can't be used yet",
  'questionnaire.layout.para_imprevistos': 'For the unexpected',
  'questionnaire.layout.cuantos_hay_de_cada_tipo':
    'How many of each type are there?',
  'questionnaire.layout.sobre': 'About: {0}',
  'questionnaire.layout.habitos_de_compra': 'Shopping habits',
  'questionnaire.layout.gastos_y_cuentas': 'Spending and accounts',
  'questionnaire.layout.como_te_organizas': 'How you organise',
  'questionnaire.layout.ante_una_bajada_de_ingresos': 'Facing a fall in income',
  'questionnaire.layout.imprevistos_y_apoyos': 'The unexpected and support',
  'questionnaire.layout.si_falta_un_ingreso': 'If one income is lost',
  'questionnaire.layout.tu_vivienda': 'Your home',
  'questionnaire.layout.el_vehiculo': 'The vehicle',
  'questionnaire.layout.lo_que_cuesta_el_vehiculo': 'What the vehicle costs',
  'questionnaire.layout.compras_pequenas': 'Small purchases',
  'questionnaire.layout.suscripciones': 'Subscriptions',
  'questionnaire.layout.salidas_y_comida_a_domicilio':
    'Going out and food delivery',
  'questionnaire.layout.compras_y_vacaciones': 'Purchases and holidays',
  'questionnaire.layout.compromisos_y_preferencias':
    'Commitments and preferences',
  'questionnaire.layout.temporadas_con_menos_ingresos':
    'Seasons with less income',
  'questionnaire.layout.meses_de_menores_ingresos_de':
    "{x}'s lower-income months",
  'questionnaire.money.a_la_semana': 'a week',
  'questionnaire.money.cada_dos_semanas': 'every two weeks',
  'questionnaire.money.al_mes': 'a month',
  'questionnaire.money.por_paga_14_al_ano': 'per pay packet (14 a year)',
  'questionnaire.money.al_trimestre': 'a quarter',
  'questionnaire.money.al_ano': 'a year',
  'questionnaire.money.cada_seis_meses': 'every six months',
  'questionnaire.money.por_paga_otro_numero_al':
    'per pay packet (another number a year)',
  'questionnaire.money.entre_y': 'between {0} and {1}',
  'questionnaire.money.por_paga_al_ano': '{0} per pay packet, {1} a year',
  'questionnaire.overview.entre_y': 'between {0} and {1}',
  'questionnaire.overview.entre_y_meses': 'between {0} and {1} months',
  'questionnaire.overview.ingresos_netos_al_mes': 'Net income per month',
  'questionnaire.overview.gastos_al_mes': 'Spending per month',
  'questionnaire.overview.cuotas_de_deudas_al_mes': 'Debt payments per month',
  'questionnaire.overview.margen_mensual_ingresos_menos_gastos':
    'Monthly margin (income minus spending and debt payments)',
  'questionnaire.overview.dinero_disponible': 'Available money',
  'questionnaire.overview.tiempo_que_cubre_los_gastos':
    'Time it covers essential spending and debt payments',
  'questionnaire.overview.no_se_sabe_que_parte':
    "We don't know which part of your shared contribution is essential.",
  'questionnaire.overview.tus_cifras': 'Your figures',
  'questionnaire.overview.el_hogar': 'The household',
  'questionnaire.overview.son_cifras_provisionales_solo_con':
    "These are provisional figures, based only on what you told us. They don't judge or advise.",
  'questionnaire.overview.si_una_tarjeta_se_paga':
    'If a card is paid off in full every month and its purchases are already in your spending, they may be counted twice.',
  'questionnaire.overview.con_ingresos_que_cambian_las':
    'With changing income, the figures run from the worst to the best of the last three months.',
  'questionnaire.totals.se_ha_dejado_en_blanco':
    '“{0}” was left blank: it is taken that there is no such amount.',
  'questionnaire.totals.ingreso_irregular_intervalo_entre_el':
    'Irregular income: a range between the lowest and highest of the last three months.',
  'questionnaire.totals.se_paga_entera_cada_mes':
    '“{0}”: paid off in full every month; not added because those purchases are already in spending.',
  'questionnaire.totals.se_considera_que_la_paga':
    '“{0}”: taken to be paid by the respondent, as no other people are involved.',
  'questionnaire.types.tu_hogar': 'Your household',
  'questionnaire.types.ingresos': 'Income',
  'questionnaire.types.gastos': 'Spending',
  'questionnaire.types.deudas': 'Debts',
  'questionnaire.types.ahorro': 'Savings',
  'questionnaire.types.bienes': 'Assets',
  'questionnaire.types.habitos': 'Habits',
  'questionnaire.types.imprevistos': 'The unexpected',
  'questionnaire.types.para_entenderlo_mejor': 'To understand it better',
  'questionnaire.types.aclaraciones': 'Clarifications',
  'questionnaire.types.revision': 'Review',
  'readiness.assess.primero_estabilizar': 'First, stabilise',
  'readiness.assess.no_se_puede_valorar': 'Cannot be assessed',
  'readiness.assess.primero_proteger': 'First, protect',
  'readiness.assess.base_para_planificar': 'A basis for planning',
  'readiness.assess.describe_limites_de_tus_cuentas':
    'It describes limits of your accounts. It does not mean you can afford a loss or that it is safe to take one.',
  'readiness.assess.puedes_sentirte_comodo_con_las':
    'You may feel comfortable with falls, but today your accounts have less room to withstand them.',
  'readiness.assess.tus_dos_respuestas_no_coinciden':
    "Your two answers don't match. The more cautious one is taken: not wanting to see a fall.",
  'readiness.assess.faltan_los_ingresos': 'Income is missing.',
  'readiness.assess.faltan_gastos': 'Spending figures are missing.',
  'readiness.assess.faltan_los_gastos_esenciales':
    'Essential spending is missing.',
  'readiness.assess.faltan_las_cuotas_de_las': 'Debt payments are missing.',
  'readiness.assess.falta_el_dinero_disponible': 'Available money is missing.',
  'readiness.assess.falta_saber_si_hay_pagos':
    'We need to know whether there are overdue payments.',
  'readiness.assess.faltan_los_pagos_de_los':
    "The coming months' payments are missing.",
  'readiness.assess.hay_datos_que_no_coinciden':
    'Some information does not match.',
  'readiness.assess.quedan_pagos_pendientes': 'There are payments outstanding.',
  'readiness.assess.el_dinero_disponible_no_llega':
    'Available money does not reach {0} months of essential spending and debt payments.',
  'readiness.assess.hay_situaciones_que_conviene_resolver':
    'There are situations worth resolving first.',
  'readiness.assess.la_proteccion_todavia_es_limitada':
    'Protection is still limited.',
  'readiness.assess.los_ingresos_no_son_del': 'Income is not entirely stable.',
  'readiness.assess.falta_saber_si_los_ingresos':
    'We need to know whether income is stable.',
  'readiness.assess.los_ingresos_vienen_de_un':
    'Income comes from a single payer.',
  'readiness.assess.hay_personas_que_dependen_de':
    'People depend on this money.',
  'readiness.assess.falta_saber_si_hay_personas':
    'We need to know whether there are dependants.',
  'readiness.assess.hay_cuotas_que_pagar_cada':
    'There are debt payments to make every month.',
  'readiness.assess.hay_pagos_grandes_en_los':
    'There are large payments in the coming months.',
  'readiness.assess.el_dinero_podria_hacer_falta':
    'The money could be needed within 2 years.',
  'readiness.assess.el_dinero_podria_hacer_falta_2':
    'The money could be needed in 2 to 5 years.',
  'readiness.assess.falta_saber_para_cuando_es':
    'We need to know when the money is for.',
  'readiness.assess.una_bajada_dejaria_sin_pagar':
    'A fall would leave something necessary unpaid.',
  'readiness.assess.una_bajada_obligaria_a_aplazar':
    'A fall would force a plan to be postponed.',
  'readiness.assess.falta_saber_que_supondria_una':
    'We need to know what a fall would mean.',
  'readiness.content.banco_central_europeo_que_es':
    'European Central Bank: What is inflation? (in Spanish)',
  'readiness.content.finanzas_para_todos_los_3':
    'Finanzas para Todos: the 3 steps to making investment decisions (in Spanish)',
  'readiness.content.finanzas_para_todos_como_invertir':
    'Finanzas para Todos: How to invest your money? (in Spanish)',
  'readiness.content.finanzas_para_todos_propositos_financieros':
    'Finanzas para Todos: financial resolutions for 2027 (in Spanish)',
  'readiness.content.reglamento_delegado_ue_2017_565':
    'Delegated Regulation (EU) 2017/565, article 50.10 (in Spanish)',
  'readiness.content.inflacion_y_poder_de_compra':
    'Inflation and purchasing power',
  'readiness.content.cuando_los_precios_suben_en':
    'When prices rise in general, the same money buys fewer things.',
  'readiness.content.diversificar': 'Diversifying',
  'readiness.content.si_todo_depende_de_una':
    'If everything depends on one company, a bad result affects all the money. Spreading it reduces that dependence, but does not remove the risk of losing.',
  'readiness.content.riesgo_y_rentabilidad': 'Risk and return',
  'readiness.content.no_existe_inversion_sin_riesgo':
    'There is no investment without risk, and taking more risk does not guarantee earning more. Be wary of a promise of certain gain.',
  'readiness.content.disponer_del_dinero': 'Getting at the money',
  'readiness.content.unas_inversiones_se_venden_con':
    'Some investments are easier to sell than others. And even if sold quickly, you get the price at that moment, which may be lower.',
  'readiness.content.gastos_y_comisiones': 'Costs and fees',
  'readiness.content.los_gastos_y_comisiones_reducen':
    'Costs and fees reduce what you get, and their effect builds up. Before deciding, know their total amount.',
  'readiness.content.perdidas': 'Losses',
  'readiness.content.invertir_puede_suponer_recuperar_menos':
    'Investing can mean getting back less than you put in, or losing it.',
  'readiness.content.estabilidad_financiera': 'Financial stability',
  'readiness.content.antes_que_el_largo_plazo':
    'Before the long term come the basics, payments up to date, debt and an emergency fund. As a reference, saving between 3 and 6 months of expenses is often advised.',
  'readiness.content.lleva_tiempo_y_no_siempre':
    'It takes time and does not always depend on you.',
  'readiness.content.ahorro_y_objetivos': 'Saving and goals',
  'readiness.content.cada_objetivo_tiene_una_cantidad':
    'Each goal has an amount and a time frame. Money that may be needed soon is best kept accessible.',
  'readiness.content.puede_rendir_menos_que_la':
    'It may return less than price rises.',
  'readiness.content.buscar_mas_rendimiento_exige_asumir':
    'Seeking more return requires taking risk, with no guarantee.',
  'readiness.content.nadie_puede_asegurar_un_resultado':
    'Nobody can ensure a result.',
  'readiness.content.diversificacion': 'Diversification',
  'readiness.content.no_evita_todas_las_perdidas':
    'It does not prevent all losses.',
  'readiness.content.que_algo_se_venda_rapido':
    'Being able to sell something quickly does not prevent losing money.',
  'readiness.content.costes_y_perdidas': 'Costs and losses',
  'readiness.content.se_puede_perder_lo_invertido':
    'You can lose what you invest.',
  'readiness.questions.no_lo_se': "I don't know",
  'readiness.questions.para_cuando_podrias_necesitar_el':
    'When might you need the money you want to set aside?',
  'readiness.questions.menos_de_2_anos': 'In less than 2 years',
  'readiness.questions.de_2_a_5_anos': 'In 2 to 5 years',
  'readiness.questions.mas_de_5_anos': 'In more than 5 years',
  'readiness.questions.si_ese_dinero_valiera_una':
    'If that money were worth a fifth less just when you need it, what would happen?',
  'readiness.questions.nada_importante': 'Nothing important',
  'readiness.questions.aplazaria_un_plan': 'I would postpone a plan',
  'readiness.questions.no_podria_pagar_algo_necesario':
    "I couldn't pay for something necessary",
  'readiness.questions.apartas_1_000_y_un':
    'You set aside €1,000 and a year later it is worth €800. What would you do?',
  'readiness.questions.sacarlo_todo': 'Take it all out',
  'readiness.questions.sacar_una_parte': 'Take some out',
  'readiness.questions.esperar': 'Wait',
  'readiness.questions.de_1_000_que_bajada':
    'Out of €1,000, what fall in a year could you cope with without changing plans?',
  'readiness.questions.ninguna': 'None',
  'readiness.questions.mas_de_200': 'More than €200',
  'readiness.questions.los_precios_suben_un_3':
    'Prices rise by 3% and your money does not grow. In a year, can you buy more, the same or less?',
  'readiness.questions.mas': 'More',
  'readiness.questions.lo_mismo': 'The same',
  'readiness.questions.menos': 'Less',
  'readiness.questions.que_suele_arriesgar_mas_ponerlo':
    'Which usually risks more: putting everything in one company or spreading it across many?',
  'readiness.questions.una_sola_empresa': 'A single company',
  'readiness.questions.repartirlo': 'Spreading it',
  'readiness.questions.igual': 'The same',
  'readiness.questions.alguien_ofrece_mucha_ganancia_segura':
    'Someone offers a large certain gain with no risk at all. Is it believable?',
  'readiness.questions.si': 'Yes',
  'readiness.questions.todo_el_dinero_invertido_se':
    'Can all money invested be recovered instantly without losing anything?',
  'readiness.questions.dos_opciones_ganan_lo_mismo':
    'Two options earn the same before costs and one charges more each year. Which leaves you more money?',
  'readiness.questions.con_la_que_cobra_menos': 'The one that charges less',
  'readiness.questions.con_la_otra': 'The other one',
  'readiness.questions.se_puede_recuperar_menos_dinero':
    'Can you get back less money than you invested?',
  'score.score.vulnerable': 'Vulnerable',
  'score.score.ajustada': 'Tight',
  'score.score.solida': 'Solid',
  'common.no': 'No',
  'common.a_veces': 'Sometimes',
  'common.a_menudo': 'Often',
  'common.a_medias': 'Partly',
  'common.a_vigilar': 'Keep an eye on',
  'common.dato': 'item',
  'common.datos': 'items',
  'common.transporte': 'transport',
  'common.salud': 'health',
  'common.ocio': 'leisure',
  'common.meses': '{0} months',
  'common.percent': '{0}%',
  'common.en_porcentaje': '{0} (in %)',
  'common.orden': '{0}: order',
  'common.meses_e_intereses': '{0} months, {1}',
  'common.sobre_100': '{0} out of 100',
  'common.punto': '{0} point',
  'common.puntos': '{0} points',
  'site.title': 'ENCLARO — Free personal and household finance check',
  'site.description':
    'See with your own figures how your personal or household finances are doing. No sign-up.',
  'site.skip': 'Skip to content',
  'site.nav_main': 'Main navigation',
  'site.nav_mobile': 'Mobile navigation',
  'site.how': 'How it works',
  'site.privacy': 'Privacy',
  'site.about': 'About',
  'site.start': 'Start assessment',
  'site.menu': 'Menu',
  'site.install': 'Install ENCLARO',
  'site.tagline': 'A clearer view starts with you.',
  'site.logo_full': 'ENCLARO. Your finances, unfiltered.',
  'site.logo_full_home': 'ENCLARO. Your finances, unfiltered, home',
  'site.logo_home': 'ENCLARO, home',
  'site.language': 'Language',
  'site.hero_1': 'Your finances,',
  'site.hero_2': 'unfiltered.',
  'site.lead':
    'Answer a few questions and see with your own figures how much comes in, how much goes out and where there may be a problem.',
  'site.free': 'Free, with no sign-up and no bank connection.',
  'site.step1': 'Choose what you want to assess',
  'site.step1_text': 'Personal finances, family finances or both.',
  'site.step2': 'Answer the essentials',
  'site.step2_text':
    'You will see a provisional summary with your figures and what stands out.',
  'site.step3': 'Complete the detail, if you like',
  'site.step3_text': 'We only ask what makes sense given your answers.',
  'site.how_note':
    "You can answer “I don't know” or “I'd rather not answer”. ENCLARO does not grade your finances or recommend products or investments.",
  'site.privacy_title': 'Your information is yours.',
  'site.privacy_text':
    'No need to sign up or give an email or phone number. Giving your name is optional. Neither your name nor your answers are saved: if you close or reload the page, they are erased. The only thing remembered is the language you choose.',
  'site.closing': 'Start by knowing where you stand.',
  'site.about_title': 'About ENCLARO: developer, privacy and licences',
  'site.about_description':
    'What ENCLARO is, who develops it, how to get in touch, privacy and licences.',
  'site.project': 'Project',
  'site.developer': 'Developed by',
  'site.version': 'Version',
  'site.about_text':
    'ENCLARO helps you look, with your own figures, at how your personal or household finances are doing. It asks for no sign-up or bank connection, and what you answer is not saved or sent. It is educational: it is not financial advice.',
  'site.reference':
    'It is designed for Spain: figures are in euros and the references and support listed are Spanish, whichever language you use.',
  'site.not_found_title': 'Page not found — ENCLARO',
  'site.not_found': 'This page does not exist.',
  'site.not_found_text': 'Check the address or go back to the start.',
  'site.go_home': 'Go to the start',
  'site.evaluation_title': 'Choose your assessment — ENCLARO',
  'site.preview_title': 'Example summary',
  'site.preview_caption':
    'Illustrative data. This is not an assessment of your finances.',
  'site.preview_income': 'Net income per month',
  'site.preview_spending': 'Spending per month',
  'site.preview_debt': 'Debt payments per month',
  'site.preview_margin': 'Monthly margin',
  'site.preview_status': 'Possible warning sign',
  'site.preview_what': 'Available money covers less than a month',
  'site.preview_why':
    '€900.00 is not enough for a month of spending and debt payments.',
  'site.install_text':
    'You can have it as an app. After opening it once it works offline, and your answers are still not saved.',
  'site.install_how': 'How to install it in your browser',
  'site.android': 'In the browser menu, “Install app” or “Add to Home screen”.',
  'site.ios':
    'In the Share menu, “Add to Home Screen”. Before iOS 16.4, only with Safari.',
  'site.desktop_label': 'Computer:',
  'site.desktop':
    'In Chrome or Edge, the install icon in the address bar or the menu; in Safari for Mac, “Add to Dock”. Firefox for computers cannot install it.',
  'site.support_title': 'Support the project',
  'site.support_1':
    'ENCLARO is an independent project. If you find it useful and want to contribute voluntarily to its upkeep and development, you can do so through Ko-fi.',
  'site.support_2':
    'Your contribution is entirely optional and does not affect access to any feature.',
  'site.support_button': 'Support on Ko-fi',
  'site.new_tab': '(opens in a new tab)',
  'site.support_3':
    'Ko-fi is an external service with its own terms and privacy policy. ENCLARO does not send it your answers.',
  'site.support_4': 'If it does not open, copy this address:',
  'site.prototype_title': 'Flow prototype — ENCLARO',
  'common.suscripciones': 'subscriptions',
  'common.cobraste': 'did you receive',
  'common.alquiler': 'rent',
  'impact.optional_spending':
    'Non-essential spending that could be reviewed ({0})',
  'impact.subscriptions': 'Spending on subscriptions you do not need',
  'impact.small_spending': 'Spending on small purchases',
  'impact.vehicle': 'Vehicle cost',
  'impact.other': 'Amount concerned',
  'season.title': 'In low-income months there would not be enough money',
  'season.what':
    'In a low month {0} comes in and the declared expenses and debt payments total {1}: {2} a month would be missing while it lasts. A normal month does cover them.',
  'season.why':
    'A yearly average can hide it: those months need money set aside or a plan.',
  'season.income_low': 'Income in a low month',
  'season.income_normal': 'Income in a normal month',
  'season.outgoings': 'Declared expenses and debt payments a month',
  'season.gap': 'Missing in each low month',
  'season.headline':
    'Income covers a normal month, but there would not be enough in low-income months.',
  'season.unknown_headline':
    'Income in low months is needed before the situation can be assessed.',
  'reserve.target': 'Reserve target ({0} months)',
  'reserve.available': 'Money available today',
  'reserve.shortfall': 'Still needed for the reserve target',
  'reserve.upcoming': 'Large payment in the next 3 months',
  'reserve.combined':
    'Total still needed, only if that payment is on top of the target',
  'reserve.time': 'Time to complete the reserve',
  'reserve.time_combined': 'Time including that payment too',
  'reserve.covered':
    'The target is already covered: there is no need to set more aside for the reserve.',
  'reserve.overlap':
    'Available money is counted only once. If the upcoming payment is already within your monthly expenses (for example, a yearly bill spread over months), do not add it again.',
  'reserve.note':
    'Target: {0}. {1} still needed. The upcoming payment of {2} is counted separately.',
  'saving.margin_today': 'Today, free money each month',
  'saving.other_change': 'Less spending or more income a month',
  'saving.set_aside': 'Set aside as savings each month',
  'saving.free_after': 'Free money that would remain each month',
  'saving.accumulated': 'Savings built up over 12 months',
  'saving.not_spent':
    'What you set aside is still yours: it is neither spending nor a loss. It includes what you already save; it is not added on top.',
  'pdf.download': 'Download PDF report',
  'pdf.how':
    'Your browser’s print dialog opens: choose “Save as PDF”. If another paper size is suggested, choose A4. The file is created on your device.',
  'pdf.sensitive':
    'This document may contain sensitive financial information. Keep and share it with care.',
  'pdf.report': 'Financial report',
  'pdf.date': 'Assessed on {0}',
  'pdf.file': 'ENCLARO-report-{0}',
  'pdf.summary': 'Financial summary',
  'pdf.concept': 'Item',
  'pdf.monthly': 'A month',
  'pdf.annual': 'A year',
  'pdf.available': 'Money available',
  'pdf.assets': 'Property and money (assets)',
  'pdf.liabilities': 'Debts and obligations (liabilities)',
  'pdf.net_worth': 'Net worth',
  'pdf.problems': 'Main problems',
  'pdf.plan': 'Improvement plan in priority order',
  'pdf.opportunities': 'Spending with room to adjust',
  'pdf.expense': 'Expense',
  'pdf.not_a_saving':
    'This is not a saving achieved or guaranteed. Amounts that are part of another expense are not added together.',
  'pdf.typed_simulations':
    'Simulations you typed into the plan are not included.',
  'pdf.limits': 'Missing data and limits',
  'pdf.not_reviewed': 'No qualified professional has reviewed this content.',
  'manager.import.income': 'Income',
  'manager.import.extra': 'Other income',
  'manager.import.own': 'Spending that is only mine',
  'manager.import.own_of': 'Spending of {0} only',
  'manager.import.contribution': 'My share of common costs',
  'manager.import.annual': 'Yearly or unexpected expenses',
  'manager.tab.evolution': 'Evolution',
  'manager.evolution.title': 'Financial evolution',
  'manager.free.month': 'Left over this month',
  'manager.free.any': 'Planned left over',
  'manager.free.note': 'Planned, after expenses, debt payments and savings.',
  'manager.free.year': 'Left over in {0}',
  'manager.real.closed': 'Actual: {0}',
  'manager.real.partial': 'Actual: not closed ({0} of {1} recorded)',
  'manager.real.none': 'Actual: nothing recorded',
  'manager.home.year_margin': 'Left over in the year (planned)',
  'manager.home.average': 'Monthly average',
  'manager.home.average_note':
    'The average spreads recurring amounts over 12 months; it is not the money of any one month.',
  'manager.budget.month_select': 'Month shown',
  'manager.budget.usual': 'Usual amount, from now on',
  'manager.budget.only_this_month': 'This month only',
  'manager.budget.edit_all': 'More options',
  'manager.budget.quick': 'Record actual amounts',
  'manager.budget.quick_done': 'Done',
  'manager.budget.quick_note':
    'One total per line. No need to record every purchase.',
  'manager.budget.quick_planned': '{0} (planned {1})',
  'manager.budget.by_category': 'Expenses by category',
  'manager.budget.no_category': 'No category',
  'manager.budget.margin': 'Left over',
  'manager.form.suggestions': 'Common',
  'manager.suggest.salary': 'Salary',
  'manager.suggest.pension': 'Pension',
  'manager.suggest.other_income': 'Other income',
  'manager.suggest.rent': 'Rent',
  'manager.suggest.food': 'Food',
  'manager.suggest.utilities': 'Power and water',
  'manager.suggest.phone': 'Internet and mobile',
  'manager.suggest.transport': 'Transport',
  'manager.suggest.insurance': 'Insurance',
  'manager.suggest.leisure': 'Leisure',
  'manager.suggest.monthly_saving': 'Monthly saving',
  'manager.suggest.cushion': 'Emergency fund',
  'manager.suggest.mortgage': 'Mortgage',
  'manager.suggest.loan': 'Loan',
  'manager.suggest.card': 'Card',
  'manager.category.home': 'Housing',
  'manager.category.food': 'Food',
  'manager.category.utilities': 'Utilities',
  'manager.category.transport': 'Transport',
  'manager.category.insurance': 'Insurance',
  'manager.category.leisure': 'Leisure',
  'manager.evolution.free_planned': 'Planned left over in the year',
  'manager.evolution.free_real': 'Actual left over in closed months',
  'manager.evolution.saving_planned': 'Planned savings in the year',
  'manager.evolution.saving_real': 'Actual savings in closed months',
  'manager.evolution.closed':
    'Closed months: {0}. A month closes when everything has an actual amount.',
  'manager.evolution.no_closed': 'No closed months',
  'manager.evolution.planned': 'Planned {0}',
  'manager.evolution.empty': 'Nothing here',
  'manager.title': 'My finances',
  'manager.nav': 'Budget sections',
  'manager.tab.home': 'Home',
  'manager.tab.budget': 'Budget',
  'manager.tab.settings': 'Settings',
  'manager.heading.personal': 'My budget',
  'manager.heading.household': 'Household budget',
  'manager.scope.personal': 'Personal',
  'manager.scope.household': 'Household',
  'manager.kind.income': 'Income',
  'manager.kind.expense': 'Expense',
  'manager.kind.saving': 'Saving',
  'manager.kind.debt': 'Debt',
  'manager.kinds.income': 'Income',
  'manager.kinds.expense': 'Expenses',
  'manager.kinds.saving': 'Savings and investment',
  'manager.kinds.debt': 'Debt payments',
  'manager.frequency.weekly': 'Every week',
  'manager.frequency.fortnightly': 'Every two weeks',
  'manager.frequency.monthly': 'Every month',
  'manager.frequency.quarterly': 'Every quarter',
  'manager.frequency.halfYearly': 'Every six months',
  'manager.frequency.yearly': 'Every year',
  'manager.frequency.pays14': '14 payments a year',
  'manager.frequency.once': 'Just once',
  'manager.unknown': 'Not known',
  'manager.incomplete': '{0} + what is missing',
  'manager.add': 'Add',
  'manager.save': 'Save',
  'manager.cancel': 'Cancel',
  'manager.error': 'It could not be saved. Your previous data is unchanged.',
  'manager.stale':
    'The data changed in another window. It has been reloaded: make your last change again.',
  'manager.load.newer':
    'This data was saved by a newer version of ENCLARO. Update the application; nothing has been changed.',
  'manager.load.invalid':
    'The stored data cannot be read. It has not been changed. You can delete it and restore a backup.',
  'manager.load.unavailable':
    'This browser does not allow data to be stored (this can happen in private mode). Nothing is saved.',
  'manager.consent.title': 'Keep your budget on this device?',
  'manager.consent.where':
    'The budget is kept only in this browser. It is not sent anywhere.',
  'manager.consent.limits':
    'It is not encrypted: anyone using this device unlocked can see it. The browser can delete it, so make backups.',
  'manager.consent.accept': 'Keep it on this device',
  'manager.consent.decline': 'Not now',
  'manager.form.add': 'Add an item',
  'manager.form.edit': 'Edit item',
  'manager.form.type': 'Type',
  'manager.form.concept': 'Description',
  'manager.form.amount': 'Amount in euros',
  'manager.form.do_not_know': 'I don’t know the amount',
  'manager.form.frequency': 'How often',
  'manager.form.pay_month': 'Which month? (optional)',
  'manager.form.first_pay_month':
    'Which month is the first payment of the year? (optional)',
  'manager.form.extra_month': 'Which month is extra payment {0}? (optional)',
  'manager.form.once_month': 'Which month? (optional)',
  'manager.form.unknown_month': 'No month assigned',
  'manager.form.more': 'More options',
  'manager.form.varies': 'The amount varies (it is approximate)',
  'manager.form.investment': 'It is investment',
  'manager.form.category': 'Category',
  'manager.form.from': 'From',
  'manager.form.until': 'Until',
  'manager.form.no_end': 'No end',
  'manager.form.save_another': 'Save and add another',
  'manager.form.delete': 'Delete this item',
  'manager.form.delete_warning':
    'What you recorded in other months is deleted too. If it has simply ended, set “Until” under More options.',
  'manager.form.delete_confirm': 'Yes, delete',
  'manager.form.need_concept': 'Enter a description.',
  'manager.form.need_amount':
    'Enter a valid amount or tick “I don’t know the amount”.',
  'manager.form.bad_end': '“Until” cannot be before “From”.',
  'manager.home.empty':
    'Add what comes in and what goes out. The monthly and yearly budgets build themselves.',
  'manager.home.add_income': 'Add income',
  'manager.home.add_expense': 'Add expense',
  'manager.home.short':
    'In {0} the plan does not cover expenses, debts and savings.',
  'manager.home.year': 'Year {0}',
  'manager.home.unassigned':
    'Payments with no month: {0}. They count in the year, not in any month.',
  'manager.budget.view': 'View by',
  'manager.budget.month': 'Month',
  'manager.budget.year': 'Year',
  'manager.budget.previous': 'Previous',
  'manager.budget.next': 'Next',
  'manager.budget.empty': 'Nothing is planned this month.',
  'manager.budget.approx': '(approx.)',
  'manager.budget.actual_is': 'Actual: {0}',
  'manager.budget.planned_is': 'Planned: {0}',
  'manager.budget.adjusted': 'Changed for this month only',
  'manager.budget.investment': 'Investment',
  'manager.budget.set_aside': 'To have it in time, set aside {0} a month.',
  'manager.budget.actual': 'Actual amount',
  'manager.budget.undo_adjustment': 'Back to the usual amount',
  'manager.budget.confirm_month': 'This month went as planned',
  'manager.budget.confirmed': 'Month confirmed.',
  'manager.budget.unassigned': 'No month assigned',
  'manager.budget.unassigned_note':
    'They count in the yearly total. Tap one to set its month.',
  'manager.budget.a_year': '{0} a year',
  'manager.budget.in_out': 'In {0} · Out {1} · Savings {2}',
  'manager.budget.short': 'The plan does not add up this month',
  'manager.budget.year_unassigned':
    'The yearly total includes payments with no month, which appear in no month.',
  'manager.settings.general': 'General',
  'manager.settings.language': 'Language',
  'manager.settings.scope': 'Type of budget',
  'manager.settings.from_assessment':
    'To copy figures from an assessment, complete one and use “Copy to my budget” on the diagnosis.',
  'manager.settings.storage': 'Where your data is',
  'manager.settings.persistent':
    'The browser has agreed to keep the data. Make backups anyway.',
  'manager.settings.not_persistent':
    'The browser may delete the data if space runs low or you do not use the site for a while.',
  'manager.backup.title': 'Encrypted backup',
  'manager.backup.last': 'Last download requested: {0}.',
  'manager.backup.never': 'You have not made a backup yet.',
  'manager.backup.explain':
    'If you forget the password, the backup cannot be recovered.',
  'manager.backup.password': 'Backup password',
  'manager.backup.repeat': 'Repeat the password',
  'manager.backup.short': 'The password needs at least {0} characters.',
  'manager.backup.mismatch': 'The passwords do not match.',
  'manager.backup.create': 'Save backup',
  'manager.backup.file': 'ENCLARO-backup-{0}',
  'manager.backup.done':
    'Download requested: {0}. Check that the file is in your downloads and keep it away from this device.',
  'manager.restore.title': 'Restore a backup',
  'manager.restore.choose': 'Backup file',
  'manager.restore.check': 'Check backup',
  'manager.restore.format': 'The file is not an ENCLARO backup.',
  'manager.restore.password':
    'Wrong password or altered file. Nothing has been changed.',
  'manager.restore.newer':
    'The backup is from a newer version. Update the application.',
  'manager.restore.invalid':
    'The backup holds invalid data. Nothing has been changed.',
  'manager.restore.summary':
    'Backup of {0} with {1} items. It will replace the {2} stored now.',
  'manager.restore.replace': 'Replace my data',
  'manager.restore.done': 'Backup restored.',
  'manager.erase.title': 'Delete everything',
  'manager.erase.explain':
    'Deletes the budget from this browser. Backups and PDFs you downloaded are not deleted.',
  'manager.erase.type': 'Type {0} to confirm',
  'manager.erase.word': 'DELETE',
  'manager.erase.button': 'Delete my budget',
  'manager.import.title': 'My budget (preview)',
  'manager.import.start': 'Copy to my budget',
  'manager.import.review':
    'Review what to copy. Unknown figures are not copied and no payment month is assigned.',
  'manager.import.nothing': 'There are no figures to copy.',
  'manager.import.existing':
    'Already in your budget. To change it, edit it there.',
  'manager.import.amount_of': 'Amount of {0}',
  'manager.import.range': '(between {0} and {1}: enter one figure)',
  'manager.import.need_amounts': 'Enter an amount on every ticked line.',
  'manager.import.confirm': 'Copy what is ticked',
  'manager.import.confirm_store': 'Keep on this device and copy',
  'manager.import.done': 'Copied: {0}. Replaced: {1}.',
  'manager.import.probable': 'You seem to have this already',
  'manager.import.keep': 'Keep what I have',
  'manager.import.replace':
    'Replace it with the copied one (name, amount and frequency)',
  'manager.import.both': 'Keep both',
  'manager.import.open': 'Open my budget (your answers are lost)',
  'home.health': 'Financial health',
  'home.health_text': 'Assessment, diagnosis and improvement plan.',
  'home.finances': 'My finances',
  'home.finances_text':
    'Monthly and annual budget, stored on this device only if you agree.',
  'home.finances_open': 'Open my finances',
  'about.role': 'Independent software developer',
  'about.location': 'Madrid, Spain',
  'about.website': 'Developer website',
  'about.github': 'GitHub profile',
  'about.help': 'Contact and support',
  'about.help_text':
    'The email only has the application name and version in its subject: ENCLARO adds none of your answers, figures or logs. Do not include anything you do not want to share.',
  'about.report': 'Report a problem',
  'about.suggest': 'Suggest an improvement',
  'about.information': 'Information',
  'about.privacy': 'Privacy policy',
  'about.privacy_assessment':
    'The assessment asks for no account, email or phone number. Answers stay only in the page’s memory and are lost when you reload or close it.',
  'about.privacy_device':
    'The assessment only stores your language on this device, if you choose one. The browser also keeps the application’s files so that it opens offline.',
  'about.privacy_nothing_sent':
    'There are no cookies, analytics or advertising, and ENCLARO sends your figures to no server.',
  'about.privacy_manager':
    '“My finances” stores the budget in this browser only if you agree. It is not encrypted; the backups you download are. You can erase it in Settings.',
  'about.privacy_files':
    'Reports and backups you download stay wherever you save them, outside ENCLARO’s control.',
  'about.privacy_hosting':
    'The web host receives page requests and may record the IP address, browser and path visited.',
  'about.privacy_mail':
    'If you send an email, the developer receives your address and what you write.',
  'about.privacy_review':
    'This text describes how the application works. It has not yet been reviewed by a legal professional.',
  'about.legal': 'Legal information',
  'about.legal_education':
    'ENCLARO offers educational information based on what you declare. It is not financial, legal or tax advice, and it recommends no products or investments.',
  'about.legal_pending':
    'No expert has reviewed the content yet. The legal notice is still to be prepared and reviewed.',
  'about.notes': 'Release notes',
  'about.note_assessment':
    'Assessment of personal and household finances, with diagnosis and improvement plan.',
  'about.note_report': 'PDF report created on your device.',
  'about.note_app': 'Installable app that works offline.',
  'about.note_languages': 'Spanish and English.',
  'about.note_manager':
    'My finances: monthly and annual budget, trends and encrypted backups.',
  'about.licences': 'Licences and acknowledgements',
  'about.licences_text':
    'ENCLARO uses these open-source components, with thanks to those who maintain them. Each keeps its own licence, in its original language.',
  'manager.import.intro':
    'Optional. You choose which figures to copy; your answers are not stored.',
  'site.how_page': 'Method and limits',
  'site.how_page_url': '/en/how-it-works/',
  'how.link': 'Method, sources and limits',
  'how.this_language': 'Read in English',
  'how.title': 'How ENCLARO calculates: method, sources and limits',
  'how.description':
    'What ENCLARO does, how it calculates with your figures, which official sources it relies on and what it cannot tell you.',
  'how.heading': 'How ENCLARO works',
  'how.purpose':
    'ENCLARO is a free web application for looking at your personal or household finances using your own figures. It asks for no sign-up and no bank connection. Your answers to the assessment are processed in your browser and are neither stored nor sent.',
  'how.features': 'What you can do',
  'how.feature_modes':
    'Assess your personal finances, your household’s or both.',
  'how.feature_diagnosis':
    'See a diagnosis that explains what stands out, from which data and what is still unknown.',
  'how.feature_plan': 'Read an improvement plan with educational options.',
  'how.feature_report': 'Save the report as a PDF from your device.',
  'how.feature_app': 'Install it and use it offline, in Spanish or English.',
  'how.method': 'Methodology',
  'how.method_rules':
    'Fixed rules: the same answers always give the same result. No artificial intelligence model takes part in the calculations.',
  'how.method_unknown':
    'What you do not know or prefer not to say never counts as zero. If a figure is missing, no total is presented as complete.',
  'how.method_split':
    'Shared spending and debts are not split equally unless you say so.',
  'how.method_no_score':
    'There is no overall score or risk rating, and no products or investments are recommended.',
  'how.calculations': 'Calculations',
  'how.calc_monthly': 'Monthly figure',
  'how.calc_monthly_text':
    'Each amount is turned into a yearly total according to how often it happens (for example, 52 weeks or 14 salary payments) and divided by 12 once, in cents.',
  'how.calc_flow': 'What is left each month',
  'how.calc_flow_text': 'Income minus spending and debt payments.',
  'how.calc_debt': 'Weight of debt',
  'how.calc_debt_text': 'Debt payments divided by income.',
  'how.calc_buffer': 'Months covered',
  'how.calc_buffer_text':
    'Available money divided by one month of essential spending, with and without debt payments.',
  'how.calc_worth': 'Net worth',
  'how.calc_worth_text': 'What you own minus what you owe.',
  'how.sources': 'Official sources',
  'how.sources_text':
    'Some warnings use indicative values: debt payments above {0}% of income, housing above {1}% or available money for less than {2} months. The Bank of Spain measures the first two against gross income and ENCLARO collects net income, so they only serve as warnings. Everything else is arithmetic on what you declare.',
  'how.sources_checked': 'Sources checked on 29 December 2026.',
  'how.limits': 'Limits',
  'how.limit_review': 'No expert has reviewed the content yet.',
  'how.limit_declared':
    'The result depends on the figures you enter; ENCLARO does not check them.',
  'how.limit_spain':
    'It is designed for Spain: euros and Spanish references and support, in English too.',
  'legal.rights': 'All rights reserved.',
};
