import '@fontsource/song-myung/korean-400.css';
import '@fontsource/song-myung/latin-400.css';
import 'pretendard/dist/web/variable/pretendardvariable.css';
import './ui/theme.css';
import { isTauri } from '@tauri-apps/api/core';
import { createRoot } from 'react-dom/client';
import type { Dataset } from './data/types';
import { createIconLoader } from './platform/images';
import { createMemoryStorage } from './platform/storage';
import { createTauriStorage } from './platform/tauri-storage';
import { openCurrent } from './platform/updater';
import { createSearchClient } from './search/client';
import { Root } from './ui/Root';

async function start() {
  const storage = isTauri() ? createTauriStorage() : createMemoryStorage();
  const request: typeof fetch = (...args) => window.fetch(...args);
  const bundled: Dataset = await (await fetch('/data/dataset.json')).json();
  const client = createSearchClient();
  const initial = await openCurrent(storage, bundled, client.load);
  root.render(
    <Root client={client} storage={storage} initial={initial} loadIcon={createIconLoader(storage, request)} fetch={request} />,
  );
}

const root = createRoot(document.getElementById('root')!);
start().catch((e) => {
  console.error(e);
  root.render(<p className="empty fatal">앱의 기본 데이터를 읽지 못했습니다. 앱을 다시 설치해 주세요.</p>);
});
