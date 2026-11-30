import { describe, expect, it } from 'vitest';
import { isHardcoreLeague, leagueSuggestionNotice, suggestLeague } from '@shared/league-suggestion';

const leagues = [
  { id: 'Standard', name: 'Standard' },
  { id: 'Hardcore', name: 'Hardcore' },
  { id: 'Dawn', name: 'Dawn of the Hunt' },
  { id: 'HC Dawn', name: 'HC Dawn of the Hunt' },
  { id: 'Fate', name: 'Fate of the Vaal' },
  { id: 'HC Fate', name: 'HC Fate of the Vaal' },
];
const current = { softcore: 'Fate', hardcore: 'HC Fate' };

describe('isHardcoreLeague', () => {
  it('recognises hardcore names', () => {
    expect(isHardcoreLeague('HC Dawn')).toBe(true);
    expect(isHardcoreLeague('hc Dawn')).toBe(true);
    expect(isHardcoreLeague('Hardcore')).toBe(true);
    expect(isHardcoreLeague('Dawn Hardcore SSF')).toBe(true);
    expect(isHardcoreLeague('Dawn')).toBe(false);
    expect(isHardcoreLeague('HCDawn')).toBe(false);
    expect(isHardcoreLeague('Standard')).toBe(false);
  });
});

describe('suggestLeague', () => {
  it('suggests the new softcore league to a softcore player', () => {
    expect(suggestLeague('Dawn', { leagues, current }, null)).toEqual({ league: 'Fate', name: 'Fate of the Vaal', ended: false });
  });

  it('suggests the hardcore version to a hardcore player', () => {
    expect(suggestLeague('HC Dawn', { leagues, current }, null)).toEqual({
      league: 'HC Fate',
      name: 'HC Fate of the Vaal',
      ended: false,
    });
    expect(suggestLeague('Hardcore', { leagues, current }, null)?.league).toBe('HC Fate');
  });

  it('marks the old league as ended when the server no longer lists it', () => {
    const withoutDawn = leagues.filter((l) => l.id !== 'Dawn');
    expect(suggestLeague('Dawn', { leagues: withoutDawn, current }, null)).toMatchObject({ league: 'Fate', ended: true });
  });

  it('falls back to the id when the target has no name on the list', () => {
    expect(suggestLeague('Dawn', { leagues, current: { softcore: 'Nowa', hardcore: null } }, null)).toMatchObject({
      league: 'Nowa',
      name: 'Nowa',
    });
  });

  it('suggests nothing between league starts (server sends nulls)', () => {
    const quiet = { softcore: null, hardcore: null };
    expect(suggestLeague('Dawn', { leagues, current: quiet }, null)).toBeNull();
    expect(suggestLeague('HC Dawn', { leagues, current: quiet }, null)).toBeNull();
  });

  it('suggests nothing when only the other mode has a new league', () => {
    expect(suggestLeague('HC Dawn', { leagues, current: { softcore: 'Fate', hardcore: null } }, null)).toBeNull();
    expect(suggestLeague('Dawn', { leagues, current: { softcore: null, hardcore: 'HC Fate' } }, null)).toBeNull();
  });

  it('suggests nothing for an older server without `current`', () => {
    expect(suggestLeague('Dawn', { leagues }, null)).toBeNull();
    expect(suggestLeague('Dawn', null, null)).toBeNull();
  });

  it('suggests nothing when already there, dismissed or no league chosen', () => {
    expect(suggestLeague('Fate', { leagues, current }, null)).toBeNull();
    expect(suggestLeague('HC Fate', { leagues, current }, null)).toBeNull();
    expect(suggestLeague('Dawn', { leagues, current }, 'Fate')).toBeNull();
    expect(suggestLeague(null, { leagues, current }, null)).toBeNull();
  });

  it('suggests again once a later league replaces the dismissed one', () => {
    expect(suggestLeague('Dawn', { leagues, current: { softcore: 'Next', hardcore: null } }, 'Fate')?.league).toBe('Next');
  });

  it('ignores a malformed `current`', () => {
    expect(suggestLeague('Dawn', { leagues, current: 'Fate' as never }, null)).toBeNull();
    expect(suggestLeague('Dawn', { leagues, current: { softcore: 42, hardcore: null } as never }, null)).toBeNull();
  });
});

describe('leagueSuggestionNotice', () => {
  it('names the new league and the shortcut', () => {
    const notice = leagueSuggestionNotice({ league: 'Fate', name: 'Fate of the Vaal', ended: false }, 'Dawn', 'Alt+H');
    expect(notice.title).toBe('Wystartowała liga Fate of the Vaal');
    expect(notice.message).toContain('Otwórz panel (Alt+H)');
  });

  it('says the old league ended', () => {
    const notice = leagueSuggestionNotice({ league: 'Fate', name: 'Fate of the Vaal', ended: true }, 'Dawn', 'Alt+J');
    expect(notice.title).toBe('Liga Dawn się skończyła');
    expect(notice.message).toBe('Wystartowała liga Fate of the Vaal. Otwórz panel (Alt+J), żeby się przełączyć.');
  });
});
