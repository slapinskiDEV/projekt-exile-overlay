// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import pkg from '../../package.json';
import { CHANGELOG as LIST } from '@shared/changelog';
import { compareVersions } from '@shared/version';
import { Changelog } from '../renderer/src/settings/fields';

const CHANGELOG = LIST as Array<NonNullable<(typeof LIST)[number]>>;
const newest = CHANGELOG[0]!;
const oldest = CHANGELOG[CHANGELOG.length - 1]!;

describe('Co nowego', () => {
  it('ma wpis dla bieżącej wersji z package.json', () => {
    expect(newest.version).toBe(pkg.version);
  });

  it('wersje idą od najnowszej, bez powtórzeń, każda z treścią i datą', () => {
    for (let i = 1; i < CHANGELOG.length; i++) {
      expect(compareVersions(CHANGELOG[i - 1]!.version, CHANGELOG[i]!.version)).toBeGreaterThan(0);
    }
    for (const entry of CHANGELOG) {
      expect(entry.changes.length).toBeGreaterThan(0);
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('pokazuje najnowsze, oznacza wersję gracza i rozwija starsze', () => {
    render(<Changelog version={newest.version} />);
    expect(screen.getByText(`Wersja ${newest.version}`)).toBeTruthy();
    expect(screen.getByText('Twoja wersja')).toBeTruthy();
    expect(screen.queryByText(`Wersja ${oldest.version}`)).toBeNull();
    fireEvent.click(screen.getByText(/Pokaż starsze wersje/));
    expect(screen.getByText(`Wersja ${oldest.version}`)).toBeTruthy();
  });
});
