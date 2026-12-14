-- 0004: 직무 카테고리 개편 (12개 → 10개)
-- 0003 실행 후 SQL Editor에서 실행합니다. 여러 번 실행해도 안전합니다.
-- 없어진 직무는 가장 가까운 직무로 합칩니다 (src/data/masterData.ts의 RETIRED_CATEGORY_MAP과 같은 규칙):
--   산림경영계획(management-plan) → 산림 자원조사(resource-survey)
--   LiDAR 데이터(lidar)           → 산림 GIS‧공간정보(gis)
--   산림복원·조림(restoration)     → 산림 현장조사(field-survey)
begin;

insert into public.industries (id, name, description, active, "order")
values ('forest', '산림·환경', '산림조사, 공간정보, 생태, 산림경영 등', true, 1)
on conflict (id) do nothing;

-- 1) 새 직무 목록 반영 (이름·설명·아이콘·순서 갱신, 임도 측량‧조사 추가)
insert into public.job_categories (id, industry_id, name, description, icon, "order") values
  ('field-survey', 'forest', '산림 현장조사', '표준지 설정, 흉고직경·수고 측정, 조림·복원 현장 보조', 'TreePine', 1),
  ('resource-survey', 'forest', '산림 자원조사', '국가산림자원조사·경영계획 현지조사 등 임분·수종 조사', 'ClipboardList', 2),
  ('research', 'forest', '산림 연구보조', '연구과제 실험·조사·자료 정리', 'FlaskConical', 3),
  ('gis', 'forest', '산림 GIS‧공간정보', 'ArcGIS/QGIS 도면·공간DB 구축, LiDAR 점군 처리', 'Map', 4),
  ('drone', 'forest', '드론‧항공영상', 'UAV 촬영 및 정사영상 제작 보조', 'Plane', 5),
  ('forest-road', 'forest', '임도 측량‧조사', '임도 노선 측량, 시설 현황·피해 조사 보조', 'Route', 6),
  ('ecology', 'forest', '산림 생태‧식생조사', '식물상·식생 모니터링, 생태 조사', 'Leaf', 7),
  ('data-analysis', 'forest', '산림데이터 분석', '조사 데이터 정리, 통계, 시각화', 'BarChart3', 8),
  ('admin-support', 'forest', '행정‧사무보조', '사업 서류, 행정 지원, 자료 입력', 'Briefcase', 9),
  ('education', 'forest', '산림교육‧체험', '숲 체험 프로그램 운영 보조', 'GraduationCap', 10)
on conflict (id) do update set
  industry_id = excluded.industry_id, name = excluded.name, description = excluded.description,
  icon = excluded.icon, "order" = excluded."order";

-- 2) 없어진 직무를 가리키는 공고를 합쳐진 직무로 이동
--    (SQL Editor 호환을 위해 임시 테이블 대신 각 문장에 대응표를 직접 씁니다)
update public.job_posts j set category_id = m.new_id
from (values ('management-plan', 'resource-survey'), ('lidar', 'gis'), ('restoration', 'field-survey')) as m(old_id, new_id)
where j.category_id = m.old_id;

-- 3) 학생 관심 직무·기업 사업 분야 배열도 이동 (순서 유지, 중복 제거)
update public.student_profiles sp set interest_category_ids = (
  select coalesce(array_agg(x order by i), '{}') from (
    select coalesce(m.new_id, t.id) as x, min(t.i) as i
    from unnest(sp.interest_category_ids) with ordinality as t(id, i)
    left join (values ('management-plan', 'resource-survey'), ('lidar', 'gis'), ('restoration', 'field-survey')) as m(old_id, new_id)
      on m.old_id = t.id
    group by 1
  ) s
)
where sp.interest_category_ids && array['management-plan', 'lidar', 'restoration'];

update public.company_profiles cp set business_category_ids = (
  select coalesce(array_agg(x order by i), '{}') from (
    select coalesce(m.new_id, t.id) as x, min(t.i) as i
    from unnest(cp.business_category_ids) with ordinality as t(id, i)
    left join (values ('management-plan', 'resource-survey'), ('lidar', 'gis'), ('restoration', 'field-survey')) as m(old_id, new_id)
      on m.old_id = t.id
    group by 1
  ) s
)
where cp.business_category_ids && array['management-plan', 'lidar', 'restoration'];

-- 4) 없어진 직무 삭제
delete from public.job_categories where id in ('management-plan', 'lidar', 'restoration');

commit;

-- 확인: 10개가 순서대로 나와야 합니다
select "order", id, name from public.job_categories order by "order";
