# POE2 정보 검색 앱 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 한국어 POE2 데이터를 여덟 카테고리로 검색하고 조건으로 좁혀 보는 Windows·Mac 데스크탑 앱을 만듭니다.

**Architecture:** 원본 JSON을 순수 TypeScript 변환 모듈이 하나의 `Dataset`으로 바꾸며, 이 모듈을 빌드 스크립트와 앱 내부 갱신이 함께 사용합니다. Web Worker가 `Dataset`을 메모리에 올려 검색과 조건 처리를 맡고, React 화면은 Worker의 결과만 그립니다. 모든 카테고리가 같은 `Entry` 형태를 쓰므로 목록, 조건, 상세 화면은 각각 하나의 공통 부품입니다.

**Tech Stack:** Tauri 2, TypeScript, React 19, Vite, Vitest, Testing Library, Playwright, `@tauri-apps/plugin-fs`, `@tanstack/react-virtual`

**Spec:** `docs/superpowers/specs/2026-12-31-poe2-search-app-design.md`

## Global Constraints

- 원본 주소: `https://repoe-fork.github.io/poe2/Korean/<파일>.min.json`, 버전 `https://repoe-fork.github.io/poe2/version.txt`, 그림 `https://repoe-fork.github.io/poe2/<경로>.webp`
- 앱은 `repoe-fork.github.io` 외의 외부 주소에 접속하지 않습니다. CSP의 `connect-src`로 강제합니다.
- 지원 환경: Windows 10 이상 x64, macOS 12 이상(Apple Silicon, Intel)
- 카테고리 이름과 순서: 아이템 베이스, 아이템 옵션, 스킬 젬, 증강 아이템, 패시브와 전직, 지역, 용어 설명, 고유 아이템
- 화면 문구는 한국어 존댓말이며, 화면에 `[`, `]`, `|`, 효과 코드, `DNT`, `WIP`가 나타나면 안 됩니다.
- 입력을 멈춘 뒤 0.1초 안에 결과가 나타나야 합니다.
- 첫 버전에서 제외: 시세, 고유 아이템의 옵션, 게임 화면 위 표시, 트리 그림, 즐겨찾기, 계정, 영어 이름 검색, 초성 검색, 밝은 화면, 앱 자체의 자동 업데이트
- Rust 코드는 Tauri 기본 실행 코드와 플러그인 등록만 둡니다.
- 패키지는 설치 시점의 최신 안정판을 사용하고 `package-lock.json`과 `Cargo.lock`을 커밋합니다.
- 원본 데이터와 `public/data/dataset.json`은 커밋하지 않고 `npm run data`로 만듭니다.

## Review Focus

- 저장된 데이터가 깨졌거나 이전 앱의 형식인 경우: 오류 화면 대신 앱에 포함된 데이터로 켜져야 합니다. (Task 8)
- 새 버전의 앱을 설치했는데 이전에 받은 데이터가 더 오래된 경우: 앱에 포함된 새 데이터를 사용해야 합니다. (Task 8)
- 한글을 조합하는 중인 입력(`번ㄱ`): 결과가 비었다가 다시 나타나지 않고 `번`의 결과를 유지해야 합니다. (Task 6)
- `+(41-45)%`나 `[`처럼 특수 문자가 든 검색어: 오류 없이 글자 그대로 찾아야 합니다. (Task 6)
- 와이파이 로그인 화면이 정상 응답으로 HTML을 돌려주거나, 받는 도중 원본이 새 버전으로 바뀐 경우: 새 데이터를 버리고 기존 데이터를 유지해야 합니다. (Task 8)

## File Structure

| 경로 | 책임 |
| --- | --- |
| `src/data/types.ts` | `Dataset`, `Entry`, 상세 정보 형식 |
| `src/data/categories.ts` | 카테고리 이름, 순서, 조건 정의 |
| `src/data/sources.ts` | 원본 파일 목록과 내려받기 |
| `src/data/text.ts` | 용어 표시와 서식 표시 해석 |
| `src/data/exclusions.ts` | 개발용 이름 규칙과 제외할 아이템 종류 목록 |
| `src/data/statText.ts` | 효과 코드를 문장으로 변환 |
| `src/data/convert/*.ts` | 카테고리별 변환과 `convertAll` |
| `src/data/validate.ts` | 새 데이터 검증 |
| `src/search/{engine,worker,client}.ts` | 검색, Worker, 화면용 호출 창구 |
| `src/platform/{storage,updater,images}.ts` | 파일 저장, 갱신, 그림 저장 |
| `src/ui/*.tsx`, `src/ui/theme.css` | 화면 |
| `scripts/build-data.ts` | `public/data/dataset.json` 생성 |
| `src-tauri/` | Tauri 설정과 실행 코드 |
| `.github/workflows/{ci,release}.yml` | 검사와 설치 파일 생성 |

---

### Task 1: 프로젝트 뼈대와 빈 앱

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/ui/App.tsx`, `src-tauri/*`, `.gitignore`, `.github/workflows/ci.yml`
- Test: `src/ui/App.test.tsx`

**Interfaces:**
- Produces: `export function App(): JSX.Element`; npm 스크립트 `dev`, `build`, `test`(vitest run), `typecheck`, `data`, `e2e`, `tauri`

- [ ] **Step 0:** 저장소에 설계 문서(`docs/superpowers/specs/`), 이 계획(`docs/superpowers/plans/`), 화면 시안(`docs/design/mockup.html`)을 먼저 커밋합니다. 원본은 `/mnt/project-files/poe2-app/`에 있습니다.
- [ ] **Step 1:** `create-tauri-app`의 `react-ts` 틀로 만들고 예제 코드를 지웁니다. Vitest 환경은 `jsdom`으로 설정합니다.
- [ ] **Step 2: 실패하는 테스트 작성**

```tsx
test('앱 이름이 보인다', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'POE2 정보 검색' })).toBeInTheDocument();
});
```

- [ ] **Step 3:** `npm test`를 실행해 실패를 확인하고, 제목만 있는 `App`을 구현한 뒤 통과를 확인합니다.
- [ ] **Step 4:** `src-tauri/tauri.conf.json`을 설정합니다: `productName` `POE2 정보 검색`, `identifier` `io.github.jonghyeon09.poe2search`, 창 1280×800(최소 480×560), `bundle.macOS.minimumSystemVersion` `12.0`, `bundle.macOS.signingIdentity` `-`, `bundle.targets` `["nsis","dmg"]`, CSP `default-src 'self'; connect-src 'self' ipc: http://ipc.localhost https://repoe-fork.github.io; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:`
- [ ] **Step 5:** `plugin-fs`를 등록하고, `capabilities/default.json`에서 `$APPDATA/**`와 `$APPCACHE/**`만 읽고 쓰도록 허용합니다.
- [ ] **Step 6:** `ci.yml`은 push마다 ubuntu에서 `npm ci`, `npm run typecheck`, `npm test`, `npm run build`를 실행하고, windows-latest와 macos-latest에서 `cargo check --manifest-path src-tauri/Cargo.toml`을 실행합니다. `cargo check` 전에 `npm ci`와 `npm run build`를 실행해 `dist`를 만듭니다.
- [ ] **Step 7:** `npm run typecheck && npm test && npm run build`가 모두 성공하면 `chore: scaffold tauri app`으로 커밋합니다.

### Task 2: 데이터 형식, 문구 해석, 제외 규칙

**Files:**
- Create: `src/data/types.ts`, `src/data/categories.ts`, `src/data/text.ts`, `src/data/exclusions.ts`
- Test: `src/data/text.test.ts`, `src/data/exclusions.test.ts`

**Interfaces:**
- Produces:

```ts
// types.ts
export type CategoryId = 'bases'|'mods'|'gems'|'augments'|'passives'|'areas'|'keywords'|'uniques';
export interface Segment { t: string; k?: string }          // k: keywords 원본 키
export type Rich = Segment[];
export interface EntryLink { id: string; label: string }
export interface Tier { name: string; text: Rich; level: number }
export type Section =
  | { type: 'text'; title: string; lines: Rich[] }
  | { type: 'links'; title: string; links: EntryLink[] }
  | { type: 'tiers'; title: string; tiers: Tier[] }          // 높은 단계부터
  | { type: 'levels'; title: string; levels: { level: number; lines: Rich[] }[] }
  | { type: 'modPool'; poolId: string };
export interface Entry {
  id: string;                    // `${cat}:${원본 키}`
  cat: CategoryId;
  name: string; sub: string;     // sub: 목록의 둘째 줄
  icon?: string;                 // 'Art/....webp'
  alias?: string[];              // 이름처럼 검색되는 다른 이름
  search: string;                // 설명 검색용 일반 글자
  facets: Record<string, string[]>;
  ranges: Record<string, number[]>;
  facts: { label: string; value: string }[];
  sections: Section[];
}
export interface ModRef { id: string; text: Rich; tiers: number; level: number }
export interface ModPool { prefix: ModRef[]; suffix: ModRef[] }
export const SCHEMA_VERSION = 1;
export interface Dataset {
  schemaVersion: number; gameVersion: string;
  entries: Entry[]; pools: Record<string, ModPool>;
}
// categories.ts
export interface FilterDef { key: string; label: string; kind: 'multi'|'range' }
export const CATEGORIES: { id: CategoryId; label: string; filters: FilterDef[] }[];
// text.ts
export function parseRich(raw: string): Rich;
export function plain(raw: string): string;
// exclusions.ts
export function isUsableName(name: string|null|undefined): boolean;
export const EXCLUDED_ITEM_CLASSES: ReadonlySet<string>;
```

- `CATEGORIES`의 조건: bases `class` 종류, `level` 요구 레벨(range), `attr` 요구 능력치 / mods `gen` 접두어·접미어, `class` 붙는 부위, `tag` 속성, `level` 필요 레벨(range) / gems `type` 종류, `color` 색상, `tag` 태그 / augments `type` 종류, `slot` 장착 부위, `level` 요구 레벨(range) / passives `kind` 종류, `ascendancy` 전직 / areas `act` 막, `level` 지역 레벨(range), `kind` 종류 / keywords 없음 / uniques `class` 종류

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
expect(parseRich('[Resistances|화염] 저항 +(41-45)%')).toEqual([{ t: '화염', k: 'Resistances' }, { t: ' 저항 +(41-45)%' }]);
expect(plain('[Spell] 피해')).toBe('Spell 피해');
expect(plain("<<ExpedRuneLightning>><rgb(219,217,206)>{번개 룬}")).toBe('번개 룬');
expect(plain("<font:'fontin'>{<italic>{안쪽}}")).toBe('안쪽');
expect(plain('첫 줄\r\n둘째 줄')).toBe('첫 줄\n둘째 줄');
expect(plain('닫히지 않은 [괄호')).not.toMatch(/[[\]|]/);

for (const n of ['', null, 'WIP', '곧 공개', '[DNT] Ship', '[DNT-UNUSED] 활', 'All Black']) expect(isUsableName(n)).toBe(false);
expect(isUsableName('거대한 미트')).toBe(true);
expect(EXCLUDED_ITEM_CLASSES.has('HeistContract')).toBe(true);
expect(EXCLUDED_ITEM_CLASSES.has('Gloves')).toBe(false);
```

- [ ] **Step 2:** `npx vitest run src/data`로 실패를 확인합니다.
- [ ] **Step 3:** 구현합니다. 중첩된 `<태그>{...}`는 안쪽 글자만 남기고, 짝이 맞지 않는 기호는 지웁니다. `EXCLUDED_ITEM_CLASSES`의 초기 목록은 다음과 같습니다: `HiddenItem, InstanceLocalItem, Microtransaction, GiftBox, ConventionTreasure, ArchnemesisMod, AssassinCoin, MemoryLine, AtlasUpgradeItem, PantheonSoul, Incubator, IncubatorStackable, DelveSocketableCurrency, DelveStackableSocketableCurrency, HeistObjective, HeistContract, HeistBlueprint, HeistEquipmentWeapon, HeistEquipmentTool, HeistEquipmentUtility, HeistEquipmentReward, PinnacleKey_OLD, UncutSkillGem_OLD, UncutSupportGem_OLD, UncutReservationGem_OLD`
- [ ] **Step 4:** 테스트 통과를 확인하고 `feat: add data types and text rules`로 커밋합니다.

### Task 3: 아이템 베이스와 아이템 옵션 변환

**Files:**
- Create: `src/data/sources.ts`, `src/data/convert/bases.ts`, `src/data/convert/mods.ts`, `src/data/convert/merge.ts`, `scripts/make-fixtures.ts`, `tests/fixtures/gloves.json`
- Test: `src/data/convert/bases.test.ts`, `src/data/convert/mods.test.ts`

**Interfaces:**
- Consumes: Task 2의 형식과 함수
- Produces:

```ts
// sources.ts
export const RAW_FILES: readonly string[];  // base_items, item_classes, mods, mods_by_base, tag_details, skill_gems, skills, gem_tags, augments, ascendancies, world_areas, keywords, uniques, stat_value_handlers, passive_skill_trees/Default, stat_translations/passive_skill_stat_descriptions, stat_translations/stat_descriptions
export type RawFiles = Record<string, any>;
export async function fetchVersion(f?: typeof fetch): Promise<string>;       // 형식: /^\d+(\.\d+)+$/, 아니면 오류
export async function fetchRaw(f?: typeof fetch): Promise<RawFiles>;         // 하나라도 실패하거나 JSON이 아니면 오류
// merge.ts
export function mergeIdentical(entries: Entry[]): { entries: Entry[]; redirects: Record<string, string> };
// mods.ts
export function convertMods(raw: RawFiles): { entries: Entry[]; pools: Record<string, ModPool>; poolByBase: Record<string, string> };
// bases.ts
export function convertBases(raw: RawFiles, poolByBase: Record<string, string>): Entry[];
```

- [ ] **Step 1:** `make-fixtures.ts`로 원본에서 '거대한 미트', 그 항목이 속한 `mods_by_base` 태그 묶음, 거기서 쓰는 `mods`, 관련 `item_classes`와 `tag_details`만 골라 `gloves.json`으로 저장하고 커밋합니다.
- [ ] **Step 2: 실패하는 테스트 작성**

```ts
const { entries, pools, poolByBase } = convertMods(gloves);
const pool = pools[poolByBase[mittId]];
expect(pool.prefix).toHaveLength(10);
expect(pool.suffix).toHaveLength(17);
const fire = entries.find(e => e.id === 'mods:suffix:FireResistance')!;
expect(fire.name).toBe('화염 저항 +(41-45)%');
expect(fire.alias).toContain('체오쉬');
expect(fire.ranges.level).toEqual([82, 71, 60, 48, 36, 24, 12, 1]);
expect(fire.facets).toMatchObject({ gen: ['접미어'], class: ['장갑'] });

const [mitt] = convertBases(gloves, poolByBase);
expect(mitt).toMatchObject({ name: '거대한 미트', facets: { class: ['장갑'], attr: ['힘'] }, ranges: { level: [80] } });
expect(mitt.facts).toContainEqual({ label: '방어도', value: '187' });
expect(mitt.icon).toBe('Art/2DItems/Armours/Gloves/Basetypes/GlovesStr06.webp');

// 병합: 표시 내용이 같으면 하나, 다르면 둘
expect(mergeIdentical([a, { ...a, id: 'bases:copy' }])).toEqual({ entries: [a], redirects: { 'bases:copy': a.id } });
expect(mergeIdentical([a, { ...a, id: 'bases:other', sub: '방어도 1' }]).entries).toHaveLength(2);
```

- [ ] **Step 3:** 실패를 확인한 뒤 `convertMods`를 구현합니다. 다음 규칙을 따릅니다.
  - `mods_by_base[종류][태그 묶음].mods`에서 `prefix`와 `suffix`만 읽습니다. 계열의 ID는 `mods:<prefix|suffix>:<계열 이름>`입니다.
  - 단계는 필요 레벨이 높은 순서로 정렬합니다. 제목은 가장 높은 단계의 문구이고, 줄바꿈은 ` / `로 바꿉니다. 문구가 빈 단계는 제외합니다.
  - 아이템 종류마다 단계 구성이 같으면 `tiers` 묶음 하나로, 다르면 구성별로 나누고 제목에 종류 이름을 적습니다.
  - 단계 이름의 앞쪽 `- `는 지웁니다. `tag`는 `implicit_tags`를 `tag_details`의 이름으로 바꾼 값이며, 이름이 없으면 뺍니다.
  - 이름이 빈 종류, `EXCLUDED_ITEM_CLASSES`에 속한 종류, 사용할 수 있는 베이스가 하나도 없는 묶음은 건너뜁니다.
- [ ] **Step 4:** `convertBases`를 구현합니다. 다음 규칙을 따릅니다.
  - `augments`에 있는 항목, 종류에 `Skill Gem`이 든 항목, 제외 종류, 사용할 수 없는 이름을 뺍니다.
  - 종류 이름은 `item_classes`의 `name`을 쓰고, 비어 있으면 항목을 뺍니다.
  - 수치 이름: `armour` 방어도, `evasion` 회피, `energy_shield` 에너지 보호막, `ward` 룬 수호, `block` 막기 확률, `physical_damage_min~max` 물리 피해, `critical_strike_chance` 치명타 확률(÷100, %), `attack_time` 초당 공격 횟수(1000÷값, 소수 둘째 자리), `stack_size` 최대 중첩, `movement_speed` 이동 속도(÷100, %). 값이 0이거나 없으면 표시하지 않습니다.
  - `implicits`는 `mods[id].text`로 '고정 옵션'에, `description`과 `directions`는 '설명'에 넣습니다.
- [ ] **Step 5:** 테스트 통과를 확인하고 `feat: convert item bases and modifiers`로 커밋합니다.

### Task 4: 패시브 효과 문구와 패시브·전직 변환

**Files:**
- Create: `src/data/statText.ts`, `src/data/convert/passives.ts`
- Test: `src/data/statText.test.ts`, `src/data/convert/passives.test.ts`

**Interfaces:**
- Produces:

```ts
export function createStatRenderer(translations: any[][], handlers: Record<string, any>):
  (stats: Record<string, number>) => { lines: Rich[]; missing: string[] };
export function convertPassives(raw: RawFiles): Entry[];
```

- [ ] **Step 1: 실패하는 테스트 작성** (원본에 있는 `maximum_life_+%` 정의를 시험 자료로 사용합니다)

```ts
expect(render({ 'maximum_life_+%': 5 }).lines.map(text)).toEqual(['최대 생명력 5% 증가']);
expect(render({ 'maximum_life_+%': -5 }).lines.map(text)).toEqual(['최대 생명력 5% 감소']);
expect(render({ base_tribute: 3 }).lines.map(text)).toEqual(['공물 점수 +3']);
expect(render({ no_such_stat: 1 })).toEqual({ lines: [], missing: ['no_such_stat'] });
// 여러 코드가 한 문장을 이루면 한 번만 출력하고, 빠진 코드는 0으로 채운다
expect(render({ min_dmg: 1, max_dmg: 5 }).lines).toHaveLength(1);
// 패시브 변환
expect(passive).toMatchObject({ name: '몰려드는 바람', facets: { kind: ['주요'], ascendancy: ['데드아이'] } });
```

- [ ] **Step 2:** 실패를 확인한 뒤 구현합니다. 앞쪽 번역 파일을 먼저 찾습니다. `condition`의 모든 칸(`min`, `max`, `negated`)이 맞는 첫 문장을 고르고, `{n}`을 `format`(`#`, `+#`, `ignore`)에 따라 바꿉니다. `stat_value_handlers`에서 `int`는 `값 × multiplier ÷ divisor + addend`로 계산하고(없는 속성은 각각 1, 1, 0), `precision`은 소수 자릿수, `fixed`는 끝자리 0을 유지한다는 뜻입니다. `noop`은 값을 그대로 둡니다. `relational`과 `string`이 필요한 문장은 `missing`으로 돌려줍니다.
- [ ] **Step 3:** `convertPassives`를 구현합니다. `kind`는 핵심(`is_keystone`), 주요(`is_notable`), 일반 순서로 판정하고, `sub`는 첫 효과 문구입니다. 이름을 사용할 수 없는 항목, `is_icon_only`, 전직 이름이 사용할 수 없는 항목을 뺍니다. 전직 자체도 항목(`kind` 전직)으로 넣고, 소개 문구와 소속 직업을 표시합니다.
- [ ] **Step 4:** 테스트 통과를 확인하고 `feat: convert passives with stat text`로 커밋합니다.

### Task 5: 나머지 카테고리, 전체 변환, 기본 데이터 생성

**Files:**
- Create: `src/data/convert/{gems,augments,areas,keywords,uniques,index}.ts`, `src/data/validate.ts`, `scripts/build-data.ts`
- Test: `src/data/convert/simple.test.ts`, `src/data/validate.test.ts`, `tests/dataset.test.ts`

**Interfaces:**
- Produces:

```ts
export function convertGems(raw: RawFiles): Entry[];      // augments, areas, keywords, uniques도 같은 모양
export function convertAll(raw: RawFiles, gameVersion: string): Dataset;
export function countByCategory(d: Dataset): Record<CategoryId, number>;
export function validateDataset(next: Dataset, prev?: Dataset): string[];   // 문제 설명, 비어 있으면 정상
```

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// 젬: 연쇄 번개
expect(arc.facets).toMatchObject({ type: ['액티브'], color: ['파랑'] });
expect(levels.find(l => l.level === 10)!.lines.map(text)).toContain('8~146 번개 피해');
// 지역
expect(area({ tags: ['map'], act: 10 }).facets).toEqual({ kind: ['지도'], act: [] });
expect(area({ id: 'G1_town', is_town: true, act: 1 }).facets).toEqual({ kind: ['마을'], act: ['1막'] });
// 고유 아이템
expect(unique.sections[0]).toMatchObject({ type: 'text', title: '안내' });
// 검증
expect(validateDataset(ok, ok)).toEqual([]);
expect(validateDataset(withCount('gems', 49), withCount('gems', 100))).toHaveLength(1);
expect(validateDataset(withCount('gems', 50), withCount('gems', 100))).toEqual([]);
expect(validateDataset(withCount('areas', 0))).toHaveLength(1);
```

`tests/dataset.test.ts`는 `npm run data`로 만든 실제 결과를 읽어 다음을 확인합니다.

```ts
for (const e of d.entries) expect(visibleText(e)).not.toMatch(/[[\]|]|DNT|\bWIP\b|<rgb/);
expect(new Set(d.entries.map(e => e.id)).size).toBe(d.entries.length);
expect(allLinkIds(d).filter(id => !ids.has(id))).toEqual([]);
expect(allPoolIds(d).filter(id => !(id in d.pools))).toEqual([]);
expect(validateDataset(d)).toEqual([]);
```

- [ ] **Step 2:** 실패를 확인한 뒤 변환 함수를 구현합니다. 다음 규칙을 따릅니다.
  - **젬:** `gem_type`은 active 액티브, support 보조, spirit 정신력입니다. `color`는 r 빨강, g 초록, b 파랑, w 흰색입니다. 태그는 `gem_tags`에서 이름이 있는 것만 씁니다. `grants_skills` 전체의 `stat_sets`를 읽어 고정 문구(`static.stat_text`)는 `text`로, 레벨별 문구와 소모값(`per_level.costs`)은 `levels`로 만듭니다. `label`이 있으면 제목에 씁니다. 보조 젬의 설명은 `support_text`입니다.
  - **증강:** 이름과 그림은 같은 키의 `base_items`에서 가져옵니다. 장착 부위는 `categories[*].target`이며, `bonded_stat_text`는 '결속 효과'로 나눕니다.
  - **지역:** `kind`는 지도(`map` 태그), 마을(`is_town`), 은신처(ID에 `Hideout`), 일반 순서로 판정합니다. 지도와 은신처에는 막을 표시하지 않습니다. `connections`는 연결 지역이 됩니다.
  - **용어:** 정의가 비었거나 이름을 사용할 수 없으면 뺍니다.
  - **고유 아이템 안내 문구:** "이 데이터에는 고유 아이템의 옵션이 들어 있지 않습니다."
- [ ] **Step 3:** `convertAll`을 구현합니다. 모든 변환 결과에 `mergeIdentical`을 적용하고, `redirects`에 따라 연결을 바꾼 다음, 대상이 없는 연결과 용어(`Segment.k`)를 지웁니다. 비어 있게 된 묶음도 지웁니다.
- [ ] **Step 4:** `validateDataset`은 `schemaVersion`이 같은지, 여덟 카테고리가 모두 1개 이상인지, `prev`가 있으면 카테고리별 항목 수가 `prev`의 절반 이상인지 확인합니다.
- [ ] **Step 5:** `build-data.ts`는 원본을 받아 `.cache/raw/<버전>/`에 저장하고, 변환과 검증을 거쳐 `public/data/dataset.json`을 만든 뒤 카테고리별 항목 수를 출력합니다. 같은 버전이 저장되어 있으면 다시 받지 않습니다.
- [ ] **Step 6:** `npm run data && npm test`가 성공하는지 확인합니다. `ci.yml`에서 `npm test` 앞에 `npm run data`를 추가하고, 원본 폴더는 버전을 키로 캐시합니다. `feat: build complete dataset`으로 커밋합니다.

### Task 6: 검색과 조건 처리

**Files:**
- Create: `src/search/engine.ts`, `src/search/worker.ts`, `src/search/client.ts`
- Test: `src/search/engine.test.ts`, `tests/search-speed.test.ts`

**Interfaces:**
- Produces:

```ts
export interface Row { id: string; cat: CategoryId; name: string; sub: string; icon?: string }
export interface FilterState { multi: Record<string, string[]>; range: Record<string, { min?: number; max?: number }> }
export interface SearchEngine {
  global(query: string): { cat: CategoryId; total: number; rows: Row[] }[];   // rows 최대 5개, 결과 없는 묶음 제외
  category(cat: CategoryId, query: string, filters: FilterState): { total: number; rows: Row[] };
  options(cat: CategoryId): Record<string, string[]>;                         // 조건별 선택지
  counts(): Record<CategoryId, number>;
  entry(id: string): Entry | undefined;
  pool(id: string): ModPool | undefined;
}
export function createEngine(d: Dataset): SearchEngine;
export function tokens(query: string): string[];
// client.ts: SearchEngine의 각 함수를 Promise로 제공하고, load(dataset)와 convert(raw, version)를 추가한다
export interface SearchClient { load(d: Dataset): Promise<void>; convert(raw: RawFiles, version: string): Promise<Dataset>; /* 나머지는 SearchEngine과 같은 이름 */ }
export function createSearchClient(): SearchClient;
```

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
expect(names(engine.global('연쇄번개'))).toContain('연쇄 번개');                 // 띄어쓰기 무시
expect(names(engine.global('ARC 번개'))).toEqual(names(engine.global('arc 번개')));
expect(names(engine.global('번개 화살'))).toEqual(expect.arrayContaining(['번개 화살'])); // 모든 단어 포함
expect(order('번개')).toEqual(['번개', '번개 화살', '연쇄 번개', '설명에만 번개가 있는 항목']);
expect(engine.global('   ')).toEqual([]);
expect(tokens('번ㄱ')).toEqual(['번']);                                          // 조합 중 입력
expect(tokens('ㄱ')).toEqual(['ㄱ']);
expect(names(engine.global('+(41-45)%'))).toContain('화염 저항 +(41-45)%');
expect(() => engine.global('[(*\\')).not.toThrow();
// 조건
expect(engine.category('bases', '', f({ class: ['장갑', '장화'], attr: ['힘'] })).rows.every(isStrGloveOrBoot)).toBe(true);
expect(engine.category('mods', '', range('level', 80, 82)).rows.map(r => r.name)).toContain('화염 저항 +(41-45)%');
expect(engine.category('bases', '', range('level', 80, 65))).toEqual(engine.category('bases', '', range('level', 65, 80)));
expect(engine.category('bases', '', range('level', 1, undefined)).rows.map(r => r.name)).not.toContain('요구 레벨이 없는 항목');
```

- [ ] **Step 2:** 실패를 확인한 뒤 구현합니다. 문자열은 NFC로 맞추고 소문자로 바꾼 다음 공백을 지워 미리 저장합니다. 정규식이 아니라 `includes`로 찾습니다. 순위는 이름 또는 별칭의 일치, 시작, 포함, 설명 포함 순서이고, 같은 순위에서는 짧은 이름, 한국어 정렬 순서로 놓습니다. 검색어가 없는 카테고리 목록은 `level`이 있으면 높은 순서로, 없으면 이름 순서로 정렬합니다.
- [ ] **Step 3:** `worker.ts`와 `client.ts`를 구현합니다. 요청마다 번호를 붙여 응답을 짝짓고, Worker 오류는 Promise 거부로 전달합니다.
- [ ] **Step 4:** `search-speed.test.ts`는 실제 데이터로 `번개`, `저항`, `피해`의 전체 검색을 각각 20번 실행해 중앙값이 50ms 미만인지 확인합니다.
- [ ] **Step 5:** 테스트 통과를 확인하고 `feat: add search engine`으로 커밋합니다.

### Task 7: 화면

**Files:**
- Create: `src/ui/{Sidebar,GlobalSearch,CategoryView,FilterBar,ResultList,DetailPane,RichText,ItemIcon}.tsx`, `src/ui/useNavigation.ts`, `src/ui/theme.css`
- Modify: `src/ui/App.tsx`, `src/main.tsx`
- Test: `src/ui/App.test.tsx`, `src/ui/DetailPane.test.tsx`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `SearchClient`, `CATEGORIES`
- Produces:

```ts
export function App(props: { client: SearchClient; loadIcon: (path: string) => Promise<string|null>; status: UpdateStatus; onApplyUpdate(): void }): JSX.Element;
export type UpdateStatus =
  | { kind: 'checking'|'latest'|'offline'|'failed'; version: string }
  | { kind: 'downloading'|'ready'; version: string; next: string };
export interface View { place: 'global'|CategoryId; query: string; selected?: string }
export function useNavigation(): { view: View; go(v: Partial<View>): void; back(): void; canGoBack: boolean };
```

- [ ] **Step 1: 실패하는 테스트 작성** (Worker 대신 `createEngine`을 감싼 가짜 `client`를 사용합니다)

```
첫 화면에서 검색창에 초점이 있고, 카테고리 이름 여덟 개와 안내가 보인다
'번개'를 입력하면 결과가 카테고리별로 묶이고, 묶음마다 다섯 개 이하이며 전체 개수가 보인다
'스킬 젬' 묶음 제목을 누르면 검색어 '번개'를 유지한 채 스킬 젬 화면으로 이동한다
장갑 조건을 고르고 다른 카테고리에 갔다가 돌아오면 조건이 남아 있다
'조건 지우기'를 누르면 조건이 모두 사라진다
결과가 없으면 '조건에 맞는 항목이 없습니다. 검색어나 조건을 바꿔 보세요.'가 보인다
아래 화살표를 누르면 다음 항목의 상세 정보가 열리고, 조합 중(isComposing)에는 움직이지 않는다
Ctrl+K와 Command+K가 검색창으로 초점을 옮긴다
거대한 미트에서 화염 저항 옵션을 누르면 옵션 상세로 이동하고, 뒤로 가기로 거대한 미트에 돌아온다
용어를 누르면 정의가 나타나고 Escape로 닫힌다
그림을 받지 못하면 종류별 기본 그림이 보인다
status가 ready이면 '새 데이터 적용' 단추가 보이고 누르면 onApplyUpdate가 한 번 호출된다
```

- [ ] **Step 2:** 실패를 확인한 뒤 화면을 구현합니다. 배치, 색상, 글꼴은 `docs/design/mockup.html`을 따릅니다. 배경 `#172524`, 왼쪽 `#0b1414`, 상세 `#1e302e`, 글자 `#ebe6d9`, 강조 `#8fd3bd`, 접두어 `#9cc4f0`, 접미어 `#f0a98c`를 사용합니다. 글꼴은 `@fontsource/gowun-batang`과 `@fontsource/ibm-plex-sans-kr`로 앱에 포함합니다.
- [ ] **Step 3:** 다음 동작을 구현합니다.
  - 입력은 60ms 동안 멈추면 검색하고, 늦게 도착한 이전 검색의 결과는 버립니다.
  - 목록은 `@tanstack/react-virtual`로 보이는 줄만 그립니다.
  - `levels` 묶음은 레벨을 고르면 그 레벨의 문구를 보여 주며, 처음에는 레벨 1입니다. 레벨이 하나뿐이면 선택 단추를 표시하지 않습니다.
  - 창 너비가 900px 미만이면 상세 정보가 목록을 대신하고 '뒤로' 단추가 나타납니다. 왼쪽 카테고리는 위쪽의 가로 목록이 됩니다.
  - 상태 문구: checking '새 데이터를 확인하고 있습니다', latest '최신 데이터입니다', offline '인터넷에 연결되지 않아 저장된 데이터를 사용합니다', failed '새 데이터를 받지 못해 기존 데이터를 사용합니다', downloading '새 데이터를 받고 있습니다', ready '새 데이터가 준비되었습니다'
- [ ] **Step 4:** `smoke.spec.ts`는 `vite preview`를 실제 데이터로 열어 '거대한 미트'를 찾고, 접두어 10종과 접미어 17종이 표시되는지, 1280px와 480px 너비에서 가로 넘침이 없는지 확인합니다. `ci.yml`에 추가합니다.
- [ ] **Step 5:** `npm test && npm run e2e`가 성공하면 `feat: add search interface`로 커밋합니다.

### Task 8: 데이터 저장과 갱신, 그림 저장

**Files:**
- Create: `src/platform/storage.ts`, `src/platform/updater.ts`, `src/platform/images.ts`
- Modify: `src/main.tsx`
- Test: `src/platform/updater.test.ts`, `src/platform/images.test.ts`

**Interfaces:**
- Consumes: `fetchVersion`, `fetchRaw`, `validateDataset`, `SearchClient.convert`, `UpdateStatus`
- Produces:

```ts
export interface Storage {
  readText(path: string): Promise<string|null>;  writeTextAtomic(path: string, text: string): Promise<void>;
  readBytes(path: string): Promise<Uint8Array|null>;  writeBytes(path: string, b: Uint8Array): Promise<void>;
  remove(path: string): Promise<void>;
}
export function createTauriStorage(): Storage;   // 데이터는 $APPDATA, 그림은 $APPCACHE
export function createMemoryStorage(): Storage;  // 시험과 브라우저 실행용
export function compareVersions(a: string, b: string): number;
export async function loadCurrent(s: Storage, bundled: Dataset): Promise<Dataset>;
export async function checkForUpdate(o: { storage: Storage; current: Dataset; client: SearchClient; fetch: typeof fetch; onStatus(s: UpdateStatus): void }): Promise<Dataset|null>;
export function createIconLoader(s: Storage, f: typeof fetch): (path: string) => Promise<string|null>;
```

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
expect(compareVersions('1.0.10', '1.0.9')).toBeGreaterThan(0);
// loadCurrent: 다음 경우에는 모두 bundled를 돌려준다
//   저장된 것이 없음 / current.json이 깨짐 / 데이터 파일이 잘림 / schemaVersion이 다름 / 저장된 버전이 bundled보다 낮음
// checkForUpdate
//   같은 버전 → null, 상태 latest, fetchRaw를 호출하지 않음
//   원본 버전이 다름 → 저장 후 새 Dataset, 상태 downloading 다음 ready
//   version.txt가 '<html>' → null, 상태 failed, 저장소 내용이 그대로임
//   네트워크 오류 → null, 상태 offline
//   원본 파일 하나가 HTML → null, 상태 failed, 저장소 내용이 그대로임
//   받은 뒤 다시 확인한 버전이 처음과 다름 → null, 상태 failed
//   validateDataset 문제 있음 → null, 상태 failed
//   저장 중 오류 → null, 상태 failed, loadCurrent는 이전 데이터를 돌려줌
// 그림
//   처음에는 내려받아 저장하고, 두 번째에는 fetch를 호출하지 않음
//   '../secret.webp'와 'https://x/y.webp' → null, fetch를 호출하지 않음
//   응답의 content-type이 image/가 아님 → null, 저장하지 않음
//   같은 그림을 동시에 두 번 요청 → fetch 한 번
```

- [ ] **Step 2:** 실패를 확인한 뒤 구현합니다. 데이터는 `datasets/<버전>.json`에 쓰고, 마지막에 `current.json`(`{ "version": "..." }`)을 임시 파일에서 이름을 바꾸는 방식으로 교체합니다. 교체에 성공한 다음 이전 버전의 파일을 지웁니다. 내려받기 제한 시간은 파일마다 60초입니다.
- [ ] **Step 3:** `main.tsx`에서 순서대로 연결합니다. `loadCurrent`로 데이터를 읽어 화면을 먼저 보여 주고, 그 뒤 `checkForUpdate`를 실행합니다. '새 데이터 적용'을 누르면 `client.load`를 호출하고 현재 화면을 유지하되, 선택한 항목이 사라졌으면 선택만 해제합니다. Tauri 밖에서는 `createMemoryStorage`를 사용합니다.
- [ ] **Step 4:** 테스트 통과를 확인하고 `feat: update data and cache icons`로 커밋합니다.

### Task 9: 설치 파일과 실제 환경 확인

**Files:**
- Create: `.github/workflows/release.yml`, `README.md`, `src-tauri/icons/*`

- [ ] **Step 1:** 앱 아이콘 SVG를 새로 그리고(게임 로고나 게임 그림은 사용하지 않습니다) `npm run tauri icon`으로 변환합니다.
- [ ] **Step 2:** `release.yml`은 `v*` 태그 또는 수동 실행으로 시작하며, `npm run data`를 거쳐 `tauri-apps/tauri-action`으로 windows-latest의 NSIS 설치 파일과 macos-latest의 `universal-apple-darwin` DMG를 만들어 초안 릴리스에 올립니다.
- [ ] **Step 3:** `README.md`에 설치 방법, 처음 실행할 때 나타나는 경고를 넘기는 방법, 개발 명령을 적습니다. 데이터 출처가 RePoE이며 게임 데이터의 권리는 Grinding Gear Games에 있고, 이 앱은 Grinding Gear Games와 관련이 없다는 점도 적습니다.
- [ ] **Step 4:** `v0.1.0` 초안을 만들고 두 설치 파일이 올라갔는지 확인합니다.
- [ ] **Step 5:** Windows와 Mac에서 각각 다음을 확인하고 결과를 기록합니다: 설치와 실행 / '거대한 미트' 접두어 10계열과 접미어 17계열 / 한글 입력 / 인터넷을 끊고 다시 켠 뒤 검색 / 창을 좁혔을 때의 화면. 확인하지 못한 환경은 확인하지 못했다고 적습니다.
- [ ] **Step 6:** `chore: add release workflow`로 커밋합니다.
