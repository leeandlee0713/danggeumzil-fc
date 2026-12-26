# 당금질FC · DANGGUMZIL FC

[공식 홈페이지](https://leeandlee0713.github.io/danggeumzil-fc/)에서 팀 소개와 친선전 신청, 입단 문의를 이용할 수 있습니다. 선수단 로그인 후에는 같은 홈 화면에서 라커룸이 열립니다.

## 운영 전 확인

- **선수단 로그인**에 사용하는 PIN은 팀에서 안내받으세요. 현재는 데모용입니다. 실제 접근 제어를 위해서는 `src/context/AuthContext.tsx`와 `src/context/ClubContext.tsx`를 서버 인증 및 사용자별 읽기·쓰기 권한이 있는 저장소에 연결해야 합니다.
- 팀 정보, 참석 투표, 회비, 글, 신청서는 현재 브라우저의 `localStorage`에만 저장됩니다. 같은 브라우저의 탭끼리 변경 사항이 반영됩니다. 기기 또는 브라우저가 다르면 기록을 공유하지 않습니다. 브라우저 데이터를 지우면 입력한 기록도 사라집니다.
- 신청서 저장 후 내용을 복사해 운영진에게 직접 전달할 수 있습니다. 자동 전송은 `src/pages/Public.tsx`의 `RequestForm`에 서버 측 접수 API를 연결하면 됩니다. 웹훅 비밀 키는 프런트엔드에 넣지 마세요.
- 공개 리포지토리와 정적 빌드에는 승인된 공개 자료만 올리세요. 실제 개인 정보, 계좌, 비공개 경기 기록, 신청 내용은 커밋하지 마세요.

## 처음 사용할 때

1. **스쿼드 → 선수 등록**에서 선수를 등록합니다. 본인의 경우 ‘내 선수 프로필로 연결’을 선택합니다. 마이 페이지에서 연결한 선수를 변경할 수 있습니다.
2. **매치 → 경기 등록**에서 일시와 상대팀, 구장, 유니폼을 입력합니다. 참석 투표와 포지션별 집계는 같은 경기 기록을 사용합니다. 응답하지 않은 사람은 미정에 포함하지 않습니다.
3. **라인업 편집**에서 쿼터와 포메이션, 선수를 선택합니다. 경기 종료 후 ‘수정 및 결과 등록’에서 결과와 MOM, 득점·도움 및 YouTube 주소를 추가합니다. 선수별 시즌 합계는 스쿼드에서 선수 카드를 눌러 입력합니다.
4. **운영**에서 공지, 팀 소개, 회칙을 편집합니다. 월별 납부 상태와 장부 금액은 각각 기록합니다. 기초 잔액과 전체 거래 내역으로 현재 잔액을 계산합니다.
5. **미디어**에서 사용 권한이 있는 사진의 HTTPS 주소 또는 YouTube 주소를 등록합니다. 공개 표시를 선택한 최근 3건까지 이 브라우저의 비로그인 홈에서 볼 수 있습니다. 팀 라운지에서는 카테고리별 게시글과 투표를 작성합니다.

## 로고와 초기 자료 변경

| 항목                                 | 위치                                                             |
| ------------------------------------ | ---------------------------------------------------------------- |
| 컬러 및 흰색 로고                    | `public/assets/logo-dgz.svg`, `public/assets/logo-dgz-white.svg` |
| 로고 경로와 유니폼                   | `src/brand.ts`, `src/components/Kit.tsx`                         |
| 카카오톡 공유 이미지와 사이트 아이콘 | `public/assets/cover.jpg`, `index.html`                          |
| 공개 팀 정보 및 회칙                 | `src/data/club.ts`                                               |
| 선수와 시즌 기록                     | `src/data/players.ts`                                            |
| 경기, 참석, 쿼터별 라인업 및 결과    | `src/data/matches.ts`                                            |
| 납부 및 장부                         | `src/data/finance.ts`                                            |
| 아카이브와 라운지                    | `src/data/media.ts`                                              |
| 입력 형식                            | `src/data/types.ts`                                              |

팀에서 제공하지 않은 정보와 사진은 비워 두었습니다. 소스에 있는 초기값보다 이 브라우저에서 직접 수정한 항목이 먼저 표시됩니다. 새 기본값은 비공개 창에서 확인할 수 있습니다.

## 실행 및 배포

Node.js 24와 npm을 기준으로 합니다.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

React 18, TypeScript, Vite, Tailwind CSS, Lucide, React Router의 HashRouter를 사용합니다. `main`에 푸시하면 `.github/workflows/deploy.yml`이 타입 검사와 빌드 후 `dist`를 GitHub Pages에 배포합니다. 리포지토리 이름을 바꾸면 `vite.config.ts`의 `base`와 `index.html`의 공유 주소를 함께 수정하세요.

Barlow Condensed와 Pretendard 글꼴은 각각의 라이선스와 함께 로컬에서 제공합니다. 라이선스 전문은 [Barlow](public/assets/barlow-license.txt) 및 [Pretendard](public/assets/pretendard-license.txt)에서 확인할 수 있습니다.
