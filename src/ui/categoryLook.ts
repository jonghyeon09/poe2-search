import type { CategoryId } from '../data/types';

/** 아래쪽 막대에 쓰는 짧은 이름과 첫 화면의 소개 */
export const CATEGORY_LOOK: Record<CategoryId, { short: string; intro: string }> = {
  bases: { short: '베이스', intro: '장비와 화폐의 수치, 붙을 수 있는 옵션' },
  mods: { short: '옵션', intro: '단계별 수치와 붙는 부위' },
  gems: { short: '젬', intro: '레벨별 수치와 추천 보조 젬' },
  augments: { short: '증강', intro: '룬과 영혼 핵의 부위별 효과' },
  passives: { short: '패시브', intro: '패시브 효과와 전직별 선택지' },
  areas: { short: '지역', intro: '지역 레벨과 연결된 지역' },
  keywords: { short: '용어', intro: '게임에 나오는 용어의 뜻' },
  uniques: { short: '고유', intro: '고유 아이템의 종류와 모습' },
};
