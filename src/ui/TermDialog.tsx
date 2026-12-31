import { useEffect, useRef } from 'react';
import type { Entry } from '../data/types';
import { RichText } from './RichText';

export function TermDialog({ entry, onClose, onOpen }: { entry: Entry; onClose(): void; onOpen(): void }) {
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    return () => before?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={entry.name}>
        <h2>{entry.name}</h2>
        {entry.sections.flatMap((s) =>
          s.type === 'text'
            ? s.lines.map((l, i) => (
                <p key={i}>
                  <RichText rich={l} />
                </p>
              ))
            : [],
        )}
        <footer>
          <button type="button" className="link" onClick={onOpen}>
            용어 설명에서 보기
          </button>
          <button ref={close} type="button" className="primary" onClick={onClose}>
            닫기
          </button>
        </footer>
      </div>
    </div>
  );
}
