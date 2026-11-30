import type { LeaguesResponse } from './api-types';

/**
 * Podpowiedź nowej ligi (0.5.0). Na starcie ligi gracz z zapisaną starą ligą widzi
 * pustą listę kontraktów — overlay proponuje przełączenie. Serwer podaje bieżącą ligę
 * w `current` (starszy serwer tego pola nie wysyła — wtedy nic nie proponujemy).
 */
export interface LeagueSuggestion {
  /** Id ligi do przełączenia (to samo, co zapisuje wybór w ustawieniach). */
  league: string;
  /** Nazwa do pokazania; gdy serwer jej nie podał — id. */
  name: string;
  /** Wybranej ligi nie ma już na liście serwera. */
  ended: boolean;
}

/** Liga hardcore: „HC …”, „Hardcore …” albo „… Hardcore …”. */
export function isHardcoreLeague(league: string): boolean {
  return /^HC\b/i.test(league) || /hardcore/i.test(league);
}

export function suggestLeague(
  selected: string | null,
  response: Partial<LeaguesResponse> | null | undefined,
  dismissed: string | null,
): LeagueSuggestion | null {
  if (!selected || !response?.current || typeof response.current !== 'object') return null;
  const target = isHardcoreLeague(selected) ? response.current.hardcore : response.current.softcore;
  if (typeof target !== 'string' || !target || target === selected || target === dismissed) return null;
  const leagues = Array.isArray(response.leagues) ? response.leagues : [];
  const name = leagues.find((l) => l?.id === target)?.name;
  return {
    league: target,
    name: typeof name === 'string' && name ? name : target,
    ended: !leagues.some((l) => l?.id === selected),
  };
}

/** Okienko nad grą — widać je także przy ukrytym panelu. */
export function leagueSuggestionNotice(
  suggestion: LeagueSuggestion,
  selected: string,
  panelShortcut: string,
): { title: string; message: string } {
  const hint = `Otwórz panel (${panelShortcut}), żeby się przełączyć.`;
  return suggestion.ended
    ? {
        title: `Liga ${selected} się skończyła`,
        message: `Wystartowała liga ${suggestion.name}. ${hint}`,
      }
    : {
        title: `Wystartowała liga ${suggestion.name}`,
        message: `Twoje kontrakty i lista są teraz w lidze ${selected}. ${hint}`,
      };
}
