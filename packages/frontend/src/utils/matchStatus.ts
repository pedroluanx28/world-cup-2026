import type { MatchStatus } from '../types';

export function getLiveLabel(status: MatchStatus): string {
  if (status.type.name === 'STATUS_HALFTIME') return 'Intervalo';
  const clock = status.clock ?? '';
  return clock && clock !== "0'" ? clock : 'AO VIVO';
}

export function isHalftime(status: MatchStatus): boolean {
  return status.type.name === 'STATUS_HALFTIME';
}
