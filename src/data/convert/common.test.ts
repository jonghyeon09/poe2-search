import { richToText } from '../text';
import { iconPath, richLines } from './common';

test('개발용 문구가 든 줄은 버리고 나머지는 남긴다', () => {
  expect(richLines('[DNT-UNUSED] Supports Spells\n피해 증가\r\n\r\nWIP\n[DNT] 임시').map(richToText)).toEqual(['피해 증가']);
});

test('그림 경로는 dds 파일일 때만 만든다', () => {
  expect(iconPath('Art/a.dds')).toBe('Art/a.webp');
  expect(iconPath('4k/')).toBeUndefined();
  expect(iconPath(null)).toBeUndefined();
});
