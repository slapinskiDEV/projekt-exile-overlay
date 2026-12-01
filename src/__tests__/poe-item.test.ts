import { describe, expect, it } from 'vitest';
import { describeLine, describeSection, isCorrupted, modInfoSlot, modifierKind, parseItemText, translateItemClass } from '@shared/poe-item';

const RARE = `Item Class: Body Armours
Rarity: Rare
Doom Shell
Advanced Plate Vest
--------
Armour: 512 (augmented)
--------
Requires: Level 54, 86 Str
--------
Item Level: 68
--------
+15% to Fire Resistance (implicit)
--------
+82 to maximum Life
+31% to Cold Resistance
`;

// Ctrl+Alt+C (Alt wciąż wciśnięty przy Alt+C) — rozszerzony opis z nawiasami.
const ADVANCED = `Item Class: Rings
Rarity: Magic
Sapphire Ring of the Fox
--------
Requires: Level 20
--------
Item Level: 33
--------
{ Implicit Modifier }
+24(20-30)% to Cold Resistance (implicit)
--------
{ Suffix Modifier "of the Fox" (Tier: 7) — Attribute }
+9(8-12) to Dexterity
`;

describe('parseItemText', () => {
  it('parses a rare item', () => {
    const item = parseItemText(RARE)!;
    expect(item.rarity).toBe('rare');
    expect(item.name).toBe('Doom Shell');
    expect(item.baseType).toBe('Advanced Plate Vest');
    expect(item.itemClass).toBe('Body Armours');
    expect(item.sections).toHaveLength(5);
  });

  it('tolerates the advanced description', () => {
    const item = parseItemText(ADVANCED.replace(/\n/g, '\r\n'))!;
    expect(item.rarity).toBe('magic');
    expect(item.name).toBe('Sapphire Ring of the Fox');
  });

  it('returns null for plain text', () => {
    expect(parseItemText('hello world')).toBeNull();
    expect(parseItemText('')).toBeNull();
  });

  it('classifies modifier lines', () => {
    expect(modifierKind('+15% to Fire Resistance (implicit)')).toBe('implicit');
    expect(modifierKind('Requires: Level 54')).toBe('requirement');
    expect(modifierKind('+30% to Cold Resistance (desecrated)')).toBe('desecrated');
    expect(modifierKind('Item Level: 68')).toBe('property');
    expect(modifierKind('+82 to maximum Life')).toBe('plain');
  });
});

describe('modInfoSlot', () => {
  it('tells prefixes from suffixes for the card colour', () => {
    expect(modInfoSlot(describeLine('{ Prefix Modifier "Hale" (Tier: 7) — Life }')!.text)).toBe('prefix');
    expect(modInfoSlot(describeLine('{ Suffix Modifier "of the Athlete" (Tier: 3) — Attribute }')!.text)).toBe('suffix');
    expect(modInfoSlot(describeLine('{ Implicit Modifier — Elemental, Fire, Resistance }')!.text)).toBe('other');
  });
});

describe('describeLine', () => {
  it('zostawia affiks w języku gry i pomija oznaczenia, które nic nie mówią', () => {
    expect(describeLine('+20% to Fire Resistance (implicit)')).toEqual({
      kind: 'implicit',
      tone: null,
      label: null,
      text: '+20% to Fire Resistance',
      notes: [],
    });
    expect(describeLine('+112 to maximum Life (fractured)')).toMatchObject({ text: '+112 to maximum Life', notes: [] });
    expect(describeLine('+5 to Strength (brand new tag)')).toMatchObject({ notes: ['brand new tag'] });
    expect(describeLine('+52 to maximum Life')).toMatchObject({
      kind: 'plain',
      text: '+52 to maximum Life',
      notes: [],
    });
  });

  it('tłumaczy etykiety właściwości i oznaczenia wartości', () => {
    expect(describeLine('Item Level: 60')).toMatchObject({
      kind: 'property',
      label: 'Poziom przedmiotu',
      text: '60',
    });
    expect(describeLine('Armour: 120 (augmented)')).toMatchObject({
      label: 'Pancerz',
      text: '120',
      notes: [],
    });
    expect(describeLine('Some New Stat: 5')).toMatchObject({
      label: 'Some New Stat',
      text: '5',
    });
  });

  it('pisze wymagania po polsku', () => {
    expect(describeLine('Requires: Level 65, 121 Int')).toMatchObject({
      kind: 'requirement',
      text: 'Wymagany poziom 65 · Inteligencja 121',
    });
    expect(describeLine('Requires: Level 42 (unmet)')).toMatchObject({
      text: 'Wymagany poziom 42',
      notes: ['niespełnione'],
    });
  });

  it('wyjaśnienie w nawiasie i opis affiksu to osobne, przygaszone linie', () => {
    expect(describeLine('(Shocked enemies take increased Damage)')).toMatchObject({
      kind: 'reminder',
      text: 'Shocked enemies take increased Damage',
    });
    expect(describeLine('{ Prefix Modifier "Hale" (Tier: 7) — Life }')).toMatchObject({ kind: 'modinfo', text: 'Prefiks T7' });
  });

  it('opis affiksu to tylko miejsce, tier i esencja — bez nazwy i tagów', () => {
    expect(describeLine('{ Suffix Modifier "of Valour" (Tier: 4) — Elemental, Cold, Resistance }')!.text).toBe('Sufiks T4');
    expect(describeLine('{ Fractured Prefix Modifier "Razor-sharp" (Tier: 2) — Damage }')!.text).toBe('Prefiks T2');
    expect(describeLine('{ Desecrated Suffix Modifier "of the Abyss" (Tier: 1) }')!.text).toBe('Sufiks T1 · Desecration');
    expect(describeLine('{ Suffix Modifier "of the Essence" (Tier: 3) — Resistance }')!.text).toBe('Sufiks T3 · Esencja');
    expect(describeLine('{ Implicit Modifier — Elemental, Fire, Resistance }')!.text).toBe('Wrodzony');
    expect(describeLine('{ Unique Modifier — Life }')).toBeNull();
  });

  it('zbezczeszczone na zielono, skażone na czerwono — przez ton linii (0.5.2)', () => {
    expect(describeLine('+30% to Cold Resistance (desecrated)')).toMatchObject({ kind: 'desecrated', tone: 'desecrated', notes: [] });
    expect(describeLine('+1 to Level of all Skills (corrupted)')).toMatchObject({ tone: 'corrupted', notes: [] });
    expect(describeLine('Corrupted')).toMatchObject({ kind: 'flag', tone: 'corrupted', text: 'Skażony' });
    // Ctrl+Alt+C: ton z opisu przechodzi na affiks pod nim, ale nie na kolejny opis.
    const lines = describeSection([
      '{ Desecrated Suffix Modifier "of the Abyss" (Tier: 1) — Cold }',
      '+30% to Cold Resistance',
      '{ Prefix Modifier "Hale" (Tier: 7) — Life }',
      '+20 to maximum Life',
    ]);
    expect(lines.map((l) => [l.text, l.tone])).toEqual([
      ['Sufiks T1 · Desecration', 'desecrated'],
      ['+30% to Cold Resistance', 'desecrated'],
      ['Prefiks T7', null],
      ['+20 to maximum Life', null],
    ]);
  });

  it('nad affiksem mały napis Desecration (z władcą otchłani) albo Corruption (0.6.1)', () => {
    expect(describeLine('{ Desecrated Prefix Modifier "Kurgal\'s" (Tier: 2) — Life }')!.text).toBe('Prefiks T2 · Desecration · Kurgal');
    expect(describeLine('{ Desecrated Suffix Modifier "of Amanamu" (Tier: 1) }')!.text).toBe('Sufiks T1 · Desecration · Amanamu');
    // Zwykłe Ctrl+C: napis dokładany nad affiksem, bez osobnej linii pod nim.
    const plain = describeSection(['+20 to maximum Life', '+30% to Cold Resistance (desecrated)', '+1 to Level of all Skills (corrupted)']);
    expect(plain.map((l) => [l.kind, l.text, l.tone])).toEqual([
      ['plain', '+20 to maximum Life', null],
      ['modinfo', 'Desecration', 'desecrated'],
      ['desecrated', '+30% to Cold Resistance', 'desecrated'],
      ['modinfo', 'Corruption', 'corrupted'],
      ['corrupted', '+1 to Level of all Skills', 'corrupted'],
    ]);
    // Vaal Orb w PoE 2 dodaje zaklęcie — na skażonym przedmiocie to affiks ze skażenia.
    expect(describeSection(['+1 to Level of all Minion Skills (enchant)'], { corrupted: true }).map((l) => [l.text, l.tone])).toEqual([
      ['Corruption', 'corrupted'],
      ['+1 to Level of all Minion Skills', 'corrupted'],
    ]);
    expect(describeSection(['+1 to Level of all Minion Skills (enchant)']).map((l) => l.tone)).toEqual([null]);
    // Ctrl+Alt+C: opis bez prefiksu/sufiksu karta pomija, ale ton i napis zostają.
    expect(
      describeSection(['{ Enchant Modifier — Minion, Gem }', '+1 to Level of all Minion Skills'], { corrupted: true }).map((l) => [l.text, l.tone]),
    ).toEqual([
      ['Corruption', 'corrupted'],
      ['+1 to Level of all Minion Skills', 'corrupted'],
    ]);
    expect(isCorrupted(parseItemText('Item Class: Rings\nRarity: Rare\nA\nB\n--------\nCorrupted')!)).toBe(true);
    // Flaga „Skażony” nie dostaje napisu nad sobą.
    expect(describeSection(['Corrupted']).map((l) => l.text)).toEqual(['Skażony']);
  });

  it('pomija flagi bez znaczenia, tłumaczy klasy przedmiotów', () => {
    expect(describeLine('Fractured Item')).toBeNull();
    expect(describeLine('Unidentified')).toMatchObject({ kind: 'flag', text: 'Niezidentyfikowany' });
    expect(translateItemClass('Body Armours')).toBe('Zbroje');
    expect(translateItemClass('Brand New Class')).toBe('Brand New Class');
  });
});
