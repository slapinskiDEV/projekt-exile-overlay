/**
 * Parser tekstu przedmiotu skopiowanego z gry (Ctrl+C nad przedmiotem) — spec 0158.
 *
 * Gra kopiuje przedmiot jako zwykły tekst: nagłówek z klasą, rzadkością i nazwą,
 * a dalej sekcje rozdzielone linią `--------`. Tekst zapisujemy w kontrakcie bez
 * zmian; parser służy wyłącznie do wyświetlenia go jako karty przedmiotu. Ten sam
 * plik jest kopiowany do repozytorium overlaya, więc nie może zależeć od niczego
 * poza samym TypeScriptem.
 *
 * Obsługiwany jest klient angielski i polski. Nieznany format nie jest błędem:
 * karta pokazuje wtedy tekst bez kolorów.
 */

export type ItemRarity =
  | 'normal'
  | 'magic'
  | 'rare'
  | 'unique'
  | 'currency'
  | 'gem'
  | 'other';

export interface ParsedItem {
  itemClass: string | null;
  rarity: ItemRarity;
  /** Nazwa własna (rzadkie i unikatowe) albo pełna nazwa (pozostałe). */
  name: string | null;
  /** Podstawa przedmiotu, gdy nagłówek ma dwie linie nazwy. */
  baseType: string | null;
  /** Sekcje po nagłówku, każda jako lista linii. */
  sections: string[][];
}

const SEPARATOR = /^-{4,}\s*$/;

const CLASS_PREFIXES = ['Item Class:', 'Klasa przedmiotu:'];
const RARITY_PREFIXES = ['Rarity:', 'Rzadkość:'];

const RARITY_WORDS: Record<string, ItemRarity> = {
  normal: 'normal',
  zwykły: 'normal',
  normalny: 'normal',
  magic: 'magic',
  magiczny: 'magic',
  rare: 'rare',
  rzadki: 'rare',
  unique: 'unique',
  unikatowy: 'unique',
  currency: 'currency',
  waluta: 'currency',
  gem: 'gem',
  klejnot: 'gem',
};

function afterPrefix(line: string, prefixes: string[]): string | null {
  for (const prefix of prefixes) {
    if (line.toLowerCase().startsWith(prefix.toLowerCase())) {
      return line.slice(prefix.length).trim();
    }
  }
  return null;
}

export function parseItemText(text: string): ParsedItem | null {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd());

  const sections: string[][] = [];
  let current: string[] = [];
  sections.push(current);
  for (const line of lines) {
    if (SEPARATOR.test(line.trim())) {
      current = [];
      sections.push(current);
    } else if (line.trim() !== '') {
      current.push(line.trim());
    }
  }

  const [header, ...rest] = sections.filter((section) => section.length > 0);
  if (!header) return null;
  let itemClass: string | null = null;
  let rarityText: string | null = null;
  const names: string[] = [];

  for (const line of header) {
    const klasa = afterPrefix(line, CLASS_PREFIXES);
    if (klasa !== null) {
      itemClass = klasa;
      continue;
    }
    const rzadkosc = afterPrefix(line, RARITY_PREFIXES);
    if (rzadkosc !== null) {
      rarityText = rzadkosc;
      continue;
    }
    names.push(line);
  }

  // Bez linii „Rarity:” to najpewniej nie jest przedmiot z gry — zwykły tekst.
  if (rarityText === null) return null;

  const rarity = RARITY_WORDS[rarityText.toLowerCase()] ?? 'other';

  return {
    itemClass,
    rarity,
    name: names[0] ?? null,
    baseType: names.length > 1 ? names.slice(1).join(' ') : null,
    sections: rest,
  };
}

/** Przedmiot skażony — w którejś sekcji jest samodzielna linia „Corrupted”. */
export function isCorrupted(item: ParsedItem): boolean {
  return item.sections.some((section) => section.some((line) => line.trim().toLowerCase() === 'corrupted'));
}

/** Kolor nazwy według rzadkości — te same barwy, co w grze. */
export const RARITY_COLORS: Record<ItemRarity, string> = {
  normal: '#c8c8c8',
  magic: '#8888ff',
  rare: '#ffff77',
  unique: '#af6025',
  currency: '#aa9e82',
  gem: '#1ba29b',
  other: '#c8c8c8',
};

/** Rodzaj linii modyfikatora — do przyciemnienia dopisków w nawiasach. */
export function modifierKind(
  line: string,
):
  | 'implicit'
  | 'enchant'
  | 'rune'
  | 'crafted'
  | 'desecrated'
  | 'corrupted'
  | 'requirement'
  | 'property'
  | 'plain' {
  const lower = line.toLowerCase();
  if (lower.endsWith('(implicit)')) return 'implicit';
  if (lower.endsWith('(enchant)')) return 'enchant';
  if (lower.endsWith('(rune)')) return 'rune';
  if (lower.endsWith('(desecrated)')) return 'desecrated';
  if (lower.endsWith('(corrupted)')) return 'corrupted';
  if (lower.endsWith('(crafted)')) return 'crafted';
  if (lower.startsWith('requires') || lower.startsWith('wymaga')) return 'requirement';
  // „Item Level: 60”, „Armour: 120”, „Quality: +20%” — właściwości, nie modyfikatory.
  if (/^[\p{L} ]+: /u.test(line)) return 'property';
  return 'plain';
}

/* --- Opis linii do wyświetlenia: polskie etykiety wokół affiksów ------------------------ */

/**
 * Linia karty gotowa do pokazania. Treść affiksu zostaje w języku gry, a wszystko
 * wokół niego (etykiety właściwości, wymagania, oznaczenia w nawiasach, flagi)
 * jest po polsku. Dopiski z nawiasów trafiają do `notes` i karta pokazuje je
 * mniejszym, przygaszonym tekstem pod linią.
 */
export interface ItemLine {
  kind:
    | ReturnType<typeof modifierKind>
    | 'reminder'
    | 'modinfo'
    | 'flag';
  /**
   * Zbezczeszczony (zielony) albo skażony (czerwony) — kolor mówi graczowi, skąd jest
   * affiks, bez dopisków słownych (0.5.2).
   */
  tone: 'desecrated' | 'corrupted' | null;
  /** Polska etykieta właściwości („Poziom przedmiotu”), bez dwukropka. */
  label: string | null;
  text: string;
  notes: string[];
}

/**
 * Oznaczenia z końca linii, które zostają na karcie jako dopisek. Pozostałe
 * („(implicit)”, „(fractured)”, „(augmented)”…) karta pomija — rodzaj linii widać po
 * kolorze, a słowa nic graczowi nie mówią (0.5.1). Pełny tekst jest pod „Kopiuj tekst”.
 */
const TAG_NOTES: Record<string, string> = {
  unmet: 'niespełnione',
};

/** Etykiety właściwości (PoE 1 i 2). Nieznane zostają bez zmian. */
const PROPERTY_LABELS: Record<string, string> = {
  'item level': 'Poziom przedmiotu',
  quality: 'Jakość',
  armour: 'Pancerz',
  'evasion rating': 'Uniki',
  'energy shield': 'Tarcza energii',
  ward: 'Osłona',
  'block chance': 'Szansa na blok',
  'chance to block': 'Szansa na blok',
  'physical damage': 'Obrażenia fizyczne',
  'elemental damage': 'Obrażenia od żywiołów',
  'fire damage': 'Obrażenia od ognia',
  'cold damage': 'Obrażenia od zimna',
  'lightning damage': 'Obrażenia od błyskawic',
  'chaos damage': 'Obrażenia od chaosu',
  'critical hit chance': 'Szansa na trafienie krytyczne',
  'critical strike chance': 'Szansa na trafienie krytyczne',
  'attacks per second': 'Ataki na sekundę',
  'weapon range': 'Zasięg broni',
  'reload time': 'Czas przeładowania',
  spirit: 'Duch',
  'stack size': 'Rozmiar stosu',
  level: 'Poziom',
  sockets: 'Gniazda',
  'limited to': 'Limit',
  radius: 'Promień',
  requirements: 'Wymagania',
  str: 'Siła',
  dex: 'Zręczność',
  int: 'Inteligencja',
  strength: 'Siła',
  dexterity: 'Zręczność',
  intelligence: 'Inteligencja',
  'area level': 'Poziom obszaru',
  'waystone tier': 'Poziom Waystone',
  'map tier': 'Poziom mapy',
  cost: 'Koszt',
  'cast time': 'Czas rzucania',
  'cooldown time': 'Czas odnowienia',
  experience: 'Doświadczenie',
  'grants skill': 'Daje umiejętność',
  'charm slots': 'Miejsca na talizmany',
  note: 'Notatka',
};

/**
 * Samodzielne linie-flagi pod modyfikatorami. Zostają „Niezidentyfikowany” (tłumaczy,
 * czemu karta nie ma affiksów) i „Skażony” na czerwono — skażonego przedmiotu nie da się
 * dalej craftować (0.5.2). „Fractured Item” i podobne karta pomija (0.5.1).
 */
const FLAGS: Record<string, string> = {
  unidentified: 'Niezidentyfikowany',
  corrupted: 'Skażony',
};

const HIDDEN_FLAGS = new Set([
  'mirrored',
  'split',
  'unmodifiable',
  'fractured item',
  'synthesised item',
  'synthesized item',
  'sanctified',
]);

/** Klasy przedmiotów z nagłówka. Nieznane (np. nowe w patchu) zostają po angielsku. */
const ITEM_CLASSES: Record<string, string> = {
  rings: 'Pierścienie',
  amulets: 'Amulety',
  belts: 'Pasy',
  'body armours': 'Zbroje',
  helmets: 'Hełmy',
  gloves: 'Rękawice',
  boots: 'Buty',
  shields: 'Tarcze',
  bucklers: 'Puklerze',
  quivers: 'Kołczany',
  bows: 'Łuki',
  crossbows: 'Kusze',
  wands: 'Różdżki',
  staves: 'Kostury',
  quarterstaves: 'Kije bojowe',
  sceptres: 'Berła',
  'one hand maces': 'Buławy jednoręczne',
  'two hand maces': 'Buławy dwuręczne',
  'one hand swords': 'Miecze jednoręczne',
  'two hand swords': 'Miecze dwuręczne',
  'one hand axes': 'Topory jednoręczne',
  'two hand axes': 'Topory dwuręczne',
  daggers: 'Sztylety',
  claws: 'Szpony',
  spears: 'Włócznie',
  flails: 'Cepy',
  jewels: 'Klejnoty',
  'life flasks': 'Flaszki życia',
  'mana flasks': 'Flaszki many',
  charms: 'Talizmany',
  'stackable currency': 'Waluta',
};

const ATTRIBUTES: Record<string, string> = {
  str: 'Siła',
  dex: 'Zręczność',
  int: 'Inteligencja',
};

/** Polska nazwa klasy przedmiotu z nagłówka. */
export function translateItemClass(itemClass: string): string {
  return ITEM_CLASSES[itemClass.toLowerCase()] ?? itemClass;
}

/** Zdejmuje nawiasy z końca linii: „Armour: 120 (augmented)” → tekst + dopiski. */
function splitTrailingNotes(line: string): { text: string; tags: string[] } {
  const tags: string[] = [];
  let text = line;
  for (;;) {
    const match = text.match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
    if (!match) break;
    text = match[1] ?? text;
    tags.unshift((match[2] ?? '').trim());
  }
  return { text, tags };
}

/** Dopisek po polsku albo `null`, gdy znane oznaczenie karta pomija. */
function tagNote(tag: string): string | null {
  const lower = tag.toLowerCase();
  if (lower in TAG_NOTES) return TAG_NOTES[lower] ?? null;
  return KNOWN_TAGS.has(lower) ? null : tag;
}

/** Oznaczenia z gry, które karta pomija. Nieznane (np. nowe w patchu) zostają widoczne. */
const KNOWN_TAGS = new Set([
  'implicit',
  'enchant',
  'rune',
  'crafted',
  'desecrated',
  'fractured',
  'augmented',
  'unscalable value',
  'corrupted',
  'sanctified',
]);

/** Ton linii z oznaczeń — zbezczeszczony albo skażony. */
function toneOf(text: string): ItemLine['tone'] {
  if (/desecrated/i.test(text)) return 'desecrated';
  if (/corrupted/i.test(text)) return 'corrupted';
  return null;
}

/** „Requires: Level 65, 121 Int” → „Wymagany poziom 65 · Inteligencja 121”. */
function describeRequirement(rest: string): string {
  return rest
    .split(/,\s*/)
    .map((part) => {
      const level = part.match(/^(?:level|poziom)\s+(\d+)/i);
      if (level) return `Wymagany poziom ${level[1]}`;
      const attr = part.match(/^(\d+)\s+(str|dex|int)\b/i);
      if (attr) return `${ATTRIBUTES[(attr[2] ?? '').toLowerCase()] ?? attr[2]} ${attr[1]}`;
      return part;
    })
    .join(' · ');
}

/**
 * „{ Fractured Prefix Modifier "Razor-sharp" (Tier: 2) — Life }” z kopiowania Ctrl+Alt+C
 * → „Prefiks T2”. Nazwa affiksu, tagi po myślniku i słowa typu „Fractured” nic graczowi
 * nie mówią (0.5.1) — zostaje miejsce, tier i „Esencja”, gdy mod pochodzi z esencji.
 * `null` — linia niczego nie wnosi i karta jej nie pokazuje.
 */
function describeModInfo(inner: string): string | null {
  const parts: string[] = [];
  if (/\bPrefix Modifier\b/i.test(inner)) parts.push('Prefiks');
  else if (/\bSuffix Modifier\b/i.test(inner)) parts.push('Sufiks');
  else if (/\bImplicit Modifier\b/i.test(inner)) parts.push('Wrodzony');
  else if (/\bCrafted Modifier\b/i.test(inner)) parts.push('Wytworzony');
  else return null;
  const tier = inner.match(/\(Tier:\s*(\d+)\)/i);
  const rank = inner.match(/\(Rank:\s*(\d+)\)/i);
  if (tier) parts[0] += ` T${tier[1]}`;
  else if (rank) parts[0] += ` · ranga ${rank[1]}`;
  if (/essence/i.test(inner)) parts.push('Esencja');
  const origin = originLabel(toneOf(inner), inner);
  if (origin) parts.push(origin);
  return parts.join(' · ');
}

/** Władcy otchłani, od których pochodzą zbezczeszczone mody — po nazwie affiksu. */
const ABYSS_LORDS = ['Kurgal', 'Amanamu', 'Ulaman'];

/**
 * Mały napis nad affiksem mówiący, skąd jest (0.6.1): „Desecration” (z władcą otchłani,
 * gdy da się go odczytać z nazwy affiksu) albo „Corruption”. Kolor linii mówi to samo.
 */
function originLabel(tone: ItemLine['tone'], inner = ''): string | null {
  if (tone === 'corrupted') return 'Corruption';
  if (tone !== 'desecrated') return null;
  const lord = ABYSS_LORDS.find((name) => new RegExp(`\\b${name}`, 'i').test(inner));
  return lord ? `Desecration · ${lord}` : 'Desecration';
}

/**
 * Rodzaj modu z linii opisu (Ctrl+Alt+C) — prefiksy i sufiksy mają na karcie różne
 * kolory, żeby crafter od razu widział, ile miejsc jest zajętych.
 */
export function modInfoSlot(text: string): 'prefix' | 'suffix' | 'other' {
  if (/^Prefiks\b/.test(text)) return 'prefix';
  if (/^Sufiks\b/.test(text)) return 'suffix';
  return 'other';
}

/** Linia sekcji przedmiotu → co i jak pokazać na karcie; `null` — karta ją pomija. */
export function describeLine(line: string): ItemLine | null {
  const trimmed = line.trim();

  // Opis affiksu z Ctrl+Alt+C — mała, przygaszona linia nad affiksem.
  const modInfo = trimmed.match(/^\{\s*(.*?)\s*\}$/);
  if (modInfo) {
    const text = describeModInfo(modInfo[1] ?? '');
    return text ? { kind: 'modinfo', tone: toneOf(modInfo[1] ?? ''), label: null, text, notes: [] } : null;
  }

  // Cała linia w nawiasie to wyjaśnienie mechaniki — dopisek pod affiksem.
  if (/^\(.*\)$/.test(trimmed)) {
    return { kind: 'reminder', tone: null, label: null, text: trimmed.slice(1, -1).trim(), notes: [] };
  }

  if (HIDDEN_FLAGS.has(trimmed.toLowerCase())) return null;
  const flag = FLAGS[trimmed.toLowerCase()];
  if (flag) return { kind: 'flag', tone: toneOf(trimmed), label: null, text: flag, notes: [] };

  const kind = modifierKind(trimmed);
  const { text, tags } = splitTrailingNotes(trimmed);
  const notes = tags.map(tagNote).filter((note): note is string => note !== null);
  const tone = kind === 'desecrated' || kind === 'corrupted' ? kind : null;

  if (kind === 'requirement') {
    const rest = text.replace(/^(requires|wymaga)\s*:?\s*/i, '');
    return { kind, tone, label: null, text: describeRequirement(rest), notes };
  }

  if (kind === 'property') {
    const colon = text.indexOf(': ');
    const rawLabel = text.slice(0, colon);
    const value = text.slice(colon + 2);
    return {
      kind,
      tone,
      label: PROPERTY_LABELS[rawLabel.toLowerCase()] ?? rawLabel,
      text: value,
      notes,
    };
  }

  // Nagłówek „Requirements:” z PoE 1 (bez wartości po dwukropku).
  const bareLabel = text.match(/^([\p{L} ]+):$/u);
  if (bareLabel) {
    const raw = bareLabel[1] ?? '';
    return {
      kind: 'property',
      tone,
      label: PROPERTY_LABELS[raw.toLowerCase()] ?? raw,
      text: '',
      notes,
    };
  }

  return { kind, tone, label: null, text, notes };
}

/**
 * Cała sekcja karty: linie do pokazania, bez pominiętych. Kolor z opisu affiksu
 * (Ctrl+Alt+C, „{ Desecrated Prefix Modifier … }”) przechodzi na linie pod nim — sam
 * affiks nie zawsze ma dopisek w nawiasie.
 */
export function describeSection(lines: string[], options: { corrupted?: boolean } = {}): ItemLine[] {
  const result: ItemLine[] = [];
  let inherited: ItemLine['tone'] = null;
  let described = false;
  for (const raw of lines) {
    const line = describeLine(raw);
    if (/^\s*\{.*\}\s*$/.test(raw)) {
      // Ton z samego opisu — także gdy opis nie ma prefiksu/sufiksu i karta go pomija
      // („{ Corrupted … }”, „{ Enchant Modifier … }” na skażonym przedmiocie).
      inherited = toneOf(raw) ?? (options.corrupted && /enchant/i.test(raw) ? 'corrupted' : null);
      described = line !== null;
    }
    if (!line) continue;
    if (line.kind !== 'modinfo' && line.kind !== 'reminder' && line.kind !== 'flag') {
      if (line.tone === null && inherited) line.tone = inherited;
      // W PoE 2 Vaal Orb dodaje affiks jako zaklęcie „(enchant)” — na skażonym przedmiocie
      // to affiks ze skażenia (0.6.2).
      if (line.tone === null && options.corrupted && line.kind === 'enchant') line.tone = 'corrupted';
      // Zwykłe Ctrl+C nie ma opisu nad affiksem — wtedy mały napis dokładamy sami.
      const origin = described ? null : originLabel(line.tone);
      if (origin) result.push({ kind: 'modinfo', tone: line.tone, label: null, text: origin, notes: [] });
    }
    result.push(line);
  }
  return result;
}
