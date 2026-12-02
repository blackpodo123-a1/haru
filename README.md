# 하루 수첩 (PWA)

일정, 할 일, 보관함, 습관, 사진 일기를 한곳에서 쓰는 개인용 앱이에요.
폰 홈 화면에 설치하면 앱처럼 꽉 찬 화면으로 열리고, 인터넷이 없어도 열려요.
로그인하면 폰과 PC가 같은 기록을 봐요. 각자 자기 이메일로 로그인하면 기록은 완전히 따로예요.

## 폴더 안내

| 파일 | 하는 일 |
|---|---|
| `index.html` | 앱 화면 전체 |
| `config.js` | Supabase 주소와 공개 키를 넣는 곳 |
| `sw.js` | 인터넷 없이도 열리게 앱 파일을 저장해 두는 코드 |
| `manifest.webmanifest`, `icons/` | 홈 화면 설치용 이름과 아이콘 |
| `vendor/supabase.js` | Supabase 연결 라이브러리(MIT 라이선스, `vendor/supabase-LICENSE`) |
| `supabase/setup.sql` | Supabase에 한 번 붙여넣을 설정 |

---

## 처음 설정하기

### 1. Supabase 프로젝트 만들기

1. https://supabase.com 에서 가입하고 **New project**를 눌러요.
2. 이름은 `haru` 정도로, 지역(Region)은 **Northeast Asia (Seoul)**을 고르세요.
3. 데이터베이스 비밀번호는 따로 적어두기만 하면 돼요. 앱에는 쓰지 않아요.

### 2. 설정 SQL 실행하기

1. 왼쪽 메뉴 **SQL Editor** → **New query**.
2. `supabase/setup.sql` 내용을 통째로 붙여넣고 **Run**.
3. "Success" 비슷한 문구가 나오면 끝이에요. 기록을 담을 표, 각자 자기 것만 보게 하는 규칙, 사진 보관함이 만들어져요.

### 3. 이메일 확인 끄기

이 앱은 이메일과 비밀번호로 로그인해요. 메일을 주고받지 않으니 메일 서버 설정이 필요 없어요.
(아이폰은 홈 화면 앱과 Safari가 로그인 상태를 따로 가져서, 메일 속 링크를 누르는 방식은 홈 화면 앱에서 로그인이 안 돼요.)

1. **Authentication** → **Sign In / Providers** → **Email**을 열어요.
2. **Confirm email**을 끄고 **Save**.

이렇게 하면 앱에서 "처음이에요, 가입할게요"로 가입하자마자 바로 들어가져요.

**두 사람 다 가입한 뒤에는** 같은 화면의 **Allow new users to sign up**을 꺼 두는 걸 추천해요. 주소를 아는 다른 사람이 계정을 만들지 못하게 막는 설정이에요.

비밀번호를 잊으면 Supabase **Authentication → Users**에서 그 사용자를 골라 비밀번호를 바꿀 수 있어요.

### 4. 주소와 공개 키 복사하기

**Project Settings** → **API Keys**(또는 **Data API**)에서 두 값을 찾아요.

- **Project URL**: `https://abcd1234.supabase.co` 모양
- **Publishable key**(`sb_publishable_`로 시작) 또는 **anon public** 키

이 두 값을 `config.js`에 넣거나 Claude에게 보내주면 돼요.

> **service_role 키, secret 키는 절대 넣거나 보내지 마세요.** 모든 사람의 데이터를 열 수 있는 비밀 키예요.

### 5. GitHub Pages에 올리기

1. https://github.com 가입 후 오른쪽 위 **+** → **New repository**.
2. 이름은 `haru`, **Public**으로 만들어요. (무료 계정의 GitHub Pages는 공개 저장소에서 돼요. 코드만 공개되고, 기록은 Supabase에 따로 있어서 남이 볼 수 없어요.)
3. 이 폴더의 파일을 전부 올려요. 웹에서 **Add file → Upload files**로 폴더째 끌어다 놓아도 되고, Claude에게 저장소 이름을 알려주면 대신 올려줄 수 있어요.
4. 저장소 **Settings → Pages**에서 Branch를 `main`, 폴더를 `/ (root)`로 두고 **Save**.
5. 1~2분 뒤 `https://아이디.github.io/haru/` 주소가 생겨요.
6. Supabase **Authentication → URL Configuration**의 **Site URL**에 이 주소를 넣어 두세요.

### 6. 폰에 설치하기

- **아이폰**: 반드시 **Safari**로 주소를 열고 → 아래 공유 버튼 → **홈 화면에 추가**.
- **갤럭시**: Chrome으로 주소를 열면 설치 안내가 뜨고, 안 뜨면 오른쪽 위 ⋮ → **앱 설치** 또는 **홈 화면에 추가**.
- PC: Chrome·Edge 주소창 오른쪽의 설치 아이콘을 누르면 창 하나짜리 앱으로 열려요.

### 7. 지금까지 쓴 기록 옮기기

1. Claude에서 쓰던 하루 수첩 → 설정 → **내보내기**. 사진까지 들어간 파일 하나가 저장돼요.
2. 새 앱에 로그인 → 설정 → **가져오기**로 그 파일을 고르면 할 일, 일정, 습관, 일기, 사진이 들어오고 서버에 올라가요.

---

## 알아둘 점

- **무료 프로젝트 일시 정지**: Supabase 무료 프로젝트는 일주일 동안 아무 요청이 없으면 멈춰요. 매일 쓰면 문제없고, 멈추면 대시보드에서 다시 켤 수 있어요.
- **용량**: 기록용 500MB, 사진용 1GB. 사진은 긴 쪽 1600픽셀로 줄여 올려서 대략 2,500장 안팎이 들어가요.
- **인터넷이 없을 때**: 폰에 먼저 저장하고, 연결되면 알아서 올려요. 설정 맨 위에서 올라갔는지 볼 수 있어요.
- **두 기기에서 같은 걸 동시에 고치면** 더 나중에 고친 쪽이 남아요.
- **로그아웃**하면 그 기기에 저장된 기록과 사진만 지워지고, 서버에는 남아 있어요.
- **구글 캘린더 연동**은 아직 없어요. 갤럭시 홈 화면 위젯도 아직 없어요.

---

## 알림 켜기

알림은 Supabase의 작은 서버 함수(`supabase/functions/notify`)가 5분마다 확인해서 보내요.
받을 수 있는 알림: 아침 요약(오늘 일정·할 일·마감), 일정 알림(정각·10분·30분·1시간 전), 일기 알림(그날 일기를 안 썼을 때만).

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. 함수 이름을 `notify`로 하고, `supabase/functions/notify/index.ts` 내용을 통째로 붙여넣고 **Deploy**.
3. 만든 함수의 설정(Details 또는 Settings)에서 **Verify JWT**(Enforce JWT verification)를 **끄고** 저장. 5분마다 부르는 예약 실행이 로그인 없이 부르기 때문이에요. 대신 함수가 자체 암호로 확인해요.
4. **SQL Editor**에 `supabase/notify_setup.sql` 내용을 붙여넣고 **Run**.
5. 브라우저에서 `https://ytqnsqozqwwzouffchrx.supabase.co/functions/v1/notify?vapid` 를 열어 `{"publicKey":"B...` 로 시작하는 글자가 보이면 서버 준비 끝.
6. 폰에서 홈 화면 아이콘으로 앱을 열고 → 설정 → **이 기기에서 알림 켜기** → 허용 → **테스트 알림 보내기**.

아이폰은 홈 화면에 추가한 앱(iOS 16.4 이상)에서만 알림을 켤 수 있어요.
알림을 완전히 멈추려면 SQL Editor에서 `select cron.unschedule('haru-notify');` 를 실행하세요.

## 아이폰 홈 화면 위젯 (Scriptable)

1. App Store에서 **Scriptable**(무료)을 설치해요.
2. Scriptable에서 **+**로 새 스크립트를 만들고 `widget/haru-widget.js` 내용을 통째로 붙여넣어요. 이름은 `하루 수첩`으로.
3. 스크립트를 한 번 눌러 실행 → **로그인** → 하루 수첩 이메일·비밀번호. 키체인에만 저장돼요.
4. 홈 화면을 길게 누르기 → 왼쪽 위 **+** → **Scriptable** → 크기 고르기 → 위젯 추가.
5. 추가한 위젯을 길게 누르기 → **위젯 편집** → Script에서 `하루 수첩` 선택. When Interacting은 **Open URL**이 아니어도 돼요. 위젯을 누르면 하루 수첩이 열리게 만들어 두었어요.

위젯은 오늘 일정, 할 일(필수는 빨간 점), 오늘·내일 마감, 습관 개수, 밀린 일 개수를 보여줘요. 보기 전용이고, 체크는 앱에서 해요. 새로고침은 아이폰이 정하는 주기라 바로바로 바뀌지는 않아요(보통 15분~1시간).

## 앱을 고친 뒤 업데이트하기

`sw.js` 맨 위 `VERSION` 값을 바꿔서(`haru-v1` → `haru-v2`) 함께 올리면, 다음에 앱을 열 때 "새 버전이 있어요" 알림이 뜨고 새로고침으로 바뀌어요.
