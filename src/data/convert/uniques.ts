import { isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { plain } from '../text';
import type { Entry } from '../types';
import { iconPath } from './common';

/** 고유 아이템 파일은 다른 파일과 다른 종류 이름을 쓴다. */
const CLASSES: Record<string, string> = {
  'Body Armour': '갑옷',
  Helmet: '투구',
  Ring: '반지',
  Gloves: '장갑',
  Amulet: '목걸이',
  Shield: '방패',
  Boots: '장화',
  Belt: '허리띠',
  Mace: '철퇴',
  Jewel: '주얼',
  Sword: '검',
  Axe: '도끼',
  Sceptre: '셉터',
  Staff: '지팡이',
  Bow: '활',
  Wand: '마법봉',
  Charm: '호신부',
  Spear: '창',
  Quiver: '화살통',
  Focii: '집중구',
  Warstaff: '육척봉',
  Crossbow: '쇠뇌',
  Flask: '플라스크',
  Talisman: '부적',
  Dagger: '단검',
  Flail: '도리깨',
  Claw: '클로',
};

const NOTICE = '이 데이터에는 고유 아이템의 옵션이 들어 있지 않습니다.';

export function convertUniques(raw: RawFiles): Entry[] {
  return Object.entries<any>(raw.uniques)
    .filter(([, u]) => isUsableName(u.name, raw.lang))
    .map(([id, u]): Entry => {
      const kind = CLASSES[u.item_class];
      return {
        id: `uniques:${id}`,
        cat: 'uniques',
        name: plain(u.name),
        sub: kind ?? '고유 아이템',
        icon: iconPath(u.visual_identity?.dds_file),
        search: '',
        facets: kind ? { class: [kind] } : {},
        ranges: {},
        facts: kind ? [{ label: '종류', value: kind }] : [],
        sections: [{ type: 'text', title: '안내', lines: [[{ t: NOTICE }]] }],
      };
    });
}
