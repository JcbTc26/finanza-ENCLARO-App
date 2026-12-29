import type { Questionnaire } from '../../lib/questionnaire/engine';

/** A home with several adults: what is on screen may not be only theirs. */
export const shared = ({ facts }: Questionnaire) =>
  facts.mode !== 'personal' && facts.adults.length > 1;
