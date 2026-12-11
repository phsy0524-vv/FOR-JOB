-- 자동 생성 파일입니다. 직접 수정하지 말고 `npm run seed:sql`로 다시 만드세요.
-- FOR:JOB 시연용 가상 데이터 (실제 기업·인물·공고 아님). 0001_init.sql 실행 후 실행합니다.
-- 다시 넣으려면 먼저: truncate public.industries, public.users cascade;  (실제 회원도 삭제되니 주의)
begin;
insert into public.industries ("id", "name", "description", "active", "order") values
  ('forest', '산림·환경', '산림조사, 공간정보, 생태, 산림경영 등', true, 1),
  ('agriculture', '농업·식품', '스마트팜, 작물 재배, 농업 데이터', false, 2),
  ('environment', '환경·에너지', '환경영향평가, 수질·대기 측정', false, 3),
  ('civil', '토목·건축', '측량, 설계 보조, 현장 관리', false, 4),
  ('it', 'IT·데이터', '개발, 데이터 라벨링, 분석', false, 5);

insert into public.job_categories ("id", "industry_id", "name", "description", "icon", "order") values
  ('field-survey', 'forest', '산림 현장조사', '표준지 설정, 흉고직경·수고 측정 등 현장 조사', 'TreePine', 1),
  ('resource-survey', 'forest', '산림자원조사', '국가산림자원조사 방식의 임분·수종 조사', 'ClipboardList', 2),
  ('management-plan', 'forest', '산림경영계획', '경영계획서 작성 및 사업량 산출 보조', 'FileText', 3),
  ('gis', 'forest', '산림 GIS·공간정보', 'ArcGIS/QGIS 기반 도면·공간DB 구축', 'Map', 4),
  ('drone', 'forest', '드론·항공영상', 'UAV 촬영 및 정사영상 제작 보조', 'Plane', 5),
  ('lidar', 'forest', 'LiDAR 데이터', '점군 취득, 필터링, 수관·수고 추출', 'ScanLine', 6),
  ('data-analysis', 'forest', '산림 데이터 분석', '조사 데이터 정리, 통계, 시각화', 'BarChart3', 7),
  ('ecology', 'forest', '생태·식생조사', '식물상·식생 모니터링, 생태 조사', 'Leaf', 8),
  ('restoration', 'forest', '산림복원·조림', '조림, 사방, 훼손지 복원 현장 보조', 'Sprout', 9),
  ('research', 'forest', '산림 연구보조', '연구과제 실험·조사·자료 정리', 'FlaskConical', 10),
  ('admin-support', 'forest', '산림 행정·사무보조', '사업 서류, 행정 지원, 자료 입력', 'Briefcase', 11),
  ('education', 'forest', '산림교육·체험', '숲 체험 프로그램 운영 보조', 'GraduationCap', 12);

insert into public.majors ("id", "name", "group", "industry_ids") values
  ('forest-resources', '산림자원학', '산림·조경계열', array['forest']::text[]),
  ('forest-management', '산림경영학', '산림·조경계열', array['forest']::text[]),
  ('forest-env', '산림환경과학', '산림·조경계열', array['forest']::text[]),
  ('forest-landscape', '산림조경학', '산림·조경계열', array['forest']::text[]),
  ('landscape', '조경학', '산림·조경계열', array['forest']::text[]),
  ('wood-science', '목재·종이과학', '산림·조경계열', array['forest']::text[]),
  ('ecology', '생태학', '환경·생태계열', array['forest', 'environment']::text[]),
  ('biology', '생명과학', '환경·생태계열', array['forest', 'environment']::text[]),
  ('env-eng', '환경공학', '환경·생태계열', array['forest', 'environment']::text[]),
  ('geography', '지리학', '공간정보계열', array['forest', 'civil']::text[]),
  ('geoinformatics', '공간정보공학', '공간정보계열', array['forest', 'civil', 'it']::text[]),
  ('civil-eng', '토목공학', '공학계열', array['civil']::text[]),
  ('computer-science', '컴퓨터공학', 'IT·데이터계열', array['it', 'forest']::text[]),
  ('data-science', '데이터사이언스', 'IT·데이터계열', array['it', 'forest']::text[]),
  ('agronomy', '농학', '농업·생명계열', array['agriculture']::text[]),
  ('horticulture', '원예학', '농업·생명계열', array['agriculture', 'forest']::text[]),
  ('env-education', '환경교육', '교육계열', array['forest', 'environment']::text[]),
  ('public-admin', '행정학', '인문·사회계열', array['forest']::text[]);

insert into public.skills ("id", "name", "group", "industry_ids") values
  ('dbh', '흉고직경 측정', '현장조사', array['forest']::text[]),
  ('height', '수고 측정', '현장조사', array['forest']::text[]),
  ('species-id', '수종 식별', '현장조사', array['forest']::text[]),
  ('plot-survey', '표준지 설정', '현장조사', array['forest']::text[]),
  ('vegetation', '식생조사(방형구)', '생태조사', array['forest']::text[]),
  ('plant-id', '식물 동정', '생태조사', array['forest']::text[]),
  ('gps', 'GPS 측위', '현장조사', array['forest', 'civil']::text[]),
  ('arcgis', 'ArcGIS', 'GIS', array['forest', 'civil']::text[]),
  ('qgis', 'QGIS', 'GIS', array['forest', 'civil']::text[]),
  ('remote-sensing', '원격탐사', 'GIS', array['forest']::text[]),
  ('drone-pilot', '드론 조종', '드론·영상', array['forest', 'civil']::text[]),
  ('photogrammetry', '정사영상 제작(Pix4D·Metashape)', '드론·영상', array['forest', 'civil']::text[]),
  ('lidar-processing', 'LiDAR 점군 처리', 'LiDAR', array['forest', 'civil']::text[]),
  ('cloudcompare', 'CloudCompare', 'LiDAR', array['forest', 'civil']::text[]),
  ('python', 'Python', '데이터', array['forest', 'it']::text[]),
  ('r', 'R', '데이터', array['forest', 'it']::text[]),
  ('excel', 'Excel 데이터 정리', '데이터', array['forest']::text[]),
  ('statistics', '통계분석', '데이터', array['forest', 'it']::text[]),
  ('report-writing', '보고서 작성(HWP)', '사무', array['forest']::text[]),
  ('cad', 'AutoCAD', '설계', array['forest', 'civil']::text[]),
  ('mgmt-plan', '산림경영계획 작성', '산림경영', array['forest']::text[]),
  ('planting', '묘목 식재', '조림·복원', array['forest']::text[]),
  ('interpretation', '숲해설·프로그램 진행', '교육', array['forest']::text[]),
  ('photography', '현장 사진 촬영', '사무', array['forest']::text[]);

insert into public.certifications ("id", "name", "issuer", "industry_ids") values
  ('forest-engineer', '산림기사', '한국산업인력공단', array['forest']::text[]),
  ('forest-industrial', '산림산업기사', '한국산업인력공단', array['forest']::text[]),
  ('forest-craftsman', '산림기능사', '한국산업인력공단', array['forest']::text[]),
  ('seedling-engineer', '임업종묘기사', '한국산업인력공단', array['forest']::text[]),
  ('landscape-engineer', '조경기사', '한국산업인력공단', array['forest']::text[]),
  ('eco-restoration', '자연생태복원기사', '한국산업인력공단', array['forest', 'environment']::text[]),
  ('survey-engineer', '측량및지형공간정보기사', '한국산업인력공단', array['forest', 'civil']::text[]),
  ('drone-license', '초경량비행장치 조종자(무인멀티콥터)', '한국교통안전공단', array['forest', 'civil']::text[]),
  ('forest-interpreter', '숲해설가', '산림청 지정 교육기관', array['forest']::text[]),
  ('adsp', '데이터분석 준전문가(ADsP)', '한국데이터산업진흥원', array['forest', 'it']::text[]),
  ('computer-1', '컴퓨터활용능력 1급', '대한상공회의소', array['forest']::text[]),
  ('driver-license', '운전면허(1·2종 보통)', '도로교통공단', array['forest']::text[]);

insert into public.regions ("id", "name", "short_name") values
  ('seoul', '서울특별시', '서울'),
  ('busan', '부산광역시', '부산'),
  ('daegu', '대구광역시', '대구'),
  ('incheon', '인천광역시', '인천'),
  ('gwangju', '광주광역시', '광주'),
  ('daejeon', '대전광역시', '대전'),
  ('ulsan', '울산광역시', '울산'),
  ('sejong', '세종특별자치시', '세종'),
  ('gyeonggi', '경기도', '경기'),
  ('gangwon', '강원특별자치도', '강원'),
  ('chungbuk', '충청북도', '충북'),
  ('chungnam', '충청남도', '충남'),
  ('jeonbuk', '전북특별자치도', '전북'),
  ('jeonnam', '전라남도', '전남'),
  ('gyeongbuk', '경상북도', '경북'),
  ('gyeongnam', '경상남도', '경남'),
  ('jeju', '제주특별자치도', '제주');

insert into public.users ("id", "role", "display_name", "email", "is_sample", "created_at") values
  ('c1', 'company', '숲결포레스트랩', 'c1@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c2', 'company', '그린캐노피공간정보', 'c2@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c3', 'company', '산들임업기술', 'c3@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c4', 'company', '솔바람생태연구소', 'c4@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c5', 'company', '하늘숲드론', 'c5@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c6', 'company', '나무결산림경영컨설팅', 'c6@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c7', 'company', '초록마루환경교육협동조합', 'c7@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c8', 'company', '리프포인트라이다', 'c8@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c9', 'company', '한빛숲조림사업단', 'c9@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('c10', 'company', '포레아데이터연구원', 'c10@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s1', 'student', '이서연', 's1@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s2', 'student', '박준호', 's2@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s3', 'student', '최민지', 's3@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s4', 'student', '정우진', 's4@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s5', 'student', '한예린', 's5@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s6', 'student', '윤도현', 's6@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s7', 'student', '강지수', 's7@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s8', 'student', '오태민', 's8@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s9', 'student', '임하은', 's9@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s10', 'student', '서지훈', 's10@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s11', 'student', '문채원', 's11@demo.forjob.local', true, now() - interval '43674 minutes'),
  ('s12', 'student', '배성민', 's12@demo.forjob.local', true, now() - interval '43674 minutes');

insert into public.student_profiles ("user_id", "name", "university", "major_ids", "grade", "certification_ids", "skill_ids", "preferred_region_ids", "available_days", "interest_category_ids", "intro", "available_from", "available_until", "updated_at") values
  ('s1', '이서연', '한빛대학교', array['forest-resources']::text[], 3, array['driver-license']::text[], array['dbh', 'height', 'species-id', 'qgis', 'excel']::text[], array['gangwon', 'gyeonggi']::text[], array['mon', 'tue', 'wed', 'thu', 'fri']::text[], array['field-survey', 'gis', 'data-analysis']::text[], '산림자원학 3학년입니다. 학과 실습으로 표준지 조사와 매목조사를 경험했고, QGIS로 조사구 지도를 만들어 본 적이 있습니다.', null, null, now() - interval '43674 minutes'),
  ('s2', '박준호', '푸른대학교', array['forest-management']::text[], 4, array['forest-engineer', 'driver-license']::text[], array['mgmt-plan', 'arcgis', 'report-writing', 'excel', 'dbh']::text[], array['gangwon', 'gyeongbuk', 'gyeonggi']::text[], array['mon', 'tue', 'wed', 'thu', 'fri', 'sat']::text[], array['management-plan', 'resource-survey']::text[], '산림기사를 취득했고 산림경영계획 실무에 관심이 많습니다. 졸업 전 실제 경영계획서 작성 과정을 경험하고 싶습니다.', null, null, now() - interval '43674 minutes'),
  ('s3', '최민지', '솔내대학교', array['geoinformatics']::text[], 3, array['drone-license']::text[], array['arcgis', 'qgis', 'drone-pilot', 'photogrammetry', 'python']::text[], array['daejeon', 'sejong', 'chungbuk']::text[], array['tue', 'wed', 'thu', 'fri', 'sat']::text[], array['gis', 'drone']::text[], '드론 조종 자격을 보유한 공간정보공학 전공생입니다. 정사영상 제작과 GIS 분석을 좋아합니다.', null, null, now() - interval '43674 minutes'),
  ('s4', '정우진', '가람대학교', array['forest-env', 'data-science']::text[], 4, array['adsp']::text[], array['python', 'r', 'statistics', 'lidar-processing', 'cloudcompare']::text[], array['sejong', 'daejeon', 'gangwon']::text[], array['mon', 'wed', 'fri']::text[], array['lidar', 'data-analysis', 'research']::text[], '산림환경과학과 데이터사이언스를 복수전공하고 있습니다. LiDAR 점군으로 개체목 탐지 프로젝트를 진행했습니다.', null, null, now() - interval '43674 minutes'),
  ('s5', '한예린', '누리대학교', array['ecology']::text[], 2, '{}'::text[], array['vegetation', 'plant-id', 'species-id', 'photography']::text[], array['jeonnam', 'gyeongnam']::text[], array['mon', 'sat', 'sun']::text[], array['ecology', 'research']::text[], '식물 동정 동아리에서 활동 중인 생태학 전공생입니다. 현장 생태조사 경험을 쌓고 싶습니다.', null, null, now() - interval '43674 minutes'),
  ('s6', '윤도현', '한빛대학교', array['forest-landscape']::text[], 3, array['computer-1']::text[], array['cad', 'qgis', 'planting', 'report-writing']::text[], array['gyeonggi', 'seoul']::text[], array['mon', 'tue', 'wed', 'thu', 'fri']::text[], array['restoration', 'gis']::text[], '조경 설계와 도시숲 조성에 관심이 있는 산림조경학 전공생입니다.', null, null, now() - interval '43674 minutes'),
  ('s7', '강지수', '푸른대학교', array['env-education']::text[], 2, array['forest-interpreter']::text[], array['interpretation', 'photography']::text[], array['seoul', 'gyeonggi']::text[], array['sat', 'sun']::text[], array['education']::text[], '숲해설가 과정을 수료했습니다. 아이들과 함께하는 숲 체험 프로그램 운영에 관심이 많습니다.', null, null, now() - interval '43674 minutes'),
  ('s8', '오태민', '솔내대학교', array['forest-resources']::text[], 1, array['driver-license']::text[], array['gps', 'excel']::text[], array['gangwon']::text[], array['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']::text[], array['field-survey', 'restoration']::text[], '산림자원학 1학년입니다. 체력에 자신 있고 현장 경험을 빨리 쌓고 싶습니다.', null, null, now() - interval '43674 minutes'),
  ('s9', '임하은', '가람대학교', array['biology']::text[], 4, array['eco-restoration']::text[], array['vegetation', 'plant-id', 'statistics', 'r']::text[], array['jeonnam', 'gwangju', 'jeonbuk']::text[], array['wed', 'thu', 'fri', 'sat']::text[], array['ecology', 'research']::text[], '자연생태복원기사를 취득한 생명과학 전공생입니다. 식생 데이터 통계 분석이 가능합니다.', null, null, now() - interval '43674 minutes'),
  ('s10', '서지훈', '누리대학교', array['computer-science']::text[], 3, array['adsp']::text[], array['python', 'statistics', 'excel', 'remote-sensing']::text[], array['seoul', 'gyeonggi', 'sejong']::text[], array['mon', 'wed', 'fri']::text[], array['data-analysis']::text[], '위성영상 딥러닝에 관심 있는 컴퓨터공학 전공생입니다. 원격 근무 가능한 데이터 업무를 찾고 있습니다.', null, null, now() - interval '43674 minutes'),
  ('s11', '문채원', '한빛대학교', array['public-admin', 'forest-management']::text[], 4, array['computer-1']::text[], array['report-writing', 'excel']::text[], array['gyeonggi', 'seoul', 'gangwon']::text[], array['mon', 'tue', 'wed', 'thu', 'fri']::text[], array['admin-support', 'management-plan']::text[], '행정학과 산림경영학을 복수전공하고 있으며 산림 공공기관 취업을 준비 중입니다.', null, null, now() - interval '43674 minutes'),
  ('s12', '배성민', '푸른대학교', array['forest-env']::text[], 3, array['forest-craftsman', 'driver-license']::text[], array['planting', 'dbh', 'gps', 'species-id']::text[], array['gyeongnam', 'gyeongbuk', 'jeonnam']::text[], array['mon', 'tue', 'wed', 'thu', 'fri', 'sat']::text[], array['restoration', 'resource-survey']::text[], '산림기능사를 보유하고 있으며 조림·숲가꾸기 현장 실습 경험이 있습니다.', null, null, now() - interval '43674 minutes');

insert into public.company_profiles ("user_id", "industry_id", "company_name", "company_type", "region_id", "address", "manager_name", "intro", "business_category_ids", "updated_at") values
  ('c1', 'forest', '숲결포레스트랩', '스타트업', 'gangwon', '강원특별자치도 춘천시', '김도윤', '현장 산림조사와 데이터 분석을 결합해 산주와 지자체에 산림 정보 서비스를 제공하는 산림 데이터 스타트업입니다.', array['field-survey', 'data-analysis', 'lidar']::text[], now() - interval '43674 minutes'),
  ('c2', 'forest', '그린캐노피공간정보', '민간기업', 'daejeon', '대전광역시 유성구', '이수진', '임상도·산림 공간정보 DB 구축과 GIS 컨설팅을 수행하는 공간정보 전문 기업입니다.', array['gis', 'drone']::text[], now() - interval '43674 minutes'),
  ('c3', 'forest', '산들임업기술', '민간기업', 'gyeongbuk', '경상북도 안동시', '박정훈', '산림경영계획 수립, 산림자원조사, 숲가꾸기 설계를 수행하는 산림 엔지니어링 기업입니다.', array['management-plan', 'resource-survey', 'restoration']::text[], now() - interval '43674 minutes'),
  ('c4', 'forest', '솔바람생태연구소', '연구기관', 'jeonnam', '전라남도 순천시', '최유나', '남부 지역 산림생태계와 희귀식물 자생지를 장기 모니터링하는 민간 생태 연구기관입니다.', array['ecology', 'research']::text[], now() - interval '43674 minutes'),
  ('c5', 'forest', '하늘숲드론', '스타트업', 'chungbuk', '충청북도 청주시', '정민재', '드론 항공촬영과 정사영상·3D 모델 제작으로 산림 모니터링을 지원합니다.', array['drone', 'lidar']::text[], now() - interval '43674 minutes'),
  ('c6', 'forest', '나무결산림경영컨설팅', '민간기업', 'gyeonggi', '경기도 양평군', '한지혜', '사유림 산주를 위한 산림경영계획 작성과 산림사업 행정 대행을 수행합니다.', array['management-plan', 'admin-support']::text[], now() - interval '43674 minutes'),
  ('c7', 'forest', '초록마루환경교육협동조합', '사회적기업', 'seoul', '서울특별시 은평구', '오세영', '도시숲과 유아숲을 기반으로 숲 체험·환경교육 프로그램을 운영하는 협동조합입니다.', array['education']::text[], now() - interval '43674 minutes'),
  ('c8', 'forest', '리프포인트라이다', '스타트업', 'sejong', '세종특별자치시 나성동', '윤태호', '항공·지상 LiDAR 점군으로 수고·수관·임목축적을 산출하는 3D 산림 분석 스타트업입니다.', array['lidar', 'data-analysis']::text[], now() - interval '43674 minutes'),
  ('c9', 'forest', '한빛숲조림사업단', '협회·단체', 'gyeongnam', '경상남도 진주시', '강현우', '산불피해지 복원 조림과 도시숲 조성 사업을 수행하는 비영리 사업단입니다.', array['restoration']::text[], now() - interval '43674 minutes'),
  ('c10', 'forest', '포레아데이터연구원', '연구기관', 'gangwon', '강원특별자치도 강릉시', '서다은', '위성·항공 영상과 현장 데이터를 활용한 산림 변화 분석 연구를 수행합니다.', array['research', 'data-analysis']::text[], now() - interval '43674 minutes');

insert into public.job_posts ("safety_training", "safety_gear", "safety_notes", "transport_support", "lodging_support", "required_skill_ids", "preferred_skill_ids", "preferred_certification_ids", "id", "company_id", "category_id", "title", "position", "description", "qualifications", "region_id", "location_detail", "work_type", "work_days", "work_start_time", "work_end_time", "pay_type", "pay_amount", "headcount", "major_ids", "industry_id", "start_date", "end_date", "deadline", "status", "is_sample", "created_at", "updated_at") values
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', true, false, array['dbh', 'height']::text[], array['species-id', 'gps']::text[], array['forest-craftsman', 'forest-industrial', 'driver-license']::text[], 'j1', 'c1', 'field-survey', '산림 현장조사 및 흉고직경 측정 보조', '산림 현장조사원(보조)', '• 표준지 내 입목의 흉고직경(DBH)·수고 측정
• 수종 기록 및 야장 작성
• GPS를 이용한 조사구 위치 기록
• 조사 결과 엑셀 입력', '산림 관련 학과 재학생, 산악 지형 도보 이동 가능자', 'gangwon', '강원특별자치도 춘천시 일원 사유림', '현장 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '08:30', '17:30', 'daily', 130000, 4, array['forest-resources', 'forest-management', 'forest-env']::text[], 'forest', current_date + 14, current_date + 45, current_date + 10, 'open', true, now() - interval '3354 minutes', now() - interval '3354 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['lidar-processing']::text[], array['cloudcompare', 'python']::text[], array['survey-engineer']::text[], 'j2', 'c8', 'lidar', 'UAV LiDAR 점군 데이터 전처리 보조', 'LiDAR 데이터 처리 보조', '• UAV LiDAR 점군 노이즈 제거 및 지면점 분류
• CloudCompare를 이용한 구역별 클리핑
• 처리 결과 품질 점검표 작성', '점군 데이터 처리 경험자 또는 관련 수업 이수자', 'sejong', '세종특별자치시 나성동 사무실 (일부 재택)', '혼합 근무', array['mon', 'wed', 'fri']::text[], '10:00', '17:00', 'hourly', 13500, 2, array['forest-env', 'geoinformatics', 'data-science']::text[], 'forest', current_date + 7, current_date + 90, current_date + 5, 'open', true, now() - interval '1854 minutes', now() - interval '1914 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['arcgis']::text[], array['qgis', 'remote-sensing']::text[], array['survey-engineer']::text[], 'j3', 'c2', 'gis', 'ArcGIS 기반 산림 공간정보 구축', 'GIS 데이터 구축 보조', '• 임상도·산림기능구분도 레이어 편집
• 속성 테이블 정비 및 위상 오류 검수
• 지자체 납품용 도면 출력 보조', 'ArcGIS 기본 편집 가능자', 'daejeon', '대전광역시 유성구 본사', '사무 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '09:00', '18:00', 'monthly', 2300000, 2, array['geoinformatics', 'geography', 'forest-resources']::text[], 'forest', current_date + 10, current_date + 70, current_date + 12, 'open', true, now() - interval '6114 minutes', now() - interval '6234 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['report-writing']::text[], array['mgmt-plan', 'arcgis', 'excel']::text[], array['forest-engineer', 'forest-industrial']::text[], 'j4', 'c6', 'management-plan', '산림경영계획서 작성 업무 보조', '산림경영계획 보조', '• 사유림 산림경영계획서 초안 작성 보조
• 임반·소반별 사업량 집계
• 도면 및 첨부 서류 정리', '산림경영학 수업 이수자, 한글(HWP) 문서 작성 가능자', 'gyeonggi', '경기도 양평군 사무소', '사무 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '09:00', '18:00', 'hourly', 12000, 1, array['forest-management', 'forest-resources']::text[], 'forest', current_date + 7, current_date + 60, current_date + 3, 'open', true, now() - interval '13254 minutes', now() - interval '13434 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', false, true, array['vegetation', 'plant-id']::text[], array['species-id', 'photography']::text[], array['eco-restoration']::text[], 'j5', 'c4', 'ecology', '산림생태 및 식생 모니터링 조사원', '식생조사원', '• 방형구 설치 및 식생 피도 조사
• 출현 식물 동정 및 표본 사진 촬영
• 조사표 정리 및 데이터 입력', '식물 동정 기초 지식 보유자', 'jeonnam', '전라남도 순천시·광양시 일원 산림', '현장 근무', array['tue', 'wed', 'thu', 'fri', 'sat']::text[], '08:00', '17:00', 'daily', 140000, 3, array['ecology', 'biology', 'forest-env']::text[], 'forest', current_date + 20, current_date + 50, current_date + 15, 'open', true, now() - interval '4554 minutes', now() - interval '4794 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', true, false, array['drone-pilot']::text[], array['photogrammetry']::text[], array['drone-license']::text[], 'j6', 'c5', 'drone', '드론 항공영상 촬영 보조', '드론 촬영 보조', '• 촬영 전 비행구역 점검 및 GCP 설치
• 드론 자동비행 촬영 보조
• 촬영 데이터 백업 및 메타데이터 정리', '드론 조종 경험자 (자격 보유 시 우대)', 'chungbuk', '충청북도 청주시·보은군 산림 일원', '현장 근무', array['fri', 'sat']::text[], '09:00', '17:00', 'daily', 120000, 2, array['geoinformatics', 'forest-resources']::text[], 'forest', current_date + 5, current_date + 35, current_date + 2, 'open', true, now() - interval '8814 minutes', now() - interval '9114 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['excel']::text[], array['python', 'r', 'statistics']::text[], array['adsp', 'computer-1']::text[], 'j7', 'c10', 'research', '산림 연구과제 데이터 정리 보조', '연구보조원', '• 연구과제 현장조사 원자료 정리
• 엑셀 데이터 정제 및 코드북 작성
• 간단한 기술통계 산출 보조', '엑셀 활용 가능자', 'gangwon', '강원특별자치도 강릉시 연구원 (주 1회 출근, 나머지 재택)', '혼합 근무', array['mon', 'wed', 'thu']::text[], '13:00', '18:00', 'hourly', 11500, 2, array['forest-env', 'data-science', 'forest-resources']::text[], 'forest', current_date + 3, current_date + 120, current_date + 20, 'open', true, now() - interval '7314 minutes', now() - interval '7674 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', true, true, array['plot-survey', 'dbh', 'species-id']::text[], array['gps', 'height']::text[], array['forest-engineer', 'forest-industrial', 'forest-craftsman']::text[], 'j8', 'c3', 'resource-survey', '국가산림자원조사 방식 표준지 조사원', '산림자원조사원', '• 표준지 중심점 탐색 및 경계 설정
• 매목조사(흉고직경·수고·수종)
• 하층식생 및 임분 특성 기록', '산림 관련 학과 재학생, 장기간 현장 근무 가능자', 'gyeongbuk', '경상북도 안동시·영주시 일원', '현장 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '08:00', '17:00', 'daily', 135000, 5, array['forest-resources', 'forest-management', 'forest-env']::text[], 'forest', current_date + 12, current_date + 72, current_date + 8, 'open', true, now() - interval '10614 minutes', now() - interval '10554 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', true, true, array['planting']::text[], array['species-id']::text[], array['forest-craftsman']::text[], 'j9', 'c9', 'restoration', '산불피해지 복원 조림 현장 보조', '조림 현장 보조', '• 묘목 운반 및 식재 작업 보조
• 식재 본수 기록 및 사진 촬영
• 작업 구역 안전 표지 설치', '체력적으로 현장 작업 가능자', 'gyeongbuk', '경상북도 동해안 산불피해지', '현장 근무', array['mon', 'tue', 'wed', 'thu', 'fri', 'sat']::text[], '08:00', '16:00', 'daily', 125000, 8, array['forest-resources', 'forest-env', 'landscape']::text[], 'forest', current_date + 25, current_date + 40, current_date + 18, 'open', true, now() - interval '3354 minutes', now() - interval '3354 minutes'),
  (true, true, '참가자 안전 교육을 사전에 실시합니다. 운동화 착용이 필요합니다.', false, false, '{}'::text[], array['interpretation']::text[], array['forest-interpreter']::text[], 'j10', 'c7', 'education', '주말 숲 체험 프로그램 운영 보조', '숲체험 진행 보조', '• 가족 단위 숲 체험 프로그램 진행 보조
• 참가자 안전 관리 및 교구 준비
• 활동 사진 기록', '아이들과의 활동을 좋아하는 분', 'seoul', '서울특별시 은평구 도시숲', '현장 근무', array['sat', 'sun']::text[], '10:00', '16:00', 'hourly', 12500, 4, array['env-education', 'forest-landscape', 'forest-resources']::text[], 'forest', current_date + 10, current_date + 80, current_date + 9, 'open', true, now() - interval '11934 minutes', now() - interval '11994 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['qgis']::text[], array['arcgis']::text[], '{}'::text[], 'j11', 'c2', 'gis', 'QGIS 임상도 편집 및 속성 입력', 'GIS 편집 보조(재택)', '• QGIS 기반 임상도 폴리곤 편집
• 속성값 입력 및 검수
• 주간 작업 보고', 'QGIS 사용 가능자, 개인 PC 보유자', 'daejeon', '재택 근무 (온라인 업무 협의)', '원격 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '10:00', '16:00', 'project', 1500000, 1, array['geoinformatics', 'geography']::text[], 'forest', current_date + 5, current_date + 40, current_date + 6, 'open', true, now() - interval '4674 minutes', now() - interval '4794 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', true, false, '{}'::text[], array['lidar-processing', 'gps', 'dbh']::text[], array['driver-license']::text[], 'j12', 'c8', 'lidar', '지상 LiDAR 스캔 현장 보조', 'LiDAR 현장 스캔 보조', '• 지상 레이저 스캐너 이동 및 설치 보조
• 타깃 설치 및 스캔 위치 기록
• 비교 검증용 매목조사', '현장 장비 운반 가능자', 'gangwon', '강원특별자치도 홍천군 시험림', '현장 근무', array['mon', 'tue', 'wed', 'thu']::text[], '09:00', '17:00', 'daily', 140000, 2, array['forest-resources', 'geoinformatics', 'forest-env']::text[], 'forest', current_date + 14, current_date + 28, current_date + 4, 'open', true, now() - interval '1734 minutes', now() - interval '1914 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['excel']::text[], array['python', 'statistics']::text[], array['computer-1']::text[], 'j13', 'c1', 'data-analysis', '산림 조사 데이터 입력 및 시각화', '데이터 정리 보조', '• 현장 야장 데이터 엑셀 입력
• 임분별 통계표 및 그래프 작성
• 간단한 대시보드 자료 정리', '엑셀 함수·피벗 활용 가능자', 'gangwon', '강원특별자치도 춘천시 사무실 (일부 재택)', '혼합 근무', array['tue', 'thu']::text[], '10:00', '17:00', 'hourly', 12000, 1, array['forest-resources', 'data-science']::text[], 'forest', current_date + 7, current_date + 60, current_date + 11, 'open', true, now() - interval '14634 minutes', now() - interval '14874 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['report-writing', 'excel']::text[], '{}'::text[], array['computer-1']::text[], 'j14', 'c6', 'admin-support', '산림사업 행정 서류 정리 사무보조', '사무보조', '• 산림사업 신청 서류 접수 및 정리
• 보조금 집행 증빙 자료 스캔·분류
• 전화 응대 보조', '문서 작성 및 엑셀 기본 활용 가능자', 'gyeonggi', '경기도 양평군 사무소', '사무 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '09:00', '15:00', 'hourly', 11000, 1, array['public-admin', 'forest-management']::text[], 'forest', current_date + 3, current_date + 90, current_date + 7, 'open', true, now() - interval '17454 minutes', now() - interval '17754 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', false, true, array['plant-id']::text[], array['vegetation', 'r']::text[], array['eco-restoration']::text[], 'j15', 'c4', 'research', '희귀식물 자생지 모니터링 연구보조', '연구보조원(현장)', '• 희귀식물 개체수 조사 및 위치 기록
• 자생지 환경 요인 측정
• 조사 데이터 정리 및 R 분석 보조', '식물 분류학 수업 이수자', 'jeonnam', '전라남도 구례군 일원', '현장 근무', array['wed', 'thu', 'fri']::text[], '08:30', '17:00', 'daily', 130000, 2, array['biology', 'ecology', 'forest-env']::text[], 'forest', current_date + 30, current_date + 60, current_date + 25, 'open', true, now() - interval '1554 minutes', now() - interval '1914 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['photogrammetry']::text[], array['arcgis', 'qgis']::text[], array['drone-license']::text[], 'j16', 'c5', 'drone', '드론 정사영상 제작 후처리 보조', '영상 후처리 보조', '• Pix4D/Metashape 정합 및 정사영상 생성
• GCP 보정 및 품질 점검
• GIS 레이어 변환', '사진측량 소프트웨어 사용 경험자', 'chungbuk', '충청북도 청주시 사무실', '사무 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '10:00', '18:00', 'hourly', 13000, 1, array['geoinformatics', 'geography']::text[], 'forest', current_date + 7, current_date + 50, current_date + 14, 'open', true, now() - interval '6294 minutes', now() - interval '6234 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', false, true, array['dbh']::text[], array['mgmt-plan', 'gps']::text[], array['forest-industrial', 'driver-license']::text[], 'j17', 'c3', 'management-plan', '산림경영계획 현지조사 보조 (방학 단기)', '현지조사 보조', '• 경영계획 대상지 임분 현황 조사
• 소반 구획 확인 및 사진 기록
• 조사표 작성', '방학 중 3주 이상 근무 가능자', 'gyeongbuk', '경상북도 영주시·봉화군', '현장 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '08:00', '17:00', 'daily', 130000, 3, array['forest-management', 'forest-resources']::text[], 'forest', current_date + 40, current_date + 60, current_date + 30, 'open', true, now() - interval '474 minutes', now() - interval '474 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['python', 'remote-sensing']::text[], array['qgis', 'statistics']::text[], array['adsp']::text[], 'j18', 'c10', 'data-analysis', '위성영상 기반 산림변화 분석 보조', '원격탐사 분석 보조', '• 위성영상 전처리(구름 마스킹 등)
• 식생지수 시계열 산출 Python 스크립트 실행
• 변화 탐지 결과 지도화', 'Python 기초 활용 가능자', 'gangwon', '재택 근무 (주 1회 온라인 미팅)', '원격 근무', array['mon', 'wed', 'fri']::text[], '10:00', '16:00', 'hourly', 14000, 1, array['geoinformatics', 'data-science', 'forest-env']::text[], 'forest', current_date + 10, current_date + 100, current_date + 16, 'open', true, now() - interval '3294 minutes', now() - interval '3354 minutes'),
  (true, true, '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.', false, false, array['planting']::text[], array['species-id']::text[], array['landscape-engineer', 'forest-craftsman']::text[], 'j19', 'c9', 'restoration', '도시숲 조성지 식재 관리 보조', '식재 관리 보조', '• 도시숲 조성지 수목 식재 보조
• 활착 상태 점검 및 관수 기록
• 작업일지 작성', '조경·산림 관련 학과 재학생', 'gyeongnam', '경상남도 창원시 도시숲 조성지', '현장 근무', array['mon', 'tue', 'wed']::text[], '09:00', '16:00', 'daily', 120000, 4, array['landscape', 'forest-landscape', 'horticulture']::text[], 'forest', current_date + 8, current_date + 38, current_date + 1, 'open', true, now() - interval '16194 minutes', now() - interval '16314 minutes'),
  (true, true, '아동 안전교육 이수 후 투입됩니다. 활동복과 장갑을 제공합니다.', false, false, array['interpretation']::text[], '{}'::text[], array['forest-interpreter']::text[], 'j20', 'c7', 'education', '유아 숲교육 보조 강사', '유아숲 보조강사', '• 유아숲체험원 프로그램 보조 진행
• 유아 안전 관리
• 교육 활동 기록', '숲해설 또는 유아교육 관련 경험자', 'gyeonggi', '경기도 고양시 유아숲체험원', '현장 근무', array['tue', 'thu']::text[], '09:30', '13:30', 'hourly', 13000, 2, array['env-education', 'forest-landscape']::text[], 'forest', current_date + 5, current_date + 75, current_date + 13, 'open', true, now() - interval '7494 minutes', now() - interval '7674 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['arcgis']::text[], '{}'::text[], '{}'::text[], 'j21', 'c2', 'gis', '산림 공간정보 DB 검수 아르바이트', 'DB 검수 보조', '• 산림 공간 DB 속성 오류 검수
• 검수 결과 리포트 작성', 'GIS 기초 수업 이수자', 'daejeon', '대전광역시 유성구 본사', '사무 근무', array['mon', 'tue', 'wed', 'thu', 'fri']::text[], '09:00', '18:00', 'hourly', 11500, 2, array['geoinformatics', 'geography']::text[], 'forest', current_date - 10, current_date + 20, current_date - 2, 'closed', true, now() - interval '36234 minutes', now() - interval '36474 minutes'),
  (false, false, '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.', false, false, array['excel', 'dbh']::text[], array['statistics', 'r']::text[], array['forest-engineer']::text[], 'j22', 'c1', 'data-analysis', '산림 탄소흡수량 산정 보조', '탄소흡수량 산정 보조', '• 임분 조사 자료 기반 탄소흡수량 계산
• 수종별 계수 적용 및 엑셀 산출표 작성
• 결과 보고서 표·그림 정리', '산림측정학 수업 이수자', 'gangwon', '강원특별자치도 춘천시 사무실', '혼합 근무', array['mon', 'tue', 'wed']::text[], '10:00', '17:00', 'hourly', 12500, 2, array['forest-resources', 'forest-env', 'forest-management']::text[], 'forest', current_date + 15, current_date + 80, current_date + 21, 'open', true, now() - interval '174 minutes', now() - interval '474 minutes');

insert into public.applications ("id", "student_id", "job_id", "status", "message", "created_at", "updated_at", "match_score_at_apply") values
  ('a1', 's1', 'j1', 'reviewing', '학과 실습으로 매목조사를 해 봤습니다. 성실하게 참여하겠습니다.', now() - interval '1674 minutes', now() - interval '114 minutes', 95),
  ('a2', 's2', 'j4', 'applied', '산림기사 취득 후 경영계획 실무를 배우고 싶습니다.', now() - interval '3114 minutes', now() - interval '1554 minutes', 100),
  ('a3', 's3', 'j6', 'accepted', '무인멀티콥터 자격을 보유하고 있습니다.', now() - interval '5994 minutes', now() - interval '4434 minutes', 100),
  ('a4', 's4', 'j2', 'reviewing', 'LiDAR 개체목 탐지 프로젝트 경험이 있습니다.', now() - interval '1674 minutes', now() - interval '114 minutes', 90),
  ('a5', 's5', 'j5', 'applied', '식물 동정 동아리에서 2년간 활동했습니다.', now() - interval '3114 minutes', now() - interval '1554 minutes', 78),
  ('a6', 's8', 'j1', 'applied', '체력에 자신 있습니다. 열심히 배우겠습니다.', now() - interval '234 minutes', now() - interval '114 minutes', 75),
  ('a7', 's12', 'j8', 'reviewing', '산림기능사 보유, 숲가꾸기 실습 경험이 있습니다.', now() - interval '4554 minutes', now() - interval '2994 minutes', 89),
  ('a8', 's9', 'j15', 'applied', '자연생태복원기사를 보유하고 있습니다.', now() - interval '234 minutes', now() - interval '114 minutes', 100),
  ('a9', 's10', 'j18', 'rejected', '위성영상 분석 프로젝트 경험이 있습니다.', now() - interval '3114 minutes', now() - interval '1554 minutes', 76),
  ('a10', 's7', 'j10', 'accepted', '숲해설가 과정을 수료했습니다.', now() - interval '7434 minutes', now() - interval '5874 minutes', 100),
  ('a11', 's6', 'j19', 'applied', '도시숲 조성에 관심이 많습니다.', now() - interval '8874 minutes', now() - interval '7314 minutes', 65),
  ('a12', 's11', 'j14', 'reviewing', '행정 서류 작성에 자신 있습니다.', now() - interval '5994 minutes', now() - interval '4434 minutes', 100),
  ('a13', 's1', 'j13', 'rejected', '엑셀 데이터 정리를 자주 해 왔습니다.', now() - interval '8874 minutes', now() - interval '7314 minutes', 75),
  ('a14', 's3', 'j3', 'applied', 'ArcGIS와 QGIS 모두 사용 가능합니다.', now() - interval '1674 minutes', now() - interval '114 minutes', 80),
  ('a15', 's2', 'j8', 'accepted', '산림기사 보유, 현장 근무 가능합니다.', now() - interval '7434 minutes', now() - interval '5874 minutes', 78),
  ('a16', 's4', 'j12', 'applied', '점군 처리와 현장 스캔 모두 경험해 보고 싶습니다.', now() - interval '234 minutes', now() - interval '114 minutes', 63);

insert into public.bookmarks ("id", "student_id", "job_id", "created_at") values
  ('b1', 's1', 'j3', now() - interval '1914 minutes'),
  ('b2', 's1', 'j8', now() - interval '1914 minutes'),
  ('b3', 's1', 'j22', now() - interval '1914 minutes'),
  ('b4', 's3', 'j16', now() - interval '1914 minutes');

commit;
