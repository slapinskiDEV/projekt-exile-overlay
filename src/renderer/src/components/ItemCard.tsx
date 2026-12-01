import { useMemo, useState } from 'react';
import { RARITY_COLORS, describeSection, isCorrupted, modInfoSlot, parseItemText, translateItemClass, type ItemLine } from '@shared/poe-item';

/**
 * Jedna linia karty: affiks w języku gry, polska etykieta właściwości na szaro,
 * a dopiski z nawiasów mniejszym, przygaszonym tekstem pod spodem.
 */
function ItemCardLine({ line }: { line: ItemLine }) {
  return (
    <div
      className={`line ${line.kind}${line.kind === 'modinfo' ? ` ${modInfoSlot(line.text)}` : ''}${line.tone ? ` tone-${line.tone}` : ''}`}
    >
      {line.label ? (
        <>
          <span className="label">
            {line.label}
            {line.text && ': '}
          </span>
          {line.text}
        </>
      ) : (
        line.text
      )}
      {line.notes.length > 0 && <div className="note">{line.notes.join(' · ')}</div>}
    </div>
  );
}

/**
 * Karta przedmiotu — ten sam wygląd co na stronie: nazwa w kolorze rzadkości,
 * podstawa, sekcje rozdzielone kreską i przycisk „Kopiuj tekst”.
 */
export function ItemCard({ text, onCopy }: { text: string; onCopy?: (text: string) => Promise<void> }) {
  const item = useMemo(() => parseItemText(text), [text]);
  // Linie bez znaczenia dla gracza (np. „Corrupted”) znikają, a z nimi puste sekcje.
  const sections = useMemo(
    () =>
      (item?.sections ?? [])
        .map((section) => describeSection(section, { corrupted: item ? isCorrupted(item) : false }))
        .filter((section) => section.length > 0),
    [item],
  );
  const [copied, setCopied] = useState(false);
  const color = item ? RARITY_COLORS[item.rarity] : RARITY_COLORS.other;

  const copy = async () => {
    try {
      await (onCopy ? onCopy(text) : navigator.clipboard.writeText(text));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Brak dostępu do schowka — tekst i tak da się zaznaczyć.
    }
  };

  return (
    <div className="item-card" style={{ borderColor: `${color}88` }} data-item-rarity={item?.rarity ?? 'unknown'}>
      <button type="button" className="copy" onClick={copy}>
        {copied ? 'Skopiowano' : 'Kopiuj tekst'}
      </button>
      {item ? (
        <>
          <div className="head" style={{ borderColor: `${color}55`, backgroundColor: `${color}14` }}>
            {item.name && (
              <div className="name" style={{ color }}>
                {item.name}
              </div>
            )}
            {item.baseType && (
              <div className="base" style={{ color }}>
                {item.baseType}
              </div>
            )}
            {item.itemClass && <div className="class">{translateItemClass(item.itemClass)}</div>}
          </div>
          {sections.map((section, index) => (
            <div key={index} className="sect">
              {section.map((line, lineIndex) => (
                <ItemCardLine key={lineIndex} line={line} />
              ))}
            </div>
          ))}
        </>
      ) : (
        <pre>{text}</pre>
      )}
    </div>
  );
}
