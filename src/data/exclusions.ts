const PLACEHOLDER = /\[DNT|DNT\]|UNUSED|^WIP$|^곧 공개$/;

/** 개발용으로 남겨 둔 이름이나 문구인지 판단한다. */
export const isPlaceholder = (text: string): boolean => PLACEHOLDER.test(text);

/** 플레이어에게 보이는 한글 이름인지 판단한다. */
export function isUsableName(name: string | null | undefined): name is string {
  return !!name && !isPlaceholder(name) && /[가-힣]/.test(name);
}

/** 플레이어가 얻을 수 없거나 이전 게임에서 남은 아이템 종류 */
export const EXCLUDED_ITEM_CLASSES: ReadonlySet<string> = new Set([
  'HiddenItem',
  'InstanceLocalItem',
  'Microtransaction',
  'GiftBox',
  'ConventionTreasure',
  'ArchnemesisMod',
  'AssassinCoin',
  'MemoryLine',
  'AtlasUpgradeItem',
  'PantheonSoul',
  'Incubator',
  'IncubatorStackable',
  'DelveSocketableCurrency',
  'DelveStackableSocketableCurrency',
  'SentinelDrone',
  'DivinationCard',
  'IncursionItem',
  'HeistObjective',
  'HeistContract',
  'HeistBlueprint',
  'HeistEquipmentWeapon',
  'HeistEquipmentTool',
  'HeistEquipmentUtility',
  'HeistEquipmentReward',
  'PinnacleKey_OLD',
  'UncutSkillGem_OLD',
  'UncutSupportGem_OLD',
  'UncutReservationGem_OLD',
]);
