import type { Lang } from './sources';

const PLACEHOLDER = /\[DNT|DNT\]|UNUSED|^WIP$|^곧 공개$/;

/** 개발용으로 남겨 둔 이름이나 문구인지 판단한다. */
export const isPlaceholder = (text: string): boolean => PLACEHOLDER.test(text);

/** 플레이어에게 보이는 이름인지 판단한다. 한국어 원본에서는 번역되지 않은 이름도 제외한다. */
export function isUsableName(name: string | null | undefined, lang: Lang = 'Korean'): name is string {
  return !!name?.trim() && !isPlaceholder(name) && (lang === 'English' || /[가-힣]/.test(name));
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

/** 이전 게임의 아이템만 모여 있는 폴더 */
const LEGACY_FOLDER = new RegExp(
  '^Metadata/Items/(' +
    [
      'Scarabs', 'AtlasExiles', 'Classic', 'Heist', 'Masters', 'MicrotransactionCurrency', 'UniqueFragments',
      'Currency/Bestiary', 'Currency/ScoutingReports', 'MapFragments/Maven', 'MapFragments/Primordial',
      'QuestItems/Act11', 'QuestItems/Hellscape', 'QuestItems/MapUpgrades', 'QuestItems/ShaperMemoryFragments',
    ].join('|') +
    ')/',
);

/** 지금 게임의 아이템과 같은 폴더에 섞여 있는 이전 게임의 아이템 */
const LEGACY_NAME = new RegExp(
  '^(Currency)?(' +
    [
      // 화폐
      'PassiveRefund', 'AtlasPassiveRefund', 'ConvertToNormal', 'RerollMagic(Shard)?', 'RerollSocket(Colours|Links)', 'RerollImplicit',
      'RerollDefences', 'Imprint(Orb)?', 'PerandusCoin', 'SilverCoin', 'Itemised(Prophecy|CapturedMonster|SextantModifier|Temple)', 'Itemise(CapturedMonster|SextantModifier)', '(Rhoa|Vulture|Toucan|Kiwi|Peacock)Feather',
      'Reroll(Skill|Support)QualityType', 'AddAtlasMod.*', 'SealMap.*', 'RespecShapersOrb', 'UpgradeToRareAndSetSockets(Shard)?',
      'RerollMapType(Shard)?', 'UpgradeMapTier(Shard)?', 'StrongboxQuality.*', 'RerollUnique(Shard)?', 'IncursionVial.*',
      'DelveCrafting.*', 'HarbingerBlessing.*', 'AddGemExperience', 'RitualSplinter', 'RitualStone', 'Eldritch.*', 'ConflictOrb',
      'UpgradeInfluenceMod', 'EnkindlingOrb', 'InstillingOrb', 'Hellscape.*', 'ExtractOil', 'HarvestSeed.*', 'Heist.*',
      'BreachUpgradeUnique.*', 'Breach(Fire|Cold|Lightning|Physical|Chaos)Shard', 'Legion.*',
      // 지도 조각과 열쇠
      'VaalFragments?\\d.*', 'ProphecyFragment.*', '(Uber)?(Elder|Shaper|Sirus)Fragment.*', 'FragmentPantheonFlask',
      'BreachFragment(Fire|Cold|Lightning|Physical|Chaos)\\d*', 'OfferingToTheGoddess.*', 'MavenKey.*', 'HarvestBossKey', 'WildwoodFragment',
      'RitualFragment', 'ClassicVaultKey', '340VaultKey', 'VoidbornVaultKey', 'Uber.*VaultKey',
      // 퀘스트
      'ShaperKey', 'AtlasSkillBookElder',
    ].join('|') +
    ')$',
);

/** 데이터에 남아 있지만 POE2에서 쓰지 않는 이전 게임의 아이템인지 판단한다. */
export const isLegacyItem = (id: string): boolean => LEGACY_FOLDER.test(id) || LEGACY_NAME.test(id.slice(id.lastIndexOf('/') + 1));
