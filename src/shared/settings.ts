import type { OverlayProfile } from './api-types';
import { DEFAULT_SHORTCUTS, type ShortcutMap } from './shortcuts';

/** Ustawienia zapisane w `settings.json` w katalogu danych aplikacji. */
export interface StoredSettings {
  /** Gracz zobaczył ekran prywatności i kliknął „Rozumiem”. */
  privacyAccepted: boolean;
  /** Kreator pierwszego uruchomienia zakończony. */
  setupDone: boolean;
  league: string | null;
  /** `paired` — konto połączone, `preview` — tylko podgląd. */
  mode: 'paired' | 'preview' | null;
  nick: string;
  clientTxtPath: string | null;
  shortcuts: ShortcutMap;
  soundEnabled: boolean;
  /** Dźwięk powiadomień i głośność 0–100 (0.3.4). */
  notificationSound: NotificationSoundId;
  soundVolume: number;
  /** Zakończone kontrakty schowane przez gracza w zakładce „Moje” (0.3.4). */
  hiddenContracts: string[];
  /** Układ panelu nad grą (0.4.0) i krawędź ekranu dla paska bocznego. */
  panelLayout: PanelLayoutId;
  panelSide: PanelSide;
  /** Nowa liga, przy której gracz kliknął „Zostaję” (0.5.0) — nie proponujemy jej ponownie. */
  dismissedLeague: string | null;
  profile: OverlayProfile | null;
  /** Token urządzenia zaszyfrowany `safeStorage` (base64). */
  tokenEncrypted: string | null;
  /** Token jawnym tekstem — tylko gdy system nie udostępnia szyfrowania. */
  tokenPlain: string | null;
}

/** Dźwięki powiadomień do wyboru w ustawieniach (0.3.4). */
export const NOTIFICATION_SOUNDS = [
  { id: 'classic', label: 'Klasyczny' },
  { id: 'bell', label: 'Ping' },
  { id: 'crystal', label: 'Arpeggio' },
  { id: 'gong', label: 'Bęben' },
  { id: 'coin', label: 'Moneta' },
  { id: 'fanfare', label: 'Akord' },
  { id: 'drop', label: 'Kropla' },
  { id: 'rune', label: 'Pytanie' },
  { id: 'pulse', label: 'Puls' },
  { id: 'alarm', label: 'Alarm' },
] as const;

export type NotificationSoundId = (typeof NOTIFICATION_SOUNDS)[number]['id'];

export function isNotificationSound(value: unknown): value is NotificationSoundId {
  return NOTIFICATION_SOUNDS.some((s) => s.id === value);
}

export function clampVolume(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.min(100, Math.max(0, value))) : fallback;
}

/**
 * Układy panelu (0.4.0) — te same kolory i czcionka, inne rozmieszczenie: gdzie stoi
 * panel, jak duży jest i gdzie są zakładki.
 */
export const PANEL_LAYOUTS = [
  {
    id: 'classic',
    label: 'Klasyczny',
    hint: 'Pływające okno w rogu ekranu, zakładki pod paskiem. Przesuwasz je za tytuł.',
  },
  {
    id: 'compact',
    label: 'Kompaktowy',
    hint: 'Wąskie okno z zakładkami w pasku tytułu i mniejszym tekstem — najmniej zasłania grę.',
  },
  {
    id: 'sidebar',
    label: 'Pasek boczny',
    hint: 'Panel na całą wysokość przy krawędzi ekranu, zakładki w pionowej szynie, obszar na dole.',
  },
  {
    id: 'drawer',
    label: 'Dolna konsola',
    hint: 'Szeroki pas u dołu ekranu z menu po lewej — kontrakty w kilku kolumnach naraz.',
  },
] as const;

export type PanelLayoutId = (typeof PANEL_LAYOUTS)[number]['id'];
export type PanelSide = 'left' | 'right';

export function isPanelLayout(value: unknown): value is PanelLayoutId {
  return PANEL_LAYOUTS.some((l) => l.id === value);
}

/** Układ do narysowania — nieznana albo brakująca wartość to układ klasyczny. */
export function panelLayoutOf(value: unknown): PanelLayoutId {
  return isPanelLayout(value) ? value : 'classic';
}

export function panelSideOf(value: unknown): PanelSide {
  return value === 'left' ? 'left' : 'right';
}

/** Ile schowanych kontraktów pamiętamy — starsze i tak nie wracają w „Moje”. */
export const MAX_HIDDEN_CONTRACTS = 200;

export const DEFAULT_SETTINGS: StoredSettings = {
  privacyAccepted: false,
  setupDone: false,
  league: null,
  mode: null,
  nick: '',
  clientTxtPath: null,
  shortcuts: DEFAULT_SHORTCUTS,
  soundEnabled: true,
  notificationSound: 'classic',
  soundVolume: 60,
  hiddenContracts: [],
  panelLayout: 'classic',
  panelSide: 'right',
  dismissedLeague: null,
  profile: null,
  tokenEncrypted: null,
  tokenPlain: null,
};

/** Wczytane z dysku dane łączone z domyślnymi — odporne na stary albo zepsuty plik. */
export function mergeSettings(raw: unknown): StoredSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const value = raw as Partial<Record<keyof StoredSettings, unknown>>;
  const str = (v: unknown, fallback: string | null) => (typeof v === 'string' ? v : fallback);
  const shortcuts = value.shortcuts && typeof value.shortcuts === 'object' ? (value.shortcuts as Partial<ShortcutMap>) : {};
  return {
    privacyAccepted: value.privacyAccepted === true,
    setupDone: value.setupDone === true,
    league: str(value.league, null),
    mode: value.mode === 'paired' || value.mode === 'preview' ? value.mode : null,
    nick: str(value.nick, '') ?? '',
    clientTxtPath: str(value.clientTxtPath, null),
    shortcuts: {
      togglePanel: typeof shortcuts.togglePanel === 'string' ? shortcuts.togglePanel : DEFAULT_SHORTCUTS.togglePanel,
      requestHelp: typeof shortcuts.requestHelp === 'string' ? shortcuts.requestHelp : DEFAULT_SHORTCUTS.requestHelp,
      offerHelp: typeof shortcuts.offerHelp === 'string' ? shortcuts.offerHelp : DEFAULT_SHORTCUTS.offerHelp,
      askItem: typeof shortcuts.askItem === 'string' ? shortcuts.askItem : DEFAULT_SHORTCUTS.askItem,
    },
    soundEnabled: value.soundEnabled !== false,
    notificationSound: isNotificationSound(value.notificationSound) ? value.notificationSound : 'classic',
    soundVolume: clampVolume(value.soundVolume, 60),
    hiddenContracts: Array.isArray(value.hiddenContracts)
      ? value.hiddenContracts.filter((id): id is string => typeof id === 'string').slice(-MAX_HIDDEN_CONTRACTS)
      : [],
    panelLayout: panelLayoutOf(value.panelLayout),
    panelSide: panelSideOf(value.panelSide),
    dismissedLeague: str(value.dismissedLeague, null),
    profile: value.profile && typeof value.profile === 'object' ? (value.profile as OverlayProfile) : null,
    tokenEncrypted: str(value.tokenEncrypted, null),
    tokenPlain: str(value.tokenPlain, null),
  };
}

/** Ustawienia widoczne dla interfejsu — bez tokenu. */
export type PublicSettings = Omit<StoredSettings, 'tokenEncrypted' | 'tokenPlain'>;

export function toPublicSettings(settings: StoredSettings): PublicSettings {
  const { tokenEncrypted: _e, tokenPlain: _p, ...rest } = settings;
  return rest;
}
