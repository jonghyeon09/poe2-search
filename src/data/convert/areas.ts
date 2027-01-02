import { isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { plain } from '../text';
import type { Entry } from '../types';

/** 10 이상은 본편의 막이 아니라 최종 콘텐츠에 쓰는 값이다. */
const LAST_ACT = 9;

/** 지역처럼 저장되어 있지만 플레이어가 가지 않는 화면과 개발용 지역 */
const NOT_AREAS = new Set(['Design_Lite', 'Programming', 'G_login', 'CharacterSelect', 'CurrentTown']);

export function convertAreas(raw: RawFiles): Entry[] {
  return Object.entries<any>(raw.world_areas)
    .filter(([id, a]) => isUsableName(a.name, raw.lang) && !NOT_AREAS.has(id))
    .map(([id, a]): Entry => {
      const kind = a.tags.includes('map') ? '지도' : a.is_town ? '마을' : id.includes('Hideout') ? '은신처' : '일반';
      const inStory = (kind === '마을' || kind === '일반') && a.act >= 1 && a.act <= LAST_ACT;
      const act = inStory ? `${a.act}막` : undefined;
      const links = (a.connections as string[])
        .filter((c) => raw.world_areas[c])
        .map((c) => ({ id: `areas:${c}`, label: plain(raw.world_areas[c].name) }));
      const level = a.area_level > 0 ? String(a.area_level) : undefined;

      return {
        id: `areas:${id}`,
        cat: 'areas',
        name: plain(a.name),
        sub: [kind, act, level && `레벨 ${level}`].filter(Boolean).join(' · '),
        search: '',
        facets: { kind: [kind], ...(act && { act: [act] }) },
        ranges: level ? { level: [a.area_level] } : {},
        facts: [
          { label: '종류', value: kind },
          ...(act ? [{ label: '막', value: act }] : []),
          ...(level ? [{ label: '지역 레벨', value: level }] : []),
          { label: '순간이동 장치', value: a.has_waypoint ? '있음' : '없음' },
        ],
        sections: links.length ? [{ type: 'links', title: '연결된 지역', links }] : [],
      };
    });
}
