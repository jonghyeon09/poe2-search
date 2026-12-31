# POE2 정보 검색

Path of Exile 2의 아이템, 옵션, 스킬 젬, 패시브, 지역, 용어를 한국어로 검색하는 Windows·Mac 데스크탑 앱입니다. 게임 밖에서 사용하며, 게임 프로그램에는 접근하지 않습니다.

## 설치

릴리스 화면에서 설치 파일을 내려받습니다.

- **Windows**: `.exe` 파일을 실행합니다. 서명되지 않은 앱이라서 "Windows의 PC 보호" 창이 나타날 수 있습니다. **추가 정보**를 누르고 **실행**을 누릅니다.
- **Mac**: `.dmg` 파일을 열고 앱을 응용 프로그램 폴더로 옮깁니다. 처음 열 때 차단되면 **시스템 설정 > 개인정보 보호 및 보안**에서 **그래도 열기**를 누릅니다.

처음부터 인터넷 연결 없이 검색할 수 있습니다. 앱을 켤 때 새 데이터가 있으면 내려받고, **새 데이터 적용**을 누르면 화면에 반영합니다. 아이템 그림은 처음 볼 때 내려받아 저장합니다.

## 개발

Node.js 22 이상과 Rust가 필요합니다.

```sh
npm ci
npm run data         # 원본을 받아 기본 데이터를 만듭니다. 처음에 한 번 필요합니다.
npm run tauri dev    # 앱 실행
npm test             # 단위 테스트
npm run build && npm run e2e
npm run tauri build  # 현재 운영체제용 설치 파일
```

`v0.1.0`과 같은 태그를 올리면 GitHub Actions가 Windows와 Mac 설치 파일을 만들어 초안 릴리스에 첨부합니다.

## 데이터 출처와 권리

데이터는 [RePoE](https://repoe-fork.github.io/)에서 가져옵니다. 게임 데이터와 그림의 권리는 Grinding Gear Games에 있습니다. 이 앱은 Grinding Gear Games와 관련이 없습니다.
