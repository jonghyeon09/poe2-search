import { convertPassives } from './passives';

const node = (o: object) => ({ name: '힘', stats: { str: 5 }, icon: 'Art/x.dds', flavour_text: '', is_notable: false, is_keystone: false, is_icon_only: false, ...o });
const raw = {
  'passive_skill_trees/Default': {
    passives: {
      '1': node({}),
      '2': node({ name: '몰려드는 바람', is_notable: true, ascendancy: 'Ranger1', granted_skill: 'G' }),
      '3': node({ name: '카오스 단련', is_keystone: true, is_notable: true, stats: { str: 1, unknown: 1 } }),
      '4': node({ name: 'WIP' }),
      '5': node({ is_icon_only: true }),
      '6': node({ name: '미완성', ascendancy: 'Ranger2' }),
      '7': node({ name: '주얼 슬롯', stats: {}, is_jewel_socket: true }),
      '8': node({ name: '무기의 대가', stats: {}, weapon_set_points: 100, skill_points: 1 }),
      '9': node({ name: '지옥불 계약', stats: {}, variants: [1, 3, 12] }),
      '11': node({ name: '머라우더', stats: {} }),
      '12': node({ name: '빈 선택지', stats: {} }),
      '10': node({ name: '데드아이', stats: {}, is_ascendancy_starting_node: true }),
    },
  },
  ascendancies: {
    Ranger1: { name: '데드아이', character: ['id', '레인저'], flavour_text: '바람을 읽는다.\r\n쏜다.' },
    Ranger2: { name: 'WIP', character: ['id', '레인저'], flavour_text: '' },
  },
  base_items: { G: { name: '순풍' } },
  stat_value_handlers: {},
  'stat_translations/passive_skill_stat_descriptions': [],
  'stat_translations/stat_descriptions': [{ ids: ['str'], Korean: [{ condition: [{}], format: ['+#'], index_handlers: [[]], string: '[Strength|힘] {0}' }] }],
};
const entries = convertPassives(raw);
const get = (id: string) => entries.find((e) => e.id === id)!;

test('패시브의 종류와 소속 전직, 효과를 옮긴다', () => {
  expect(get('passives:1')).toMatchObject({ sub: '일반 · 힘 +5', facets: { kind: ['일반'] }, search: '힘 +5', icon: 'Art/x.webp' });
  expect(get('passives:2')).toMatchObject({ name: '몰려드는 바람', facets: { kind: ['주요'], ascendancy: ['데드아이'] } });
  expect(get('passives:2').sections).toContainEqual({ type: 'links', title: '부여하는 스킬', links: [{ id: 'gems:G', label: '순풍' }] });
  expect(get('passives:3').facets.kind).toEqual(['핵심']);
  expect(get('passives:7').sub).toBe('일반');
});

test('효과 코드는 어디에도 남기지 않는다', () => {
  expect(JSON.stringify(entries)).not.toContain('unknown');
});

test('쓸 수 없는 이름이나 미완성 전직에 속한 패시브는 뺀다', () => {
  expect(entries.map((e) => e.id)).toEqual(['passives:1', 'passives:2', 'passives:3', 'passives:7', 'passives:8', 'passives:9', 'passives:12', 'passives:asc:Ranger1']);
});

test('전직을 직업과 소개 문구와 함께 넣는다', () => {
  expect(get('passives:asc:Ranger1')).toMatchObject({ name: '데드아이', sub: '전직 · 레인저', facets: { kind: ['전직'], ascendancy: ['데드아이'] } });
});

test('받는 포인트와 고를 수 있는 패시브를 보여 준다', () => {
  expect(get('passives:8').facts).toEqual([
    { label: '종류', value: '일반' },
    { label: '패시브 포인트', value: '+1' },
    { label: '무기 세트 패시브 포인트', value: '+100' },
  ]);
  expect(get('passives:9').sections).toEqual([
    { type: 'links', title: '선택지', links: [{ id: 'passives:1', label: '힘' }, { id: 'passives:3', label: '카오스 단련' }, { id: 'passives:12', label: '빈 선택지' }] },
  ]);
});
