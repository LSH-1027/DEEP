# DEEP 공식 소개 사이트

비 오는 새벽의 지하철 입구 키아트를 사용하는 정적 GitHub Pages 사이트입니다.

## 구성

- `index.html` — 세계관, 인물 기록, 다운로드 안내
- `download.html` — Windows 빌드 상태
- `styles.css` — 반응형 디자인과 모션 설정
- `script.js` — 한국어·영어 전환, 메뉴, 스크롤 효과
- `assets/hero-subway.jpg` — 제공된 키아트

별도 빌드 없이 `index.html`을 열거나 정적 서버로 확인할 수 있습니다.

## 수정

캐릭터 역할과 대사는 제안 초안입니다. 확정 설정에 맞춰 `script.js`의
`charRole`, `charDesc`, `charQuote` 항목과 `index.html`의 기본 문구를 함께 수정하세요.
다운로드가 공개되면 `download.html`에 실제 파일 링크를 추가하고
`script.js`의 상태 문구를 갱신하세요.

## 배포

저장소 루트에 이 폴더의 파일과 `assets/`, `.github/`를 올립니다.
포함된 Pages 워크플로를 사용할 경우 저장소 Settings → Pages의 Source를 GitHub Actions로 설정하세요.
