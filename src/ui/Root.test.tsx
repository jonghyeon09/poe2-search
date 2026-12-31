import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { directClient, uiDataset } from '../../tests/ui-data';
import { createMemoryStorage } from '../platform/storage';
import { Root } from './Root';

test('새 데이터를 받은 뒤 적용하면 화면이 새 데이터로 바뀐다', async () => {
  const initial = uiDataset();
  const next = { ...uiDataset(), gameVersion: '1.1' };
  next.entries.push({ ...next.entries.find((e) => e.cat === 'uniques')!, id: 'uniques:new', name: '새 고유 아이템' });
  const client = { ...directClient(initial), convert: async () => next };
  const fetch = (async (u: any) => new Response(String(u).endsWith('version.txt') ? '1.1' : '{}')) as typeof globalThis.fetch;
  render(<Root client={client} storage={createMemoryStorage()} initial={initial} loadIcon={async () => null} fetch={fetch} />);

  const apply = await screen.findByRole('button', { name: '새 데이터 적용' });
  await userEvent.type(screen.getByRole('searchbox'), '새 고유');
  expect(await screen.findByText(/조건에 맞는 항목이 없습니다/)).toBeInTheDocument();
  await userEvent.click(apply);
  expect(await screen.findByText('새 고유 아이템')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('게임 버전 1.1'));
  expect(screen.queryByRole('button', { name: '새 데이터 적용' })).toBeNull();
});

test('새 데이터를 적용하지 못하면 알리고 기존 데이터로 계속 검색한다', async () => {
  const initial = uiDataset();
  const client = { ...directClient(initial), load: () => Promise.reject(new Error('손상')) };
  const fetch = (async (u: any) => new Response(String(u).endsWith('version.txt') ? '1.1' : '{}')) as typeof globalThis.fetch;
  client.convert = async () => ({ ...uiDataset(), gameVersion: '1.1' });
  render(<Root client={client} storage={createMemoryStorage()} initial={initial} loadIcon={async () => null} fetch={fetch} />);

  await userEvent.click(await screen.findByRole('button', { name: '새 데이터 적용' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('기존 데이터를 사용합니다'));
  expect(screen.getByRole('status')).toHaveTextContent('게임 버전 1.0');
  await userEvent.type(screen.getByRole('searchbox'), '나무손가락');
  expect(await screen.findByText('나무손가락')).toBeInTheDocument();
});
