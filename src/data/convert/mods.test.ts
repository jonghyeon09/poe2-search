import gloves from '../../../tests/fixtures/gloves.json';
import { richToText } from '../text';
import { convertMods } from './mods';

const mittId = Object.keys(gloves.base_items)[0];
const mod = (name: string, level: number, text: string) => ({ name, required_level: level, text, implicit_tags: [] });

describe('실제 장갑 자료', () => {
  const { entries, pools, poolByBase } = convertMods(gloves);
  const pool = pools[poolByBase[mittId]];

  test('거대한 미트에는 접두어 10계열과 접미어 17계열이 붙는다', () => {
    expect(pool.prefix).toHaveLength(10);
    expect(pool.suffix).toHaveLength(17);
  });

  test('목록은 단계가 아니라 계열 하나를 한 줄로 만든다', () => {
    const fire = entries.find((e) => e.id === 'mods:suffix:FireResistance')!;
    expect(fire.name).toBe('화염 저항 +(41-45)%');
    expect(fire.alias).toContain('체오쉬');
    expect(fire.ranges.level).toEqual([82, 71, 60, 48, 36, 24, 12, 1]);
    expect(fire.facets).toMatchObject({ gen: ['접미어'], class: ['장갑'] });
    expect(fire.facets.tag).toContain('화염');
    expect(fire.sections).toHaveLength(1);
    expect(fire.sections[0]).toMatchObject({ type: 'tiers', title: '장갑' });
  });

  test('아이템에 붙는 옵션은 최고 단계의 수치와 단계 수를 갖는다', () => {
    const fire = pool.suffix.find((r) => r.id === 'mods:suffix:FireResistance')!;
    expect(fire).toMatchObject({ tiers: 8, level: 82 });
    expect(richToText(fire.text)).toBe('화염 저항 +(41-45)%');
  });

  test('여러 줄인 문구는 한 줄로 이어 붙인다', () => {
    const both = pool.prefix.find((r) => r.id === 'mods:prefix:LocalIncreasedArmourAndLife')!;
    expect(richToText(both.text)).toBe('방어도 (39-42)% 증가 / 생명력 최대치 +(42-49)');
  });
});

describe('종류마다 다른 단계', () => {
  const base = (item_class: string, name: string) => ({ item_class, name });
  const raw = {
    base_items: { g: base('Gloves', '가죽 장갑'), r: base('Ring', '금 반지'), a: base('Amulet', '금 목걸이'), h: base('HeistContract', '계약서'), w: base('Ring', 'WIP') },
    item_classes: { Gloves: { name: '장갑' }, Ring: { name: '반지' }, Amulet: { name: '목걸이' }, HeistContract: { name: '계약' } },
    tag_details: {},
    mods: { L1: mod('튼튼한', 1, '생명력 +1'), L2: mod('- 거인', 50, '생명력 +2'), E: mod('빈', 60, ''), H: mod('강탈', 1, '강탈 옵션') },
    mods_by_base: {
      장갑: { x: { bases: ['g'], mods: { prefix: { Life: { L1: 1 } }, corrupted: { Life: { L1: 1 } } } } },
      반지: { x: { bases: ['r'], mods: { prefix: { Life: { L1: 1, L2: 50, E: 60 } } } }, y: { bases: ['w'], mods: { prefix: { OnlyWip: { L1: 1 } } } } },
      목걸이: { x: { bases: ['a'], mods: { prefix: { Life: { L2: 50, L1: 1 } } } } },
      계약: { x: { bases: ['h'], mods: { prefix: { Heist: { H: 1 } } } } },
    },
  };
  const { entries, poolByBase } = convertMods(raw);

  test('단계 구성이 같은 종류끼리 묶는다', () => {
    const life = entries.find((e) => e.id === 'mods:prefix:Life')!;
    expect(life.sections.map((s) => 'title' in s && s.title)).toEqual(['장갑', '반지, 목걸이']);
    expect(life.name).toBe('생명력 +2');
    expect(life.alias).toEqual(['거인', '튼튼한']);
  });

  test('제외된 아이템에만 붙는 옵션은 만들지 않는다', () => {
    expect(entries.map((e) => e.id)).toEqual(['mods:prefix:Life']);
    expect(Object.keys(poolByBase).sort()).toEqual(['a', 'g', 'r']);
  });
});
