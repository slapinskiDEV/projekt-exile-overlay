import { useState } from 'react';
import type { LeagueSuggestion } from '@shared/league-suggestion';

/**
 * Pasek nowej ligi (0.5.0): „Przełącz” zapisuje ligę, „Zostaję” zapamiętuje odmowę.
 * W obu przypadkach proces główny przelicza podpowiedź i pasek znika.
 */
export function LeagueBanner({ suggestion, current }: { suggestion: LeagueSuggestion; current: string }) {
  const [busy, setBusy] = useState(false);
  const choose = (patch: { league: string } | { dismissedLeague: string }) => {
    setBusy(true);
    void window.overlay.updateSettings(patch).finally(() => setBusy(false));
  };
  return (
    <div className="league-bar" role="status">
      <span>
        {suggestion.ended ? `Liga ${current} się skończyła. Wystartowała ` : 'Wystartowała liga '}
        <strong>{suggestion.name}</strong>
        {suggestion.ended ? '.' : ` — Twoje kontrakty i lista są teraz w lidze ${current}.`}
      </span>
      <span className="row tight">
        <button className="primary small-button" disabled={busy} onClick={() => choose({ league: suggestion.league })}>
          Przełącz na {suggestion.name}
        </button>
        <button className="ghost small-button" disabled={busy} onClick={() => choose({ dismissedLeague: suggestion.league })}>
          Zostaję
        </button>
      </span>
    </div>
  );
}
