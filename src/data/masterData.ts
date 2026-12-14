import type { Certification, Industry, JobCategory, Major, Region, Skill } from '../types'

/**
 * 기준 정보. 새 산업을 추가할 때는 industries에 항목을 넣고
 * jobCategories / majors / skills / certifications에 해당 industryId를 연결하면 됩니다.
 */

export const industries: Industry[] = [
  { id: 'forest', name: '산림·환경', description: '산림조사, 공간정보, 생태, 산림경영 등', active: true, order: 1 },
  { id: 'agriculture', name: '농업·식품', description: '스마트팜, 작물 재배, 농업 데이터', active: false, order: 2 },
  { id: 'environment', name: '환경·에너지', description: '환경영향평가, 수질·대기 측정', active: false, order: 3 },
  { id: 'civil', name: '토목·건축', description: '측량, 설계 보조, 현장 관리', active: false, order: 4 },
  { id: 'it', name: 'IT·데이터', description: '개발, 데이터 라벨링, 분석', active: false, order: 5 },
]

export const jobCategories: JobCategory[] = [
  { id: 'field-survey', industryId: 'forest', name: '산림 현장조사', description: '표준지 설정, 흉고직경·수고 측정, 조림·복원 현장 보조', icon: 'TreePine', order: 1 },
  { id: 'resource-survey', industryId: 'forest', name: '산림 자원조사', description: '국가산림자원조사·경영계획 현지조사 등 임분·수종 조사', icon: 'ClipboardList', order: 2 },
  { id: 'research', industryId: 'forest', name: '산림 연구보조', description: '연구과제 실험·조사·자료 정리', icon: 'FlaskConical', order: 3 },
  { id: 'gis', industryId: 'forest', name: '산림 GIS‧공간정보', description: 'ArcGIS/QGIS 도면·공간DB 구축, LiDAR 점군 처리', icon: 'Map', order: 4 },
  { id: 'drone', industryId: 'forest', name: '드론‧항공영상', description: 'UAV 촬영 및 정사영상 제작 보조', icon: 'Plane', order: 5 },
  { id: 'forest-road', industryId: 'forest', name: '임도 측량‧조사', description: '임도 노선 측량, 시설 현황·피해 조사 보조', icon: 'Route', order: 6 },
  { id: 'ecology', industryId: 'forest', name: '산림 생태‧식생조사', description: '식물상·식생 모니터링, 생태 조사', icon: 'Leaf', order: 7 },
  { id: 'data-analysis', industryId: 'forest', name: '산림데이터 분석', description: '조사 데이터 정리, 통계, 시각화', icon: 'BarChart3', order: 8 },
  { id: 'admin-support', industryId: 'forest', name: '행정‧사무보조', description: '사업 서류, 행정 지원, 자료 입력', icon: 'Briefcase', order: 9 },
  { id: 'education', industryId: 'forest', name: '산림교육‧체험', description: '숲 체험 프로그램 운영 보조', icon: 'GraduationCap', order: 10 },
]

/** 2026-12 개편으로 없어진 직무 → 합쳐진 직무 (supabase/migrations/0004_job_categories_v2.sql과 같은 규칙) */
export const RETIRED_CATEGORY_MAP: Record<string, string> = {
  'management-plan': 'resource-survey',
  lidar: 'gis',
  restoration: 'field-survey',
}

const F = ['forest']

export const majors: Major[] = [
  { id: 'forest-resources', name: '산림자원학', group: '산림·조경계열', industryIds: F },
  { id: 'forest-management', name: '산림경영학', group: '산림·조경계열', industryIds: F },
  { id: 'forest-env', name: '산림환경과학', group: '산림·조경계열', industryIds: F },
  { id: 'forest-landscape', name: '산림조경학', group: '산림·조경계열', industryIds: F },
  { id: 'landscape', name: '조경학', group: '산림·조경계열', industryIds: F },
  { id: 'wood-science', name: '목재·종이과학', group: '산림·조경계열', industryIds: F },
  { id: 'ecology', name: '생태학', group: '환경·생태계열', industryIds: [...F, 'environment'] },
  { id: 'biology', name: '생명과학', group: '환경·생태계열', industryIds: [...F, 'environment'] },
  { id: 'env-eng', name: '환경공학', group: '환경·생태계열', industryIds: [...F, 'environment'] },
  { id: 'geography', name: '지리학', group: '공간정보계열', industryIds: [...F, 'civil'] },
  { id: 'geoinformatics', name: '공간정보공학', group: '공간정보계열', industryIds: [...F, 'civil', 'it'] },
  { id: 'civil-eng', name: '토목공학', group: '공학계열', industryIds: ['civil'] },
  { id: 'computer-science', name: '컴퓨터공학', group: 'IT·데이터계열', industryIds: ['it', ...F] },
  { id: 'data-science', name: '데이터사이언스', group: 'IT·데이터계열', industryIds: ['it', ...F] },
  { id: 'agronomy', name: '농학', group: '농업·생명계열', industryIds: ['agriculture'] },
  { id: 'horticulture', name: '원예학', group: '농업·생명계열', industryIds: ['agriculture', ...F] },
  { id: 'env-education', name: '환경교육', group: '교육계열', industryIds: [...F, 'environment'] },
  { id: 'public-admin', name: '행정학', group: '인문·사회계열', industryIds: F },
]

export const skills: Skill[] = [
  { id: 'dbh', name: '흉고직경 측정', group: '현장조사', industryIds: F },
  { id: 'height', name: '수고 측정', group: '현장조사', industryIds: F },
  { id: 'species-id', name: '수종 식별', group: '현장조사', industryIds: F },
  { id: 'plot-survey', name: '표준지 설정', group: '현장조사', industryIds: F },
  { id: 'vegetation', name: '식생조사(방형구)', group: '생태조사', industryIds: F },
  { id: 'plant-id', name: '식물 동정', group: '생태조사', industryIds: F },
  { id: 'gps', name: 'GPS 측위', group: '현장조사', industryIds: [...F, 'civil'] },
  { id: 'arcgis', name: 'ArcGIS', group: 'GIS', industryIds: [...F, 'civil'] },
  { id: 'qgis', name: 'QGIS', group: 'GIS', industryIds: [...F, 'civil'] },
  { id: 'remote-sensing', name: '원격탐사', group: 'GIS', industryIds: F },
  { id: 'drone-pilot', name: '드론 조종', group: '드론·영상', industryIds: [...F, 'civil'] },
  { id: 'photogrammetry', name: '정사영상 제작(Pix4D·Metashape)', group: '드론·영상', industryIds: [...F, 'civil'] },
  { id: 'lidar-processing', name: 'LiDAR 점군 처리', group: 'LiDAR', industryIds: [...F, 'civil'] },
  { id: 'cloudcompare', name: 'CloudCompare', group: 'LiDAR', industryIds: [...F, 'civil'] },
  { id: 'python', name: 'Python', group: '데이터', industryIds: [...F, 'it'] },
  { id: 'r', name: 'R', group: '데이터', industryIds: [...F, 'it'] },
  { id: 'excel', name: 'Excel 데이터 정리', group: '데이터', industryIds: F },
  { id: 'statistics', name: '통계분석', group: '데이터', industryIds: [...F, 'it'] },
  { id: 'report-writing', name: '보고서 작성(HWP)', group: '사무', industryIds: F },
  { id: 'cad', name: 'AutoCAD', group: '설계', industryIds: [...F, 'civil'] },
  { id: 'mgmt-plan', name: '산림경영계획 작성', group: '산림경영', industryIds: F },
  { id: 'planting', name: '묘목 식재', group: '조림·복원', industryIds: F },
  { id: 'interpretation', name: '숲해설·프로그램 진행', group: '교육', industryIds: F },
  { id: 'photography', name: '현장 사진 촬영', group: '사무', industryIds: F },
]

export const certifications: Certification[] = [
  { id: 'forest-engineer', name: '산림기사', issuer: '한국산업인력공단', industryIds: F },
  { id: 'forest-industrial', name: '산림산업기사', issuer: '한국산업인력공단', industryIds: F },
  { id: 'forest-craftsman', name: '산림기능사', issuer: '한국산업인력공단', industryIds: F },
  { id: 'seedling-engineer', name: '임업종묘기사', issuer: '한국산업인력공단', industryIds: F },
  { id: 'landscape-engineer', name: '조경기사', issuer: '한국산업인력공단', industryIds: F },
  { id: 'eco-restoration', name: '자연생태복원기사', issuer: '한국산업인력공단', industryIds: [...F, 'environment'] },
  { id: 'survey-engineer', name: '측량및지형공간정보기사', issuer: '한국산업인력공단', industryIds: [...F, 'civil'] },
  { id: 'drone-license', name: '초경량비행장치 조종자(무인멀티콥터)', issuer: '한국교통안전공단', industryIds: [...F, 'civil'] },
  { id: 'forest-interpreter', name: '숲해설가', issuer: '산림청 지정 교육기관', industryIds: F },
  { id: 'adsp', name: '데이터분석 준전문가(ADsP)', issuer: '한국데이터산업진흥원', industryIds: [...F, 'it'] },
  { id: 'computer-1', name: '컴퓨터활용능력 1급', issuer: '대한상공회의소', industryIds: F },
  { id: 'driver-license', name: '운전면허(1·2종 보통)', issuer: '도로교통공단', industryIds: F },
]

export const regions: Region[] = [
  { id: 'seoul', name: '서울특별시', shortName: '서울' },
  { id: 'busan', name: '부산광역시', shortName: '부산' },
  { id: 'daegu', name: '대구광역시', shortName: '대구' },
  { id: 'incheon', name: '인천광역시', shortName: '인천' },
  { id: 'gwangju', name: '광주광역시', shortName: '광주' },
  { id: 'daejeon', name: '대전광역시', shortName: '대전' },
  { id: 'ulsan', name: '울산광역시', shortName: '울산' },
  { id: 'sejong', name: '세종특별자치시', shortName: '세종' },
  { id: 'gyeonggi', name: '경기도', shortName: '경기' },
  { id: 'gangwon', name: '강원특별자치도', shortName: '강원' },
  { id: 'chungbuk', name: '충청북도', shortName: '충북' },
  { id: 'chungnam', name: '충청남도', shortName: '충남' },
  { id: 'jeonbuk', name: '전북특별자치도', shortName: '전북' },
  { id: 'jeonnam', name: '전라남도', shortName: '전남' },
  { id: 'gyeongbuk', name: '경상북도', shortName: '경북' },
  { id: 'gyeongnam', name: '경상남도', shortName: '경남' },
  { id: 'jeju', name: '제주특별자치도', shortName: '제주' },
]
