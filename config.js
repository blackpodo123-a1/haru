/*
  하루 수첩 서버 설정
  Supabase 대시보드 → Project Settings → API (또는 Data API) 에서 두 값을 복사해 넣으세요.
  - supabaseUrl: Project URL (https://xxxx.supabase.co)
  - supabaseKey: publishable 키(sb_publishable_로 시작) 또는 anon public 키
  이 두 값은 원래 앱 안에 들어가는 공개용 값이라 올려도 괜찮아요.
  service_role 키나 secret 키는 절대 여기에 넣지 마세요.
  두 값이 비어 있으면 앱은 로그인 없이 이 기기에만 저장하는 방식으로 동작해요.
*/
window.HARU_CONFIG = {
  supabaseUrl: 'https://ytqnsqozqwwzouffchrx.supabase.co',
  supabaseKey: 'sb_publishable_eQLS3XyfRYuhuAbbzDdAdA_ibpdgcMf'
};
