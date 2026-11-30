/**
 * Odstęp przed kolejną próbą połączenia z Realtime (0.5.0). Na starcie ligi serwer może
 * dojść do limitu połączeń — setki overlayów ponawiających co równe 60 s tylko to
 * pogarszały. Teraz: 60 s, potem dwa razy dłużej aż do 15 min, ±30% losowo, żeby
 * klienci się rozjechali w czasie.
 */
export const RECONNECT_BASE_MS = 60_000;
export const RECONNECT_MAX_MS = 15 * 60_000;
export const RECONNECT_JITTER = 0.3;

/** `attempt` liczone od 0; `random` w [0, 1) — w testach podawany ręcznie. */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const step = Number.isFinite(attempt) ? Math.max(0, Math.floor(attempt)) : 0;
  const base = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** Math.min(step, 30));
  const factor = 1 + RECONNECT_JITTER * (2 * random() - 1);
  return Math.round(base * factor);
}
