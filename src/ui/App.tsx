import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../data/categories';
import type { CategoryId, Entry, ModPool } from '../data/types';
import type { SearchClient } from '../search/client';
import type { FilterState, Group, Row } from '../search/engine';
import { ActionsContext, type Actions } from './context';
import { CategoryBar } from './CategoryBar';
import { DetailPane } from './DetailPane';
import { FilterBar, NO_FILTERS } from './FilterBar';
import { GlobalSearch, NoResult } from './GlobalSearch';
import { Home } from './Home';
import { optionId, ResultList } from './ResultList';
import type { UpdateStatus } from './status';
import { TermDialog } from './TermDialog';
import { TopBar } from './TopBar';
import { useNavigation } from './useNavigation';

export interface AppProps {
  client: SearchClient;
  loadIcon(path: string): Promise<string | null>;
  status: UpdateStatus;
  /** 데이터를 바꿀 때마다 달라지는 값 */
  revision: number;
  onApplyUpdate(): void;
}

const DEBOUNCE_MS = 60;
const SAMPLES = 4;

export function App({ client, loadIcon, status, revision, onApplyUpdate }: AppProps) {
  const { view, go, replace, deselect, back, canGoBack } = useNavigation();
  const { place, selected } = view;
  const cat = place === 'global' ? undefined : place;
  const query = useDebounced(view.query);

  const [filters, setFilters] = useState<Partial<Record<CategoryId, FilterState>>>({});
  const filter = (cat && filters[cat]) ?? NO_FILTERS;
  const [term, setTerm] = useState<Entry>();
  const searchBox = useRef<HTMLInputElement>(null);

  const counts = useLatest(() => client.counts(), [client, revision]);
  const isHome = !cat && !view.query.trim();
  const samples = useLatest(() => pickSamples(client), [client, revision]);
  const options = useLatest(async () => cat && { cat, value: await client.options(cat) }, [client, revision, cat]);
  const groups = useLatest<Group[] | undefined>(
    async () => (cat ? undefined : client.global(query)),
    [client, revision, cat, query],
  );
  const found = useLatest<{ cat: CategoryId; rows: Row[] } | undefined>(
    async () => cat && { cat, rows: (await client.category(cat, query, filter)).rows },
    [client, revision, cat, query, filter],
  );
  const detail = useLatest<{ id: string; entry?: Entry; pool?: ModPool } | undefined>(async () => {
    if (!selected) return undefined;
    const entry = await client.entry(selected);
    const ref = entry?.sections.find((s) => s.type === 'modPool');
    return { id: selected, entry, pool: ref?.type === 'modPool' ? await client.pool(ref.poolId) : undefined };
  }, [client, revision, selected]);

  const rows = found?.cat === cat ? found?.rows : undefined;
  const shown = selected && detail?.id === selected ? detail : undefined;
  // 다음 항목을 읽는 동안에는 이전 내용을 남겨 화면이 깜박이지 않게 한다.
  const pane = selected ? (shown ?? detail) : undefined;

  // 새 데이터에서 사라진 항목이면 선택만 푼다.
  useEffect(() => {
    if (shown && !shown.entry) deselect();
  }, [shown, deselect]);

  useEffect(() => searchBox.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchBox.current?.focus();
        searchBox.current?.select();
      }
      if (e.key === 'Escape' && selected && !e.isComposing && !e.defaultPrevented && !document.querySelector('[role=dialog]')) {
        // 검색창의 기본 동작이 검색어까지 지우지 않게 한다.
        e.preventDefault();
        deselect();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, deselect]);

  const openEntry = useCallback(
    (id: string) => {
      setTerm(undefined);
      go({ place: id.slice(0, id.indexOf(':')) as CategoryId, query: '', selected: id });
    },
    [go],
  );
  const actions = useMemo<Actions>(
    () => ({ loadIcon, openEntry, openTerm: (key) => void client.entry(`keywords:${key}`).then(setTerm) }),
    [client, loadIcon, openEntry],
  );
  const closeTerm = useCallback(() => setTerm(undefined), []);

  function selectRow(id: string) {
    // 누른 뒤에도 방향키로 계속 옮길 수 있게 한다.
    searchBox.current?.focus();
    if (id !== selected) go({ selected: id });
  }

  function onArrow(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !rows?.length) return;
    e.preventDefault();
    const step = e.key === 'ArrowDown' ? 1 : -1;
    const at = rows.findIndex((r) => r.id === selected);
    const next = at < 0 ? 0 : Math.min(rows.length - 1, Math.max(0, at + step));
    // 처음 고를 때는 검색 결과를 기록에 남겨, 뒤로 가면 돌아올 수 있게 한다.
    (at < 0 ? go : replace)({ selected: rows[next].id });
  }

  return (
    <ActionsContext.Provider value={actions}>
      <div className={`app${selected ? ' has-detail' : ''}`} data-cat={place}>
        <TopBar status={status} onApplyUpdate={onApplyUpdate} />
        <main>
          <div className="search">
            {canGoBack && (
              <button type="button" className="back" onClick={back}>
                뒤로
              </button>
            )}
            <input
              ref={searchBox}
              type="search"
              aria-label="검색"
              aria-controls="results"
              aria-activedescendant={cat && selected ? optionId(selected) : undefined}
              placeholder="이름이나 내용으로 검색"
              autoComplete="off"
              spellCheck={false}
              value={view.query}
              onChange={(e) => replace({ query: e.target.value, selected: undefined })}
              onKeyDown={onArrow}
            />
          </div>
          {cat ? (
            <>
              <FilterBar
                key={`filters-${cat}`}
                filters={CATEGORIES.find((c) => c.id === cat)!.filters}
                options={options?.cat === cat ? options.value : {}}
                value={filter}
                onChange={(f) => setFilters((all) => ({ ...all, [cat]: f }))}
              />
              {rows && <p className="total">{rows.length.toLocaleString('ko')}개</p>}
              {rows && (rows.length ? <ResultList key={`list-${cat}`} rows={rows} selected={selected} onSelect={selectRow} /> : <NoResult />)}
            </>
          ) : isHome ? (
            <Home counts={counts} samples={samples} onOpen={(c) => go({ place: c })} />
          ) : (
            <GlobalSearch
              groups={groups}
              onOpenCategory={(c) => go({ place: c, selected: undefined })}
              onOpenRow={(c, id) => go({ place: c, selected: id })}
            />
          )}
        </main>
        {pane?.entry && (
          <DetailPane key={pane.id} entry={pane.entry} pool={pane.pool} onClose={deselect} />
        )}
        <CategoryBar place={place} onGo={(p) => p !== place && go({ place: p, query: '', selected: undefined })} />
        {term && <TermDialog key={term.id} entry={term} onClose={closeTerm} onOpen={() => openEntry(term.id)} />}
      </div>
    </ActionsContext.Provider>
  );
}

/** 첫 화면에 예로 보여 줄 항목을 카테고리마다 고르게 뽑는다. */
async function pickSamples(client: SearchClient): Promise<Partial<Record<CategoryId, Row[]>>> {
  const picked = CATEGORIES.map(async ({ id }) => {
    const { rows } = await client.category(id, '', id === 'passives' ? { multi: { kind: ['핵심'] }, range: {} } : NO_FILTERS);
    // 패시브 그림은 원본 사이트에 거의 없어서 이름으로 보여 준다.
    const withIcon = id === 'passives' ? [] : rows.filter((r) => r.icon);
    const from = withIcon.length ? withIcon : rows;
    const size = Math.min(SAMPLES, from.length);
    return [id, Array.from({ length: size }, (_, i) => ({ ...from[Math.floor(((i + 0.5) * from.length) / size)], ...(!withIcon.length && { icon: undefined }) }))] as const;
  });
  return Object.fromEntries(await Promise.all(picked));
}

function useDebounced(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [value]);
  return settled;
}

/** 가장 최근 요청의 결과만 남긴다. */
function useLatest<T>(run: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let current = true;
    run().then(
      (v) => current && setValue(() => v),
      (e) => console.error(e),
    );
    return () => {
      current = false;
    };
    // run은 매번 새로 만들어지므로 deps로만 다시 부른다.
  }, deps);
  return value;
}
