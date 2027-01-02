import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CATEGORIES } from '../data/categories';
import { directClient, uiDataset } from '../../tests/ui-data';
import { App, type AppProps } from './App';

function open(props: Partial<AppProps> = {}) {
  const all: AppProps = {
    client: directClient(),
    loadIcon: async () => null,
    status: { kind: 'latest', version: '1.0' },
    revision: 0,
    onApplyUpdate: () => {},
    ...props,
  };
  const view = render(<App {...all} />);
  return { ...view, update: (next: Partial<AppProps>) => view.rerender(<App {...all} {...next} />) };
}
const box = () => screen.getByRole('searchbox');
const nav = () => screen.getByRole('navigation', { name: '카테고리' });
const goto = (name: string) => userEvent.click(within(nav()).getByRole('button', { name: new RegExp(`^${name}`) }));
const heading = (name: string | RegExp) => screen.findByRole('heading', { name });
const mitt = async () => {
  await goto('아이템 베이스');
  await userEvent.click(await screen.findByRole('option', { name: /거대한 미트/ }));
  await heading('거대한 미트');
};

test('첫 화면에서 바로 입력할 수 있고 카테고리와 안내가 보인다', async () => {
  open();
  expect(screen.getByRole('heading', { name: 'POE2 정보 검색' })).toBeInTheDocument();
  expect(box()).toHaveFocus();
  for (const c of CATEGORIES) expect(within(nav()).getByRole('button', { name: new RegExp(`^${c.label}`) })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: '카테고리 고르기' })).toBeInTheDocument();
});

test('전체 검색은 카테고리별로 묶어 다섯 개까지와 전체 개수를 보여 준다', async () => {
  open();
  await userEvent.type(box(), '번개');
  const gems = await screen.findByRole('region', { name: '스킬 젬' });
  expect(within(gems).getAllByRole('listitem')).toHaveLength(5);
  expect(within(gems).getByText('7개')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: '용어 설명' })).toBeInTheDocument();
});

test('묶음 제목을 누르면 검색어를 유지한 채 그 카테고리로 간다', async () => {
  open();
  await userEvent.type(box(), '번개');
  await userEvent.click(await screen.findByRole('button', { name: /스킬 젬 7개/ }));
  expect(box()).toHaveValue('번개');
  expect(await screen.findAllByRole('option')).toHaveLength(7);
});

test('카테고리를 옮겨도 조건이 남고, 한 번에 지울 수 있다', async () => {
  open();
  await goto('아이템 베이스');
  await userEvent.click(await screen.findByRole('button', { name: /^종류/ }));
  await userEvent.click(screen.getByRole('checkbox', { name: '장갑' }));
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
  await goto('스킬 젬');
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(8));
  await goto('아이템 베이스');
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
  await userEvent.click(screen.getByRole('button', { name: '조건 지우기' }));
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2));
});

test('범위 조건을 적용한다', async () => {
  open();
  await goto('아이템 베이스');
  await userEvent.type(await screen.findByRole('spinbutton', { name: '요구 레벨 최소' }), '65');
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
});

test('결과가 없으면 다음에 할 일을 알려 준다', async () => {
  open();
  await userEvent.type(box(), '없는이름');
  expect(await screen.findByText('조건에 맞는 항목이 없습니다. 검색어나 조건을 바꿔 보세요.')).toBeInTheDocument();
});

test('화살표로 항목을 옮기며 상세 정보를 열고, 글자를 조합하는 중에는 옮기지 않는다', async () => {
  open();
  await goto('아이템 베이스');
  await screen.findAllByRole('option');
  box().focus();
  fireEvent.keyDown(box(), { key: 'ArrowDown', isComposing: true });
  expect(screen.queryByRole('option', { selected: true })).toBeNull();
  await userEvent.keyboard('{ArrowDown}');
  await heading('거대한 미트');
  await userEvent.keyboard('{ArrowDown}');
  await heading('가죽 장화');
  await userEvent.keyboard('{ArrowDown}{ArrowUp}');
  await heading('거대한 미트');
});

test.each([{ ctrlKey: true }, { metaKey: true }])('%j+K가 검색창으로 옮긴다', async (mod) => {
  open();
  box().blur();
  fireEvent.keyDown(window, { key: 'k', ...mod });
  expect(box()).toHaveFocus();
});

test('아이템에서 옵션으로 갔다가 뒤로 돌아온다', async () => {
  open();
  await mitt();
  expect(await screen.findByText('10종')).toBeInTheDocument();
  expect(screen.getByText('17종')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '화염 저항 +(41-45)%' }));
  await heading('화염 저항 +(41-45)%');
  expect(screen.getByRole('cell', { name: '체오쉬' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '뒤로' }));
  await heading('거대한 미트');
});

test('용어를 누르면 뜻이 나오고 Escape로 닫는다', async () => {
  open();
  await goto('스킬 젬');
  await userEvent.click(await screen.findByRole('option', { name: /연쇄/ }));
  await userEvent.click(await screen.findByRole('button', { name: '감전' }));
  expect(await screen.findByRole('dialog', { name: '감전' })).toHaveTextContent('받는 피해가 증가합니다.');
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('레벨을 고르면 그 레벨의 수치를 보여 주고, 하나뿐이면 고르는 칸이 없다', async () => {
  open();
  await goto('스킬 젬');
  await userEvent.click(await screen.findByRole('option', { name: /연쇄/ }));
  expect(await screen.findByText('피해 1~5')).toBeInTheDocument();
  expect(screen.getByText('반경 2')).toBeInTheDocument();
  expect(screen.getAllByRole('slider')).toHaveLength(1);
  fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } });
  expect(screen.getByText('피해 8~146')).toBeInTheDocument();
});

test('그림을 받지 못하면 기본 그림을 보여 준다', async () => {
  const { container } = open({ loadIcon: async (p) => (p === 'Art/boots.webp' ? null : 'blob:ok') });
  await goto('아이템 베이스');
  await screen.findAllByRole('option');
  await waitFor(() => expect(container.querySelector('[role=option] img')).toHaveAttribute('src', 'blob:ok'));
  expect(screen.getByRole('option', { name: /가죽 장화/ }).querySelector('svg')).toBeInTheDocument();
});

test('새 데이터가 준비되면 적용 단추를 보여 준다', async () => {
  const onApplyUpdate = vi.fn();
  open({ status: { kind: 'ready', version: '1.0', next: '1.1' }, onApplyUpdate });
  await userEvent.click(screen.getByRole('button', { name: '새 데이터 적용' }));
  expect(onApplyUpdate).toHaveBeenCalledTimes(1);
});

test('데이터를 바꾼 뒤 사라진 항목은 선택만 풀고 화면은 유지한다', async () => {
  const client = directClient();
  const { update } = open({ client });
  await mitt();
  const next = uiDataset();
  await act(() => client.load({ ...next, entries: next.entries.filter((e) => e.name !== '거대한 미트') }));
  update({ client, revision: 1 });
  await waitFor(() => expect(screen.queryByRole('heading', { name: '거대한 미트' })).toBeNull());
  expect(screen.getAllByRole('option')).toHaveLength(1);
});

test('늦게 끝난 이전 검색이 새 결과를 덮지 않는다', async () => {
  const client = directClient();
  const real = client.global;
  let release = () => {};
  client.global = async (q) => {
    if (q === '번') await new Promise<void>((r) => (release = r));
    return real(q);
  };
  open({ client });
  await userEvent.type(box(), '번');
  await waitFor(() => expect(release.toString()).not.toBe('() => {}'));
  fireEvent.change(box(), { target: { value: '나무손가락' } });
  await screen.findByRole('region', { name: '고유 아이템' });
  await act(async () => release());
  expect(screen.queryByRole('region', { name: '스킬 젬' })).toBeNull();
});

test('목록을 누른 뒤에도 방향키로 옮길 수 있다', async () => {
  open();
  await goto('스킬 젬');
  await userEvent.click(await screen.findByRole('option', { name: /번개 1/ }));
  await userEvent.keyboard('{ArrowDown}');
  await heading('번개 2');
});

test('방향키로 고른 뒤 뒤로 가면 검색 결과로 돌아온다', async () => {
  open();
  await goto('스킬 젬');
  await userEvent.type(box(), '번개');
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(7));
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  await heading('번개 1');
  await userEvent.click(screen.getByRole('button', { name: '뒤로' }));
  expect(box()).toHaveValue('번개');
  expect(screen.getAllByRole('option')).toHaveLength(7);
});

test('검색어를 바꾸면 목록의 처음부터 보여 준다', async () => {
  open();
  await goto('스킬 젬');
  const list = await screen.findByRole('listbox');
  await screen.findAllByRole('option');
  list.scrollTop = 300;
  await userEvent.type(box(), '번개');
  await waitFor(() => expect(list.scrollTop).toBe(0));
});

test('첫 화면의 카테고리 소개를 눌러 들어간다', async () => {
  open();
  const intro = screen.getByRole('region', { name: '카테고리 고르기' });
  expect(within(intro).getAllByRole('button')).toHaveLength(CATEGORIES.length);
  await userEvent.click(within(intro).getByRole('button', { name: /스킬 젬/ }));
  expect(await screen.findAllByRole('option')).toHaveLength(8);
});

test('상세 정보를 닫으면 검색 결과는 그대로 남는다', async () => {
  open();
  await goto('스킬 젬');
  await userEvent.type(box(), '번개');
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(7));
  await userEvent.click(screen.getByRole('option', { name: /번개 1/ }));
  await heading('번개 1');
  await userEvent.click(screen.getByRole('button', { name: '상세 정보 닫기' }));
  expect(screen.queryByRole('heading', { name: '번개 1' })).toBeNull();
  expect(box()).toHaveValue('번개');
  expect(screen.getAllByRole('option')).toHaveLength(7);
});

test('Escape는 상세 정보를 닫되, 열린 용어 설명이 있으면 그것만 닫는다', async () => {
  open();
  await goto('스킬 젬');
  await userEvent.click(await screen.findByRole('option', { name: /연쇄/ }));
  await userEvent.click(await screen.findByRole('button', { name: '감전' }));
  await screen.findByRole('dialog');
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('heading', { name: '연쇄' })).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('heading', { name: '연쇄' })).toBeNull();
});

test('영문 이름으로 찾아 상세 정보에서 한국어와 영문 이름을 함께 본다', async () => {
  open();
  await userEvent.type(box(), 'treefingers');
  await userEvent.click(await screen.findByRole('button', { name: /^나무손가락/ }));
  expect(await heading('나무손가락')).toBeVisible();
  expect(within(screen.getByRole('article')).getByText('Treefingers')).toBeVisible();
});
