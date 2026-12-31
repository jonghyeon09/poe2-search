// 실제 원본에서 '거대한 미트'에 필요한 부분만 골라 시험 자료를 만든다.
import { writeFileSync } from 'node:fs';
import { loadRaw } from './raw-cache';

const { raw } = await loadRaw();
const pick = (o: any, keys: Iterable<string>) =>
  Object.fromEntries([...new Set(keys)].filter((k) => k in o).map((k) => [k, o[k]]));

const [id] = Object.entries<any>(raw.base_items).find(([, b]) => b.name === '거대한 미트')!;
const [tags, group] = Object.entries<any>(raw.mods_by_base['장갑']).find(([, g]) => g.bases.includes(id))!;
const modIds = Object.values<any>(group.mods).flatMap((g) => Object.values<any>(g).flatMap(Object.keys));
const mods = pick(raw.mods, modIds);

writeFileSync(
  'tests/fixtures/gloves.json',
  JSON.stringify(
    {
      base_items: pick(raw.base_items, [id]),
      item_classes: pick(raw.item_classes, ['Gloves']),
      mods,
      mods_by_base: { 장갑: { [tags]: { ...group, bases: [id] } } },
      tag_details: pick(raw.tag_details, Object.values<any>(mods).flatMap((m) => m.implicit_tags)),
      augments: {},
    },
    null,
    1,
  ) + '\n',
);
