-- ============================================
-- 상단 메뉴(탭) 클릭 집계
-- Supabase SQL Editor에서 전체 실행 (한 번만)
-- ============================================

-- 1) 클릭 기록 테이블
--    방문자가 상단 메뉴를 누를 때마다 한 줄씩 쌓입니다.
CREATE TABLE nav_clicks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tab TEXT NOT NULL CHECK (tab IN ('홈','학원소개','강사소개','시간표','입시결과','공지사항','오시는길','상담 문의')),
  sub_item TEXT CHECK (char_length(sub_item) <= 20),      -- 드롭다운 하위 메뉴 (고1, 대입결과 등)
  from_page TEXT CHECK (char_length(from_page) <= 40),    -- 클릭한 페이지 (index.html 등)
  device TEXT CHECK (device IN ('mobile','desktop')),     -- 모바일 메뉴 / PC 메뉴
  is_first BOOLEAN NOT NULL DEFAULT false,                -- 이 방문에서 처음 누른 메뉴인지
  session_id TEXT CHECK (char_length(session_id) <= 40),  -- 같은 방문을 묶는 임의 값 (개인정보 아님)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX nav_clicks_created_at_idx ON nav_clicks (created_at);

-- 2) 보안 설정
--    방문자: 기록 추가만 가능 (조회/수정/삭제 불가)
--    관리자(로그인): 조회 가능
ALTER TABLE nav_clicks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone insert nav_clicks" ON nav_clicks
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "admin read nav_clicks" ON nav_clicks
  FOR SELECT USING (auth.role() = 'authenticated');

-- 3) 관리자 통계용 집계 함수
--    since 이후 기록을 메뉴/하위메뉴/기기별로 묶어서 돌려줍니다.
CREATE OR REPLACE FUNCTION nav_click_summary(since TIMESTAMP WITH TIME ZONE)
RETURNS TABLE (tab TEXT, sub_item TEXT, device TEXT, clicks BIGINT, first_clicks BIGINT)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
AS $$
  SELECT tab, sub_item, device,
         COUNT(*) AS clicks,
         COUNT(*) FILTER (WHERE is_first) AS first_clicks
  FROM nav_clicks
  WHERE created_at >= since
  GROUP BY tab, sub_item, device;
$$;

REVOKE EXECUTE ON FUNCTION nav_click_summary(TIMESTAMP WITH TIME ZONE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION nav_click_summary(TIMESTAMP WITH TIME ZONE) TO authenticated;
