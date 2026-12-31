import { EXCLUDED_ITEM_CLASSES, isLegacyItem, isUsableName } from './exclusions';

test.each(['', null, undefined, 'WIP', '곧 공개', '[DNT] Ship', '[DNT-UNUSED] 활', 'All Black'])(
  '%s은 이름으로 쓰지 않는다',
  (name) => expect(isUsableName(name)).toBe(false),
);

test('한글 이름은 사용한다', () => {
  expect(isUsableName('거대한 미트')).toBe(true);
  expect(isUsableName('살아 있는 번개 II')).toBe(true);
});

test('이전 게임에서 남은 종류는 제외하고 장비는 남긴다', () => {
  expect(EXCLUDED_ITEM_CLASSES.has('HeistContract')).toBe(true);
  expect(EXCLUDED_ITEM_CLASSES.has('SentinelDrone')).toBe(true);
  expect(EXCLUDED_ITEM_CLASSES.has('Gloves')).toBe(false);
});

test.each([
  'Scarabs/ScarabBreach1', 'Currency/ScoutingReports/AtlasScoutingReportUnique', 'Currency/CurrencyDelveCraftingFire',
  'Currency/CurrencyRerollSocketColours', 'MapFragments/Maven/MavenMapVoid1', 'Heist/QuestContracts/HeistContractTutorial',
  'QuestItems/MapUpgrades/MapUpgradeTier1_1', 'QuestItems/SkillBooks/AtlasSkillBookElder', 'MapFragments/CurrencyBreachFragmentFire3',
  'Currency/CurrencyHellscapeRerollRare', 'MapFragments/UberMavenVaultKey',
])('이전 게임에서 남은 %s은 제외한다', (path) => expect(isLegacyItem(`Metadata/Items/${path}`)).toBe(true));

test.each([
  'Currency/CurrencyRerollRare', 'Currency/CurrencyUpgradeRandomly', 'Currency/CurrencyIncursionCorrupt1', 'Currency/CurrencyJewelleryQualityLife',
  'Ultimatum/ItemisedTrial', 'QuestItems/SkillBooks/AtlasSkillBookAbyss1', 'QuestItems/Gallows/Act1/Lute', 'MapFragments/CurrencyBreachFragment',
  'Currency/CurrencyAddEquipmentSocket', 'Currency/CurrencyBreachShard', 'Ultimatum/TrialmasterKey1',
])('지금 게임의 %s은 남긴다', (path) => expect(isLegacyItem(`Metadata/Items/${path}`)).toBe(false));
