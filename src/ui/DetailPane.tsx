import { useState } from 'react';
import type { Entry, LevelLines, ModPool, ModRef, Rich, Section, Tier } from '../data/types';
import { richToText } from '../data/text';
import { useActions } from './context';
import { ItemIcon } from './ItemIcon';
import { RichText } from './RichText';

interface Props {
  entry: Entry;
  pool?: ModPool;
  onClose(): void;
}

export function DetailPane({ entry, pool, onClose }: Props) {
  return (
    <article className="detail" data-cat={entry.cat} aria-label="상세 정보">
      <header className="plate">
        <ItemIcon path={entry.icon} cat={entry.cat} />
        <div className="title">
          <h2>{entry.name}</h2>
          {entry.en && <p lang="en">{entry.en.names[0]}</p>}
        </div>
        <button type="button" className="close" aria-label="상세 정보 닫기" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="body">
        {entry.facts.length > 0 && (
          <dl>
            {entry.facts.map((f) => (
              <div key={f.label} className={f.value.length > 9 ? 'long' : undefined}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className={entry.sections.length > 1 || entry.sections[0]?.type === 'modPool' ? 'sections split' : 'sections'}>
          {entry.sections.map((s, i) => (
            <SectionView key={i} section={s} pool={pool} />
          ))}
        </div>
      </div>
    </article>
  );
}

function SectionView({ section: s, pool }: { section: Section; pool?: ModPool }) {
  const { openEntry } = useActions();
  switch (s.type) {
    case 'text':
      return (
        <section>
          <h3>{s.title}</h3>
          <Lines lines={s.lines} />
        </section>
      );
    case 'links':
      return (
        <section>
          <h3>{s.title}</h3>
          <div className="links">
            {s.links.map((l) => (
              <button key={l.id} type="button" className="chip" onClick={() => openEntry(l.id)}>
                {l.label}
              </button>
            ))}
          </div>
        </section>
      );
    case 'tiers':
      return <Tiers title={s.title} tiers={s.tiers} />;
    case 'levels':
      return <Levels title={s.title} levels={s.levels} />;
    case 'modPool':
      return pool ? (
        <>
          <Mods title="붙을 수 있는 접두어" className="prefix" mods={pool.prefix} />
          <Mods title="붙을 수 있는 접미어" className="suffix" mods={pool.suffix} />
        </>
      ) : null;
  }
}

const Lines = ({ lines }: { lines: Rich[] }) =>
  lines.map((l, i) => (
    <p key={i}>
      <RichText rich={l} />
    </p>
  ));

function Levels({ title, levels }: { title: string; levels: LevelLines[] }) {
  const [index, setIndex] = useState(0);
  const now = levels[Math.min(index, levels.length - 1)];
  return (
    <section>
      <h3>{title}</h3>
      {levels.length > 1 && (
        <label className="level">
          레벨 <b>{now.level}</b>
          <input
            type="range"
            min={0}
            max={levels.length - 1}
            value={index}
            aria-label={`${title} 레벨`}
            aria-valuetext={`레벨 ${now.level}`}
            onChange={(e) => setIndex(Number(e.target.value))}
          />
        </label>
      )}
      <Lines lines={now.lines} />
    </section>
  );
}

function Tiers({ title, tiers }: { title: string; tiers: Tier[] }) {
  return (
    <section>
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            <th>단계 이름</th>
            <th>수치</th>
            <th>필요 레벨</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((t, i) => (
            <tr key={i}>
              <td>{t.name}</td>
              <td>
                <RichText rich={t.text} />
              </td>
              <td>{t.level}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Mods({ title, className, mods }: { title: string; className: string; mods: ModRef[] }) {
  const { openEntry } = useActions();
  if (mods.length === 0) return null;
  return (
    <section className={className}>
      <h3>
        {title} <small>{mods.length}종</small>
      </h3>
      <table>
        <thead>
          <tr>
            <th>최고 단계 수치</th>
            <th>단계 수</th>
            <th>필요 레벨</th>
          </tr>
        </thead>
        <tbody>
          {mods.map((m) => (
            <tr key={m.id}>
              <td>
                <button type="button" className="mod" onClick={() => openEntry(m.id)}>
                  {richToText(m.text)}
                </button>
              </td>
              <td>{m.tiers}단계</td>
              <td>{m.level}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
