import { richToText } from '../text';
import type { Dataset, Entry, Section } from '../types';
import { convertAll } from './index';
import { convertAreas } from './areas';
import { convertAugments } from './augments';
import { convertGems } from './gems';
import { convertKeywords } from './keywords';
import { convertUniques } from './uniques';

const texts = (s: Section) => (s.type === 'text' ? s.lines.map(richToText) : []);

describe('스킬 젬', () => {
  const gem = (o: object) => ({ base_item: { display_name: '연쇄 번개' }, gem_type: 'active', color: 'b', tags: ['spell', 'intelligence'], grants_skills: ['Arc'], icon_dds_file: 'Art/arc.dds', ...o });
  const raw = {
    gem_tags: { spell: '[Spell|주문]', intelligence: null },
    base_items: {},
    skill_gems: {
      arc: gem({ recommended_supports: ['sup', 'wip'] }),
      sup: gem({ base_item: { display_name: '연쇄 I' }, gem_type: 'support', color: 'g', support_text: '[Projectile|투사체]에 적용됩니다.', grants_skills: ['Sup'] }),
      wip: gem({ base_item: { display_name: 'WIP' } }),
      bow: gem({ base_item: { display_name: '번개 화살' }, grants_skills: ['Bow'] }),
      spirit: gem({ base_item: { display_name: '화신' }, gem_type: 'spirit', color: 'w', grants_skills: ['Buff'] }),
    },
    skills: {
      Arc: {
        active_skill: { description: '번개가 [Chain|연쇄]합니다.' },
        cast_time: 1100,
        per_level: { '1': { costs: { Mana: 8 } }, '10': { costs: { Mana: 30 } } },
        static: {},
        stat_sets: [
          { label: ['Hidden', '숨겨짐', false, false, true], per_level: { '1': { stat_text: { h: '숨은 문구' } } }, static: {} },
          { per_level: { '10': { stat_text: { d: '8~146 [Lightning|번개] 피해' } }, '1': { stat_text: { d: '1~5 [Lightning|번개] 피해' } } }, static: { stat_text: { c: '감전 50% 증가' } } },
          { label: ['Explosion', '폭파', true, true, true], per_level: { '1': {} }, static: { stat_text: { r: '반경 2미터' } } },
        ],
      },
      Sup: { per_level: { '1': {} }, static: { cost_multiplier: 120 }, stat_sets: [{ per_level: { '1': {} }, static: { stat_text: { a: '연쇄 +1회' } } }] },
      Bow: {
        per_level: { '1': { costs: { Mana: 6 } } },
        static: { attack_speed_multiplier: -15 },
        stat_sets: [
          { per_level: { '1': { damage_multiplier: 80, crit_chance: 700 }, '10': { damage_multiplier: 153 } }, static: {} },
          { label: ['Beam', '광선', true], per_level: {}, static: { damage_multiplier: 60, crit_chance: 500 } },
        ],
      },
      Buff: { active_skill: { description: '' }, per_level: { '1': { reservations: { spirit: 30 } } }, static: {}, stat_sets: [] },
    },
  };
  const entries = convertGems(raw);
  const arc = entries.find((e) => e.id === 'gems:arc')!;

  test('종류, 색상, 태그로 나눈다', () => {
    expect(arc.facets).toEqual({ type: ['액티브'], color: ['파랑'], tag: ['주문'] });
    expect(entries.map((e) => [e.id, e.facets.type[0], e.facets.color[0]])).toEqual([
      ['gems:arc', '액티브', '파랑'],
      ['gems:sup', '보조', '초록'],
      ['gems:bow', '액티브', '파랑'],
      ['gems:spirit', '정신력', '흰색'],
    ]);
  });

  test('설명과 고정 효과, 이름 붙은 효과 묶음을 나눈다', () => {
    expect(arc.sections.filter((s) => s.type === 'text').map((s) => [s.type === 'text' && s.title, texts(s)])).toEqual([
      ['설명', ['번개가 연쇄합니다.']],
      ['효과', ['감전 50% 증가']],
      ['폭파', ['반경 2미터']],
    ]);
    expect(JSON.stringify(arc)).not.toContain('숨은 문구');
  });

  test('레벨마다 소모값과 수치를 낮은 레벨부터 보여 준다', () => {
    const s = arc.sections.find((x) => x.type === 'levels')!;
    expect(s.type === 'levels' && s.levels.map((l) => [l.level, l.lines.map(richToText)])).toEqual([
      [1, ['마나 소모 8', '1~5 번개 피해']],
      [10, ['마나 소모 30', '8~146 번개 피해']],
    ]);
  });

  test('보조 젬 설명과 소모 배율, 정신력 점유를 보여 준다', () => {
    const sup = entries.find((e) => e.id === 'gems:sup')!;
    expect(sup.sub).toContain('투사체에 적용됩니다.');
    expect(sup.facts).toContainEqual({ label: '소모 배율', value: '120%' });
    const spirit = entries.find((e) => e.id === 'gems:spirit')!;
    const s = spirit.sections.find((x) => x.type === 'levels')!;
    expect(s.type === 'levels' && s.levels[0].lines.map(richToText)).toEqual(['정신력 점유 30']);
  });

  test('공격 피해 배율과 치명타 확률, 공격 속도를 보여 준다', () => {
    const [fixed, levels, beam] = entries.find((e) => e.id === 'gems:bow')!.sections;
    expect(texts(fixed)).toEqual(['공격 속도 기본의 85%']);
    expect(levels.type === 'levels' && levels.levels.map((l) => l.lines.map(richToText))).toEqual([
      ['마나 소모 6', '공격 피해 기본의 80%', '치명타 확률 7%'],
      ['공격 피해 기본의 153%'],
    ]);
    expect(texts(beam)).toEqual(['공격 피해 기본의 60%', '치명타 확률 5%']);
  });

  test('추천 보조 젬을 연결한다', () => {
    expect(arc.sections).toContainEqual({ type: 'links', title: '추천 보조 젬', links: [{ id: 'gems:sup', label: '연쇄 I' }, { id: 'gems:wip', label: 'WIP' }] });
  });
});

test('증강 아이템의 부위별 효과와 결속 효과를 나눈다', () => {
  const [rune] = convertAugments({
    base_items: { r: { name: '알두르의 룬', visual_identity: { dds_file: 'Art/r.dds' } }, x: { name: 'WIP' } },
    augments: {
      r: {
        type_name: '[Rune|룬]',
        required_level: 65,
        limit: '1 [AldursLegacy|알두르의 유산]',
        categories: {
          Shield: { target: '방패', stat_text: ['[Block|막기] 확률 +5%'], bonded_stat_text: ['최대 [Ward|룬 수호] +50'] },
          Bow: { target: ['활', '창'], stat_text: ['피해 증가'] },
        },
      },
      x: { type_name: '룬', categories: {} },
    },
  });
  expect(rune).toMatchObject({ name: '알두르의 룬', icon: 'Art/r.webp', facets: { type: ['룬'], slot: ['방패', '활', '창'] }, ranges: { level: [65] } });
  expect(rune.facts).toContainEqual({ label: '장착 제한', value: '1 알두르의 유산' });
  expect(rune.sections.map((s) => s.type === 'text' && [s.title, texts(s)])).toEqual([
    ['방패', ['막기 확률 +5%']],
    ['방패 결속 효과', ['최대 룬 수호 +50']],
    ['활, 창', ['피해 증가']],
  ]);
});

describe('지역', () => {
  const area = (o: object) => ({ name: '강둑', act: 1, area_level: 1, tags: [], is_town: false, has_waypoint: false, connections: [], ...o });
  const convert = (id: string, o: object) => convertAreas({ world_areas: { [id]: area(o), G1_2: area({ name: '숲' }) } })[0];

  test('막 값이 10이어도 지도 태그가 있으면 지도다', () => {
    expect(convert('MapHive', { tags: ['map'], act: 10, area_level: 65 })).toMatchObject({ facets: { kind: ['지도'] }, ranges: { level: [65] } });
    expect(convert('MapHive', { tags: ['map'], act: 10 }).facets).not.toHaveProperty('act');
  });

  test('마을, 은신처, 일반 지역을 구분한다', () => {
    expect(convert('G1_town', { is_town: true }).facets).toEqual({ kind: ['마을'], act: ['1막'] });
    expect(convert('MapHideoutShoreline_Claimable', { act: 4 }).facets).toEqual({ kind: ['은신처'] });
    expect(convert('G1_1', {}).facets).toEqual({ kind: ['일반'], act: ['1막'] });
    expect(convert('ExpeditionLogBook_Reef', { act: 10 }).facets).toEqual({ kind: ['일반'] });
  });

  test('플레이어가 가지 않는 화면은 뺀다', () => {
    for (const id of ['Design_Lite', 'Programming', 'G_login', 'CharacterSelect', 'CurrentTown']) expect(convert(id, {}).id).toBe('areas:G1_2');
  });

  test('순간이동 장치와 연결된 지역을 보여 준다', () => {
    const e = convert('G1_1', { has_waypoint: true, connections: ['G1_2', 'G9_missing'] });
    expect(e.facts).toContainEqual({ label: '순간이동 장치', value: '있음' });
    expect(e.sections).toEqual([{ type: 'links', title: '연결된 지역', links: [{ id: 'areas:G1_2', label: '숲' }] }]);
  });
});

test('정의가 없는 용어는 넣지 않는다', () => {
  const list = convertKeywords({ keywords: { Shock: { term: '[Shock|감전]', definition: '피해가 증가합니다.\r\n둘째 줄' }, None: { term: '없음', definition: '' }, Dnt: { term: 'WIP', definition: '가' } } });
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ id: 'keywords:Shock', name: '감전', sub: '피해가 증가합니다.' });
});

test('고유 아이템에는 옵션이 없다는 안내를 붙인다', () => {
  const [u] = convertUniques({ uniques: { Treefingers: { name: '나무손가락', item_class: 'Gloves', visual_identity: { dds_file: 'Art/t.dds' } } } });
  expect(u).toMatchObject({ name: '나무손가락', sub: '장갑', facets: { class: ['장갑'] } });
  expect(u.sections).toEqual([{ type: 'text', title: '안내', lines: [[{ t: '이 데이터에는 고유 아이템의 옵션이 들어 있지 않습니다.' }]] }]);
});

describe('전체 변환', () => {
  const empty = {
    base_items: {}, item_classes: {}, mods: {}, mods_by_base: {}, tag_details: {}, skill_gems: {}, skills: {}, gem_tags: {}, augments: {},
    ascendancies: {}, uniques: {}, stat_value_handlers: {}, 'passive_skill_trees/Default': { passives: {} },
    'stat_translations/passive_skill_stat_descriptions': [], 'stat_translations/stat_descriptions': [],
  };
  const a = (name: string, connections: string[] = []) => ({ name, act: 1, area_level: 1, tags: [], is_town: false, has_waypoint: false, connections });
  const d: Dataset = convertAll(
    {
      ...empty,
      world_areas: { a: a('숲', ['b', 'c']), b: a('늪'), c: a('늪'), d: a('성', ['wip']), wip: a('WIP') },
      keywords: { Shock: { term: '감전', definition: '[Shock|감전]과 [Nothing|없는 용어]' } },
    },
    '1.2',
  );
  const get = (id: string): Entry => d.entries.find((e) => e.id === id)!;

  test('합쳐진 항목으로 연결을 옮기고 중복을 없앤다', () => {
    expect(d.gameVersion).toBe('1.2');
    expect(d.entries.map((e) => e.id)).toEqual(['areas:a', 'areas:b', 'areas:d', 'keywords:Shock']);
    expect(get('areas:a').sections).toEqual([{ type: 'links', title: '연결된 지역', links: [{ id: 'areas:b', label: '늪' }] }]);
  });

  test('대상이 없는 연결과 용어 표시는 지운다', () => {
    expect(get('areas:d').sections).toEqual([]);
    const s = get('keywords:Shock').sections[0];
    expect(s.type === 'text' && s.lines[0]).toEqual([{ t: '감전', k: 'Shock' }, { t: '과 ' }, { t: '없는 용어' }]);
  });

  test('영문 원본의 이름과 설명을 같은 항목에 연결한다', () => {
    const areas = { a: a('숲'), b: a('늪'), c: a('늪'), d: a('성') };
    const withEn = convertAll(
      {
        ...empty,
        world_areas: areas,
        keywords: { Shock: { term: '감전', definition: '받는 피해 증가' } },
        en: {
          ...empty,
          world_areas: { a: a('Forest'), b: a('Swamp'), c: a('Bog'), d: a('[DNT] Castle') },
          keywords: { Shock: { term: 'Shock', definition: '[Damage|damage] taken is increased' } },
        },
      },
      '1.2',
    );
    const en = (id: string) => withEn.entries.find((e) => e.id === id)!.en;
    expect(en('areas:a')).toEqual({ names: ['Forest'], search: '' });
    // 한국어로는 같아서 합쳐진 항목도 각각의 영문 이름으로 찾을 수 있어야 한다.
    expect(en('areas:b')).toEqual({ names: ['Swamp', 'Bog'], search: '' });
    expect(en('areas:d')).toBeUndefined();
    expect(en('keywords:Shock')).toEqual({ names: ['Shock'], search: 'damage taken is increased' });
  });
});
