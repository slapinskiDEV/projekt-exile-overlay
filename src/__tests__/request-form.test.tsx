// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AppState } from '@shared/ipc';
import { RequestForm } from '../renderer/src/overlay/RequestForm';

afterEach(cleanup);

const state = {
  paired: true,
  settings: { league: 'Dawn', nick: '', shortcuts: {} },
  area: { name: 'Przejście Zdrajcy', level: 22 },
} as unknown as AppState;

(window as unknown as { overlay: unknown }).overlay = new Proxy({} as Record<string, unknown>, {
  get: () => () => new Promise(() => {}),
});

/** 0.3.0 — rodzaj wynika z przycisku na liście; formularz nie pyta o niego drugi raz. */
describe('RequestForm', () => {
  it('„Zaoferuj pomoc” otwiera ofertę bez ponownego wyboru rodzaju', () => {
    render(<RequestForm state={state} itemText={null} initialOffer onBack={() => {}} onOpenContract={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Zaoferuj pomoc' })).toBeTruthy();
    expect(screen.queryByText('Potrzebuję pomocy')).toBeNull();
    expect(screen.getByRole('radiogroup', { name: 'Miejsca' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Wystaw ofertę' })).toBeTruthy();
  });

  it('prośba nie pyta o miejsca; link zmienia rodzaj w razie pomyłki', () => {
    render(<RequestForm state={state} itemText={null} onBack={() => {}} onOpenContract={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Poproś o pomoc' })).toBeTruthy();
    expect(screen.queryByRole('radiogroup', { name: 'Miejsca' })).toBeNull();
    fireEvent.click(screen.getByText('Chcę jednak zaoferować pomoc'));
    expect(screen.getByRole('heading', { name: 'Zaoferuj pomoc' })).toBeTruthy();
  });

  it('płatna bez waluty nie daje się wysłać i mówi dlaczego', () => {
    render(<RequestForm state={state} itemText={null} onBack={() => {}} onOpenContract={() => {}} />);
    fireEvent.change(screen.getByLabelText('Czego potrzebujesz?'), { target: { value: 'Pomoc z bossem' } });
    expect((screen.getByRole('button', { name: 'Wyślij prośbę' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByText('Za currency'));
    expect(screen.getByText('Wybierz walutę albo zaznacz „Darmowo”.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Wyślij prośbę' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('obszar bierze z gry i nie pokazuje go w formularzu (0.5.1)', () => {
    let sent: { area: string | null; areaLevel: number | null } | null = null;
    const overlay = (window as unknown as { overlay: Record<string, unknown> }).overlay;
    (window as unknown as { overlay: unknown }).overlay = new Proxy({} as Record<string, unknown>, {
      get: (_t, key) =>
        key === 'createContract'
          ? (input: typeof sent) => {
              sent = input;
              return new Promise(() => {});
            }
          : () => new Promise(() => {}),
    });
    render(<RequestForm state={state} itemText={null} onBack={() => {}} onOpenContract={() => {}} />);
    expect(screen.queryByText(/Przejście Zdrajcy/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Czego potrzebujesz?'), { target: { value: 'Pomoc z bossem' } });
    fireEvent.click(screen.getByRole('button', { name: 'Wyślij prośbę' }));
    expect(sent).toMatchObject({ area: 'Przejście Zdrajcy', areaLevel: 22 });
    (window as unknown as { overlay: unknown }).overlay = overlay;
  });

  it('przedmiot da się wkleić ze schowka w trakcie wypełniania (0.5.2)', async () => {
    const overlay = (window as unknown as { overlay: unknown }).overlay;
    let clip: string | null = null;
    (window as unknown as { overlay: unknown }).overlay = new Proxy({} as Record<string, unknown>, {
      get: (_t, key) => (key === 'readItemFromClipboard' ? async () => clip : () => new Promise(() => {})),
    });
    render(<RequestForm state={state} itemText={null} onBack={() => {}} onOpenContract={() => {}} />);
    fireEvent.click(screen.getByText('📋 Wklej przedmiot ze schowka'));
    expect(await screen.findByText(/W schowku nie ma przedmiotu z gry/)).toBeTruthy();
    clip = 'Item Class: Rings\nRarity: Rare\nGale Loop\nRuby Ring\n--------\nCorrupted';
    fireEvent.click(screen.getByText('📋 Wklej przedmiot ze schowka'));
    expect(await screen.findByText('Gale Loop')).toBeTruthy();
    expect(screen.getByText('Skażony')).toBeTruthy();
    fireEvent.click(screen.getByText('Usuń przedmiot'));
    expect(screen.queryByText('Gale Loop')).toBeNull();
    (window as unknown as { overlay: unknown }).overlay = overlay;
  });
});
