import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { PanelCommand } from '@shared/ipc';
import { useAppState } from '../lib/hooks';
import { areaLabel } from '../lib/format';
import { UpdateRequired, logo } from '../components/common';
import { ContractList } from './ContractList';
import { ContractDetail } from './ContractDetail';
import { RequestForm } from './RequestForm';
import { MyContracts } from './MyContracts';
import { ThreadList } from './ThreadList';
import { ThreadDetail } from './ThreadDetail';
import { AskForm } from './AskForm';
import { Toasts } from './Toasts';
import { LeagueBanner } from './LeagueBanner';
import { Interactive } from '../components/Interactive';
import { STORAGE_KEY, useDraggable } from '../lib/use-draggable';
import { panelLayoutOf, panelSideOf, type PanelLayoutId } from '@shared/settings';

export type Tab = 'requests' | 'mine' | 'questions';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'requests', label: 'Kontrakty', icon: '⚔' },
  { id: 'mine', label: 'Moje', icon: '★' },
  { id: 'questions', label: 'Pytania', icon: '?' },
];

/**
 * Układy panelu (0.4.0). Przesuwać da się tylko pływające okna — pasek boczny i dolna
 * konsola są przyklejone do krawędzi ekranu. `width` służy do przycinania pozycji.
 */
const LAYOUT_DRAG: Record<PanelLayoutId, { draggable: boolean; key: string; width: number }> = {
  classic: { draggable: true, key: STORAGE_KEY, width: 690 },
  compact: { draggable: true, key: `${STORAGE_KEY}.compact`, width: 460 },
  sidebar: { draggable: false, key: `${STORAGE_KEY}.sidebar`, width: 600 },
  drawer: { draggable: false, key: `${STORAGE_KEY}.drawer`, width: 1200 },
};

export type Screen =
  | { kind: 'tab' }
  | { kind: 'contract'; id: string }
  | { kind: 'thread'; id: string }
  | { kind: 'request'; categoryId?: string; itemText?: string | null; offer?: boolean }
  | { kind: 'item-not-found' }
  | { kind: 'ask' };

export function OverlayApp() {
  const state = useAppState();
  const [tab, setTab] = useState<Tab>('requests');
  const [screen, setScreen] = useState<Screen>({ kind: 'tab' });
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(
    () =>
      window.overlay.on('panel', (command: PanelCommand) => {
        if (command.kind === 'list') setScreen({ kind: 'tab' });
        else if (command.kind === 'contract') setScreen({ kind: 'contract', id: command.id });
        else if (command.kind === 'item-not-found') setScreen({ kind: 'item-not-found' });
        else
          setScreen({
            kind: 'request',
            categoryId: command.categoryId,
            itemText: command.itemText ?? null,
            offer: command.offer ?? false,
          });
      }),
    [],
  );

  const hide = useCallback(() => void window.overlay.setPanelVisible(false), []);

  useEffect(() => {
    if (!state?.panelVisible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state?.panelVisible, hide]);

  // Do dziennika: gdzie panel faktycznie się narysował (diagnoza „skrót nic nie pokazuje”).
  const panelVisible = state?.panelVisible ?? false;
  useEffect(() => {
    if (!panelVisible) return;
    const frame = requestAnimationFrame(() => {
      const rect = document.querySelector('.panel')?.getBoundingClientRect();
      console.info(
        '[pe] panel',
        JSON.stringify({ layout: document.documentElement.dataset.layout, rect: rect ? { x: rect.x, y: rect.y, w: rect.width, h: rect.height } : null, viewport: [innerWidth, innerHeight] }),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [panelVisible]);

  // Hook przed wcześniejszym `return` — inaczej przy pierwszym stanie React wywraca
  // nakładkę (różna liczba hooków; tak zepsuło się Alt+H w 0.1.1).
  const layout = panelLayoutOf(state?.settings.panelLayout);
  const side = panelSideOf(state?.settings.panelSide);
  const dragConfig = LAYOUT_DRAG[layout];
  const panelDrag = useDraggable(() => void window.overlay.setInteractive(true), dragConfig.key, dragConfig.width);

  // Okienka powiadomień ustępują miejsca panelowi przyklejonemu do krawędzi.
  useEffect(() => {
    document.documentElement.dataset.layout = layout;
    document.documentElement.dataset.side = side;
  }, [layout, side]);

  if (!state) return null;

  const openContract = (id: string) => setScreen({ kind: 'contract', id });
  const back = () => setScreen({ kind: 'tab' });
  const where = areaLabel(state.area?.name ?? null, state.area?.level ?? null);
  const league = state.settings.league ?? 'bez ligi';
  const showUpdate = Boolean(state.updateAvailable) && !updateDismissed && !state.updateRequired;
  const showLeague = Boolean(state.leagueSuggestion && state.settings.league) && !state.updateRequired;

  let body: ReactNode;
  if (state.updateRequired) {
    body = <UpdateRequired minVersion={state.updateRequired.minVersion} version={state.version} />;
  } else if (screen.kind === 'contract') {
    body = <ContractDetail id={screen.id} state={state} onBack={back} />;
  } else if (screen.kind === 'thread') {
    body = <ThreadDetail id={screen.id} state={state} onBack={back} />;
  } else if (screen.kind === 'request') {
    body = (
      <RequestForm
        key={`${screen.categoryId ?? ''}-${screen.itemText?.length ?? 0}-${screen.offer ? 'o' : 'r'}`}
        state={state}
        initialCategory={screen.categoryId}
        itemText={screen.itemText ?? null}
        initialOffer={screen.offer ?? false}
        onBack={back}
        onOpenContract={openContract}
      />
    );
  } else if (screen.kind === 'item-not-found') {
    body = (
      <div className="stack">
        <h2>Nie znaleziono przedmiotu</h2>
        <p>
          W schowku nie ma tekstu przedmiotu z gry. Najedź kursorem na przedmiot w grze i naciśnij{' '}
          {state.settings.shortcuts.askItem} jeszcze raz.
        </p>
        <button onClick={back}>Wróć do listy</button>
      </div>
    );
  } else if (screen.kind === 'ask') {
    body = <AskForm state={state} onBack={back} onCreated={(id) => setScreen({ kind: 'thread', id })} />;
  } else if (tab === 'requests') {
    body = <ContractList state={state} onOpen={openContract} onRequest={(kind) => setScreen({ kind: 'request', offer: kind === 'offer' })} />;
  } else if (tab === 'mine') {
    body = <MyContracts state={state} onOpen={openContract} />;
  } else {
    body = (
      <ThreadList state={state} onOpen={(id) => setScreen({ kind: 'thread', id })} onAsk={() => setScreen({ kind: 'ask' })} />
    );
  }

  return (
    <>
      <Toasts
        soundEnabled={state.settings.soundEnabled}
        sound={state.settings.notificationSound}
        volume={state.settings.soundVolume}
        onOpenContract={(id) => {
          void window.overlay.setPanelVisible(true);
          openContract(id);
        }}
        onOpenPanel={() => void window.overlay.setPanelVisible(true)}
      />
      {state.panelVisible && (
        <Interactive
          className={`panel layout-${layout} side-${side}`}
          style={dragConfig.draggable ? panelDrag.style : undefined}
        >
          <div
            className={`panel-brand ${dragConfig.draggable ? 'draggable' : ''}`}
            title={dragConfig.draggable ? 'Przeciągnij, żeby przesunąć panel · dwuklik przywraca miejsce' : undefined}
            {...(dragConfig.draggable ? panelDrag.handlers : {})}
          >
            <img src={logo} alt="" />
            <span className="title">Projekt Exile</span>
            <span className="badge">{league}</span>
          </div>
          <div className="panel-actions">
            <button className="ghost" title="Ustawienia" onClick={() => void window.overlay.openSettings()}>
              <span className="btn-icon" aria-hidden="true">
                ⚙
              </span>
              <span className="btn-label">Ustawienia</span>
            </button>
            <button className="ghost" title="Ukryj (Esc)" aria-label="Ukryj" onClick={hide}>
              ✕
            </button>
          </div>
          <div className="panel-area">
            <span className="area-chip league-chip" title="Liga">
              {league}
            </span>
            <span className={`area-chip ${where ? '' : 'unknown'}`} title="Obszar z logu gry">
              📍 {where ?? 'Obszar nieznany — wskaż Client.txt w ustawieniach'}
            </span>
            {state.character && (
              <span className="area-chip">
                {state.character.name} · {state.character.level} lvl
              </span>
            )}
            {!state.paired && <span className="area-chip warn">tryb podglądu</span>}
          </div>
          {(showUpdate || showLeague) && (
            <div className="panel-notices">
              {showLeague && state.leagueSuggestion && state.settings.league && (
                <LeagueBanner suggestion={state.leagueSuggestion} current={state.settings.league} />
              )}
              {showUpdate && (
                <div className="update-bar" role="status">
                  <span>
                    ⬆ Nowa wersja <strong>{state.updateAvailable}</strong>
                  </span>
                  <span className="row tight">
                    <button
                      className="primary small-button"
                      disabled={installing}
                      onClick={() => {
                        setInstalling(true);
                        void window.overlay.installUpdate();
                      }}
                    >
                      {installing ? 'Pobieranie…' : 'Zainstaluj'}
                    </button>
                    <button className="ghost small-button" onClick={() => setUpdateDismissed(true)}>
                      Później
                    </button>
                  </span>
                </div>
              )}
            </div>
          )}
          {/* W układzie klasycznym zakładki są tylko na liście; w pozostałych to stałe menu. */}
          {(screen.kind === 'tab' || layout !== 'classic') && !state.updateRequired && (
            <nav className="tabs" aria-label="Zakładki">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  className={screen.kind === 'tab' && tab === t.id ? 'active' : ''}
                  aria-current={screen.kind === 'tab' && tab === t.id ? 'page' : undefined}
                  title={t.label}
                  onClick={() => {
                    setTab(t.id);
                    setScreen({ kind: 'tab' });
                  }}
                >
                  <span className="tab-icon" aria-hidden="true">
                    {t.icon}
                  </span>
                  <span className="tab-label">{t.label}</span>
                </button>
              ))}
            </nav>
          )}
          <div className="panel-body">{body}</div>
        </Interactive>
      )}
    </>
  );
}
