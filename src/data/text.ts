import type { Rich } from './types';

// <<아이콘>> 이거나, 바로 뒤에 {가 오는 <서식>만 서식 표시로 본다.
const FORMAT_TAG = /<<[^<>]*>>|<[^<>]*>(?=\{)/g;
const TERM = /\[([^[\]|]*)(?:\|([^[\]]*))?\]/g;
const LEFTOVER = /[[\]{}|]/g;

/** 게임 문구를 표시할 글자와 용어 연결로 나눈다. */
export function parseRich(raw: string): Rich {
  const text = raw.replace(/\r\n?/g, '\n').replace(FORMAT_TAG, '');
  const out: Rich = [];
  const push = (t: string, k?: string) => {
    const clean = t.replace(LEFTOVER, '');
    if (clean) out.push(k ? { t: clean, k } : { t: clean });
  };
  let last = 0;
  for (const m of text.matchAll(TERM)) {
    push(text.slice(last, m.index));
    push(m[2] ?? m[1], m[1]);
    last = m.index + m[0].length;
  }
  push(text.slice(last));
  return out;
}

export function richToText(rich: Rich): string {
  return rich.map((s) => s.t).join('');
}

export function plain(raw: string): string {
  return richToText(parseRich(raw));
}
