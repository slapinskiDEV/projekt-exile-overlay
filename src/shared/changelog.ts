/**
 * Co nowego w kolejnych wersjach — pokazywane w Ustawieniach → „Co nowego”.
 *
 * Pisane dla graczy, nie dla programistów: co się zmieniło z ich perspektywy, bez nazw
 * plików i szczegółów technicznych. Przy każdym wydaniu dopisz wpis na górze — test
 * pilnuje, żeby wersja z `package.json` miała swój wpis.
 */

export type ChangeKind = 'new' | 'fix';

export interface ChangelogEntry {
  version: string;
  /** Data wydania, RRRR-MM-DD. */
  date: string;
  changes: Array<{ kind: ChangeKind; text: string }>;
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.7.0',
    date: '2026-12-02',
    changes: [
      {
        kind: 'new',
        text: 'Nowy instalator: jedno ciemne okno w stylu overlaya, przycisk „Zainstaluj” i złoty pasek postępu — po instalacji overlay uruchamia się sam.',
      },
    ],
  },
  {
    version: '0.6.2',
    date: '2026-12-02',
    changes: [
      {
        kind: 'fix',
        text: 'Affiks dodany przez skażenie (Vaal Orb) jest czerwony i ma nad sobą „Corruption” — wcześniej na skażonym przedmiocie czerwone było tylko „Skażony” na dole.',
      },
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-01',
    changes: [
      {
        kind: 'fix',
        text: 'Nad zbezczeszczonym affiksem jest mały napis „Desecration” — z imieniem władcy otchłani (Kurgal, Amanamu, Ulaman), gdy da się je odczytać — a nad skażonym „Corruption”.',
      },
      { kind: 'fix', text: 'Instalator ma wygląd overlaya: ciemne ekrany z logo i czcionką strony, wszystko po polsku.' },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-01',
    changes: [
      {
        kind: 'new',
        text: 'W prośbie i ofercie jest przycisk „Wklej przedmiot ze schowka”: skopiuj przedmiot w grze (Ctrl+C) i wklej go w trakcie wypełniania — bez zaczynania od nowa przez Alt+C.',
      },
      {
        kind: 'fix',
        text: 'Na karcie przedmiotu zbezczeszczone affiksy są zielone, a skażenie czerwone — od razu widać, który to który.',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-12-01',
    changes: [
      { kind: 'fix', text: 'Cały overlay ma jedną czcionkę — tę samą co strona. Drobne napisy są wyraźniejsze.' },
      {
        kind: 'fix',
        text: 'Karta przedmiotu bez zbędnych słów: nad affiksem tylko „Prefiks T2” albo „Sufiks T4” (i „Esencja”, gdy mod jest z esencji), bez nazw affiksów, tagów i dopisków typu Corrupted czy Fractured. Pełny tekst dalej jest pod „Kopiuj tekst”.',
      },
      {
        kind: 'fix',
        text: 'Formularz prośby i oferty mieści się bez przewijania: zapłata jest zaraz pod pytaniem, a obszar overlay bierze z gry sam — widać go w nagłówku panelu.',
      },
      {
        kind: 'fix',
        text: 'W podglądzie kontraktu najpierw widać zapłatę i to, co możesz zrobić; obszar autora jest małym drukiem.',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-11-30',
    changes: [
      {
        kind: 'new',
        text: 'Gdy wystartuje nowa liga, overlay sam to zauważy i zaproponuje przełączenie — powiadomieniem w grze i paskiem w panelu („Przełącz” albo „Zostaję”).',
      },
      { kind: 'new', text: 'W ustawieniach jest „Co nowego” — lista zmian w każdej wersji (właśnie ją czytasz).' },
      {
        kind: 'fix',
        text: 'Gdy serwer jest przeciążony, overlay spokojniej ponawia połączenie na żywo. Powiadomienia i tak przychodzą, najwyżej kilkanaście sekund później.',
      },
    ],
  },
  {
    version: '0.4.1',
    date: '2026-11-29',
    changes: [
      {
        kind: 'fix',
        text: 'Na karcie przedmiotu łatwiej odróżnić prefiksy (niebieskie) od sufiksów (fioletowe).',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-11-29',
    changes: [
      {
        kind: 'new',
        text: 'Cztery wyglądy panelu do wyboru w ustawieniach: klasyczny, kompaktowy, pasek boczny przy krawędzi ekranu i szeroka dolna konsola.',
      },
      {
        kind: 'fix',
        text: 'Czytelniejsza karta przedmiotu — opisy i wymagania po polsku, dopiski mniejszym, szarym tekstem.',
      },
    ],
  },
  {
    version: '0.3.8',
    date: '2026-11-27',
    changes: [
      {
        kind: 'new',
        text: 'Przejrzystszy widok kontraktu: najważniejsze informacje na górze, „Twój ruch”, zakładki Opis / Uczestnicy / Rozmowa.',
      },
      { kind: 'new', text: 'Overlay sam powie w grze, że jest nowa wersja do pobrania.' },
      {
        kind: 'fix',
        text: 'Spokojniejszy wygląd listy — filtry schowane pod jednym przyciskiem, karty pokazują tylko to, co ważne.',
      },
    ],
  },
  {
    version: '0.3.5',
    date: '2026-11-27',
    changes: [
      { kind: 'fix', text: 'Panel jest o jedną trzecią szerszy, a dźwięki powiadomień krótsze i wyraźnie różne.' },
    ],
  },
  {
    version: '0.3.4',
    date: '2026-11-27',
    changes: [
      { kind: 'new', text: 'Dziesięć dźwięków powiadomień do wyboru i regulacja głośności.' },
      {
        kind: 'new',
        text: 'W zakładce „Moje” widać też zakończone kontrakty — możesz wystawić je ponownie jednym kliknięciem.',
      },
      { kind: 'fix', text: 'Otwarty kontrakt odświeża się od razu, gdy druga strona coś zrobi.' },
    ],
  },
  {
    version: '0.3.3',
    date: '2026-11-27',
    changes: [{ kind: 'new', text: 'Alt+O od razu otwiera formularz oferty pomocy.' }],
  },
  {
    version: '0.3.0',
    date: '2026-11-27',
    changes: [
      {
        kind: 'new',
        text: 'Większy, czytelniejszy panel i formularz krok po kroku: kategoria, opis, zapłata.',
      },
      {
        kind: 'fix',
        text: 'Formularz sam podąża za lokacją, w której jesteś, dopóki czegoś w nim nie zmienisz.',
      },
      { kind: 'fix', text: 'Jedna, czytelna czcionka w całym overlayu.' },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-11-27',
    changes: [
      {
        kind: 'new',
        text: 'Oferty pomocy: wystawiasz np. carry z liczbą miejsc, a inni dołączają jak do party.',
      },
      { kind: 'new', text: 'Zapłata w currency z gry przy prośbie i ofercie oraz „Zgłoś problem”.' },
      {
        kind: 'fix',
        text: 'Gdy aktualizacja się nie uda, overlay pokaże powód i przycisk do pobrania ze strony.',
      },
    ],
  },
  {
    version: '0.1.3',
    date: '2026-11-25',
    changes: [
      { kind: 'fix', text: 'Skrót nie przełącza już okien jak Alt+Tab.' },
      { kind: 'fix', text: 'Overlay powie, gdy skrót jest zajęty przez inny program.' },
      {
        kind: 'new',
        text: 'W menu ikony przy zegarze: „Przeładuj nakładkę” i dziennik diagnostyczny do zgłoszeń.',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-11-24',
    changes: [
      {
        kind: 'new',
        text: 'Pierwsza wersja: proś o pomoc (Alt+P), pytaj o przedmiot (Alt+C) i przeglądaj prośby innych (Alt+H) bez wychodzenia z gry.',
      },
    ],
  },
];
