import type {
  Application,
  ApplicationStatus,
  Bookmark,
  CompanyProfile,
  JobPost,
  StudentProfile,
  User,
  Weekday,
} from '../types'
import { addDays } from '../lib/date'

/**
 * 시연용 가상 데이터.
 * 모든 기업명·인물·학교·공고는 실제와 무관한 가상 데이터이며 실제 모집 공고가 아닙니다.
 * 날짜는 데이터를 처음 생성한 시점(now)을 기준으로 계산해 시연 시 마감일이 유효하도록 합니다.
 */

const WEEKDAYS_ONLY: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri']
const MON_SAT: Weekday[] = [...WEEKDAYS_ONLY, 'sat']
const WEEKEND: Weekday[] = ['sat', 'sun']
const ALL: Weekday[] = [...MON_SAT, 'sun']

const FIELD_SAFETY =
  '산악 지형 도보 이동이 많아 등산화·긴 옷 착용이 필요합니다. 진드기 기피제와 응급키트를 제공하며, 우천·폭염 등 기상 악화 시 일정이 조정됩니다.'
const OFFICE_SAFETY = '사무 환경 근무로 별도 보호구는 필요하지 않습니다. 장시간 모니터 작업 시 정기 휴식을 보장합니다.'

interface CompanySeed {
  id: string
  companyName: string
  companyType: CompanyProfile['companyType']
  regionId: string
  address: string
  managerName: string
  intro: string
  businessCategoryIds: string[]
}

const companySeeds: CompanySeed[] = [
  { id: 'c1', companyName: '숲결포레스트랩', companyType: '스타트업', regionId: 'gangwon', address: '강원특별자치도 춘천시', managerName: '김도윤', intro: '현장 산림조사와 데이터 분석을 결합해 산주와 지자체에 산림 정보 서비스를 제공하는 산림 데이터 스타트업입니다.', businessCategoryIds: ['field-survey', 'data-analysis', 'lidar'] },
  { id: 'c2', companyName: '그린캐노피공간정보', companyType: '민간기업', regionId: 'daejeon', address: '대전광역시 유성구', managerName: '이수진', intro: '임상도·산림 공간정보 DB 구축과 GIS 컨설팅을 수행하는 공간정보 전문 기업입니다.', businessCategoryIds: ['gis', 'drone'] },
  { id: 'c3', companyName: '산들임업기술', companyType: '민간기업', regionId: 'gyeongbuk', address: '경상북도 안동시', managerName: '박정훈', intro: '산림경영계획 수립, 산림자원조사, 숲가꾸기 설계를 수행하는 산림 엔지니어링 기업입니다.', businessCategoryIds: ['management-plan', 'resource-survey', 'restoration'] },
  { id: 'c4', companyName: '솔바람생태연구소', companyType: '연구기관', regionId: 'jeonnam', address: '전라남도 순천시', managerName: '최유나', intro: '남부 지역 산림생태계와 희귀식물 자생지를 장기 모니터링하는 민간 생태 연구기관입니다.', businessCategoryIds: ['ecology', 'research'] },
  { id: 'c5', companyName: '하늘숲드론', companyType: '스타트업', regionId: 'chungbuk', address: '충청북도 청주시', managerName: '정민재', intro: '드론 항공촬영과 정사영상·3D 모델 제작으로 산림 모니터링을 지원합니다.', businessCategoryIds: ['drone', 'lidar'] },
  { id: 'c6', companyName: '나무결산림경영컨설팅', companyType: '민간기업', regionId: 'gyeonggi', address: '경기도 양평군', managerName: '한지혜', intro: '사유림 산주를 위한 산림경영계획 작성과 산림사업 행정 대행을 수행합니다.', businessCategoryIds: ['management-plan', 'admin-support'] },
  { id: 'c7', companyName: '초록마루환경교육협동조합', companyType: '사회적기업', regionId: 'seoul', address: '서울특별시 은평구', managerName: '오세영', intro: '도시숲과 유아숲을 기반으로 숲 체험·환경교육 프로그램을 운영하는 협동조합입니다.', businessCategoryIds: ['education'] },
  { id: 'c8', companyName: '리프포인트라이다', companyType: '스타트업', regionId: 'sejong', address: '세종특별자치시 나성동', managerName: '윤태호', intro: '항공·지상 LiDAR 점군으로 수고·수관·임목축적을 산출하는 3D 산림 분석 스타트업입니다.', businessCategoryIds: ['lidar', 'data-analysis'] },
  { id: 'c9', companyName: '한빛숲조림사업단', companyType: '협회·단체', regionId: 'gyeongnam', address: '경상남도 진주시', managerName: '강현우', intro: '산불피해지 복원 조림과 도시숲 조성 사업을 수행하는 비영리 사업단입니다.', businessCategoryIds: ['restoration'] },
  { id: 'c10', companyName: '포레아데이터연구원', companyType: '연구기관', regionId: 'gangwon', address: '강원특별자치도 강릉시', managerName: '서다은', intro: '위성·항공 영상과 현장 데이터를 활용한 산림 변화 분석 연구를 수행합니다.', businessCategoryIds: ['research', 'data-analysis'] },
]

interface StudentSeed {
  id: string
  name: string
  university: string
  majorIds: string[]
  grade: number
  certificationIds: string[]
  skillIds: string[]
  preferredRegionIds: string[]
  availableDays: Weekday[]
  interestCategoryIds: string[]
  intro: string
}

const studentSeeds: StudentSeed[] = [
  { id: 's1', name: '이서연', university: '한빛대학교', majorIds: ['forest-resources'], grade: 3, certificationIds: ['driver-license'], skillIds: ['dbh', 'height', 'species-id', 'qgis', 'excel'], preferredRegionIds: ['gangwon', 'gyeonggi'], availableDays: WEEKDAYS_ONLY, interestCategoryIds: ['field-survey', 'gis', 'data-analysis'], intro: '산림자원학 3학년입니다. 학과 실습으로 표준지 조사와 매목조사를 경험했고, QGIS로 조사구 지도를 만들어 본 적이 있습니다.' },
  { id: 's2', name: '박준호', university: '푸른대학교', majorIds: ['forest-management'], grade: 4, certificationIds: ['forest-engineer', 'driver-license'], skillIds: ['mgmt-plan', 'arcgis', 'report-writing', 'excel', 'dbh'], preferredRegionIds: ['gangwon', 'gyeongbuk', 'gyeonggi'], availableDays: MON_SAT, interestCategoryIds: ['management-plan', 'resource-survey'], intro: '산림기사를 취득했고 산림경영계획 실무에 관심이 많습니다. 졸업 전 실제 경영계획서 작성 과정을 경험하고 싶습니다.' },
  { id: 's3', name: '최민지', university: '솔내대학교', majorIds: ['geoinformatics'], grade: 3, certificationIds: ['drone-license'], skillIds: ['arcgis', 'qgis', 'drone-pilot', 'photogrammetry', 'python'], preferredRegionIds: ['daejeon', 'sejong', 'chungbuk'], availableDays: ['tue', 'wed', 'thu', 'fri', 'sat'], interestCategoryIds: ['gis', 'drone'], intro: '드론 조종 자격을 보유한 공간정보공학 전공생입니다. 정사영상 제작과 GIS 분석을 좋아합니다.' },
  { id: 's4', name: '정우진', university: '가람대학교', majorIds: ['forest-env', 'data-science'], grade: 4, certificationIds: ['adsp'], skillIds: ['python', 'r', 'statistics', 'lidar-processing', 'cloudcompare'], preferredRegionIds: ['sejong', 'daejeon', 'gangwon'], availableDays: ['mon', 'wed', 'fri'], interestCategoryIds: ['lidar', 'data-analysis', 'research'], intro: '산림환경과학과 데이터사이언스를 복수전공하고 있습니다. LiDAR 점군으로 개체목 탐지 프로젝트를 진행했습니다.' },
  { id: 's5', name: '한예린', university: '누리대학교', majorIds: ['ecology'], grade: 2, certificationIds: [], skillIds: ['vegetation', 'plant-id', 'species-id', 'photography'], preferredRegionIds: ['jeonnam', 'gyeongnam'], availableDays: ['mon', 'sat', 'sun'], interestCategoryIds: ['ecology', 'research'], intro: '식물 동정 동아리에서 활동 중인 생태학 전공생입니다. 현장 생태조사 경험을 쌓고 싶습니다.' },
  { id: 's6', name: '윤도현', university: '한빛대학교', majorIds: ['forest-landscape'], grade: 3, certificationIds: ['computer-1'], skillIds: ['cad', 'qgis', 'planting', 'report-writing'], preferredRegionIds: ['gyeonggi', 'seoul'], availableDays: WEEKDAYS_ONLY, interestCategoryIds: ['restoration', 'gis'], intro: '조경 설계와 도시숲 조성에 관심이 있는 산림조경학 전공생입니다.' },
  { id: 's7', name: '강지수', university: '푸른대학교', majorIds: ['env-education'], grade: 2, certificationIds: ['forest-interpreter'], skillIds: ['interpretation', 'photography'], preferredRegionIds: ['seoul', 'gyeonggi'], availableDays: WEEKEND, interestCategoryIds: ['education'], intro: '숲해설가 과정을 수료했습니다. 아이들과 함께하는 숲 체험 프로그램 운영에 관심이 많습니다.' },
  { id: 's8', name: '오태민', university: '솔내대학교', majorIds: ['forest-resources'], grade: 1, certificationIds: ['driver-license'], skillIds: ['gps', 'excel'], preferredRegionIds: ['gangwon'], availableDays: ALL, interestCategoryIds: ['field-survey', 'restoration'], intro: '산림자원학 1학년입니다. 체력에 자신 있고 현장 경험을 빨리 쌓고 싶습니다.' },
  { id: 's9', name: '임하은', university: '가람대학교', majorIds: ['biology'], grade: 4, certificationIds: ['eco-restoration'], skillIds: ['vegetation', 'plant-id', 'statistics', 'r'], preferredRegionIds: ['jeonnam', 'gwangju', 'jeonbuk'], availableDays: ['wed', 'thu', 'fri', 'sat'], interestCategoryIds: ['ecology', 'research'], intro: '자연생태복원기사를 취득한 생명과학 전공생입니다. 식생 데이터 통계 분석이 가능합니다.' },
  { id: 's10', name: '서지훈', university: '누리대학교', majorIds: ['computer-science'], grade: 3, certificationIds: ['adsp'], skillIds: ['python', 'statistics', 'excel', 'remote-sensing'], preferredRegionIds: ['seoul', 'gyeonggi', 'sejong'], availableDays: ['mon', 'wed', 'fri'], interestCategoryIds: ['data-analysis'], intro: '위성영상 딥러닝에 관심 있는 컴퓨터공학 전공생입니다. 원격 근무 가능한 데이터 업무를 찾고 있습니다.' },
  { id: 's11', name: '문채원', university: '한빛대학교', majorIds: ['public-admin', 'forest-management'], grade: 4, certificationIds: ['computer-1'], skillIds: ['report-writing', 'excel'], preferredRegionIds: ['gyeonggi', 'seoul', 'gangwon'], availableDays: WEEKDAYS_ONLY, interestCategoryIds: ['admin-support', 'management-plan'], intro: '행정학과 산림경영학을 복수전공하고 있으며 산림 공공기관 취업을 준비 중입니다.' },
  { id: 's12', name: '배성민', university: '푸른대학교', majorIds: ['forest-env'], grade: 3, certificationIds: ['forest-craftsman', 'driver-license'], skillIds: ['planting', 'dbh', 'gps', 'species-id'], preferredRegionIds: ['gyeongnam', 'gyeongbuk', 'jeonnam'], availableDays: MON_SAT, interestCategoryIds: ['restoration', 'resource-survey'], intro: '산림기능사를 보유하고 있으며 조림·숲가꾸기 현장 실습 경험이 있습니다.' },
]

type JobSeed = Omit<
  JobPost,
  'industryId' | 'isSample' | 'createdAt' | 'updatedAt' | 'status' | 'startDate' | 'endDate' | 'deadline'
> & {
  /** 오늘 기준 근무 시작일(일) */
  start: number
  end: number
  deadlineIn: number
  createdAgo: number
  status?: JobPost['status']
}

const fieldBase = {
  safetyTraining: true,
  safetyGear: true,
  safetyNotes: FIELD_SAFETY,
  transportSupport: false,
  lodgingSupport: false,
  requiredSkillIds: [] as string[],
  preferredSkillIds: [] as string[],
  preferredCertificationIds: [] as string[],
}
const officeBase = { ...fieldBase, safetyTraining: false, safetyGear: false, safetyNotes: OFFICE_SAFETY }

const jobSeeds: JobSeed[] = [
  { ...fieldBase, id: 'j1', companyId: 'c1', categoryId: 'field-survey', title: '산림 현장조사 및 흉고직경 측정 보조', position: '산림 현장조사원(보조)', description: '• 표준지 내 입목의 흉고직경(DBH)·수고 측정\n• 수종 기록 및 야장 작성\n• GPS를 이용한 조사구 위치 기록\n• 조사 결과 엑셀 입력', qualifications: '산림 관련 학과 재학생, 산악 지형 도보 이동 가능자', regionId: 'gangwon', locationDetail: '강원특별자치도 춘천시 일원 사유림', workType: '현장 근무', start: 14, end: 45, workDays: WEEKDAYS_ONLY, workStartTime: '08:30', workEndTime: '17:30', payType: 'daily', payAmount: 130000, headcount: 4, deadlineIn: 10, createdAgo: 2, majorIds: ['forest-resources', 'forest-management', 'forest-env'], requiredSkillIds: ['dbh', 'height'], preferredSkillIds: ['species-id', 'gps'], preferredCertificationIds: ['forest-craftsman', 'forest-industrial', 'driver-license'], transportSupport: true },
  { ...officeBase, id: 'j2', companyId: 'c8', categoryId: 'lidar', title: 'UAV LiDAR 점군 데이터 전처리 보조', position: 'LiDAR 데이터 처리 보조', description: '• UAV LiDAR 점군 노이즈 제거 및 지면점 분류\n• CloudCompare를 이용한 구역별 클리핑\n• 처리 결과 품질 점검표 작성', qualifications: '점군 데이터 처리 경험자 또는 관련 수업 이수자', regionId: 'sejong', locationDetail: '세종특별자치시 나성동 사무실 (일부 재택)', workType: '혼합 근무', start: 7, end: 90, workDays: ['mon', 'wed', 'fri'], workStartTime: '10:00', workEndTime: '17:00', payType: 'hourly', payAmount: 13500, headcount: 2, deadlineIn: 5, createdAgo: 1, majorIds: ['forest-env', 'geoinformatics', 'data-science'], requiredSkillIds: ['lidar-processing'], preferredSkillIds: ['cloudcompare', 'python'], preferredCertificationIds: ['survey-engineer'] },
  { ...officeBase, id: 'j3', companyId: 'c2', categoryId: 'gis', title: 'ArcGIS 기반 산림 공간정보 구축', position: 'GIS 데이터 구축 보조', description: '• 임상도·산림기능구분도 레이어 편집\n• 속성 테이블 정비 및 위상 오류 검수\n• 지자체 납품용 도면 출력 보조', qualifications: 'ArcGIS 기본 편집 가능자', regionId: 'daejeon', locationDetail: '대전광역시 유성구 본사', workType: '사무 근무', start: 10, end: 70, workDays: WEEKDAYS_ONLY, workStartTime: '09:00', workEndTime: '18:00', payType: 'monthly', payAmount: 2300000, headcount: 2, deadlineIn: 12, createdAgo: 4, majorIds: ['geoinformatics', 'geography', 'forest-resources'], requiredSkillIds: ['arcgis'], preferredSkillIds: ['qgis', 'remote-sensing'], preferredCertificationIds: ['survey-engineer'] },
  { ...officeBase, id: 'j4', companyId: 'c6', categoryId: 'management-plan', title: '산림경영계획서 작성 업무 보조', position: '산림경영계획 보조', description: '• 사유림 산림경영계획서 초안 작성 보조\n• 임반·소반별 사업량 집계\n• 도면 및 첨부 서류 정리', qualifications: '산림경영학 수업 이수자, 한글(HWP) 문서 작성 가능자', regionId: 'gyeonggi', locationDetail: '경기도 양평군 사무소', workType: '사무 근무', start: 7, end: 60, workDays: WEEKDAYS_ONLY, workStartTime: '09:00', workEndTime: '18:00', payType: 'hourly', payAmount: 12000, headcount: 1, deadlineIn: 3, createdAgo: 9, majorIds: ['forest-management', 'forest-resources'], requiredSkillIds: ['report-writing'], preferredSkillIds: ['mgmt-plan', 'arcgis', 'excel'], preferredCertificationIds: ['forest-engineer', 'forest-industrial'] },
  { ...fieldBase, id: 'j5', companyId: 'c4', categoryId: 'ecology', title: '산림생태 및 식생 모니터링 조사원', position: '식생조사원', description: '• 방형구 설치 및 식생 피도 조사\n• 출현 식물 동정 및 표본 사진 촬영\n• 조사표 정리 및 데이터 입력', qualifications: '식물 동정 기초 지식 보유자', regionId: 'jeonnam', locationDetail: '전라남도 순천시·광양시 일원 산림', workType: '현장 근무', start: 20, end: 50, workDays: ['tue', 'wed', 'thu', 'fri', 'sat'], workStartTime: '08:00', workEndTime: '17:00', payType: 'daily', payAmount: 140000, headcount: 3, deadlineIn: 15, createdAgo: 3, majorIds: ['ecology', 'biology', 'forest-env'], requiredSkillIds: ['vegetation', 'plant-id'], preferredSkillIds: ['species-id', 'photography'], preferredCertificationIds: ['eco-restoration'], lodgingSupport: true },
  { ...fieldBase, id: 'j6', companyId: 'c5', categoryId: 'drone', title: '드론 항공영상 촬영 보조', position: '드론 촬영 보조', description: '• 촬영 전 비행구역 점검 및 GCP 설치\n• 드론 자동비행 촬영 보조\n• 촬영 데이터 백업 및 메타데이터 정리', qualifications: '드론 조종 경험자 (자격 보유 시 우대)', regionId: 'chungbuk', locationDetail: '충청북도 청주시·보은군 산림 일원', workType: '현장 근무', start: 5, end: 35, workDays: ['fri', 'sat'], workStartTime: '09:00', workEndTime: '17:00', payType: 'daily', payAmount: 120000, headcount: 2, deadlineIn: 2, createdAgo: 6, majorIds: ['geoinformatics', 'forest-resources'], requiredSkillIds: ['drone-pilot'], preferredSkillIds: ['photogrammetry'], preferredCertificationIds: ['drone-license'], transportSupport: true },
  { ...officeBase, id: 'j7', companyId: 'c10', categoryId: 'research', title: '산림 연구과제 데이터 정리 보조', position: '연구보조원', description: '• 연구과제 현장조사 원자료 정리\n• 엑셀 데이터 정제 및 코드북 작성\n• 간단한 기술통계 산출 보조', qualifications: '엑셀 활용 가능자', regionId: 'gangwon', locationDetail: '강원특별자치도 강릉시 연구원 (주 1회 출근, 나머지 재택)', workType: '혼합 근무', start: 3, end: 120, workDays: ['mon', 'wed', 'thu'], workStartTime: '13:00', workEndTime: '18:00', payType: 'hourly', payAmount: 11500, headcount: 2, deadlineIn: 20, createdAgo: 5, majorIds: ['forest-env', 'data-science', 'forest-resources'], requiredSkillIds: ['excel'], preferredSkillIds: ['python', 'r', 'statistics'], preferredCertificationIds: ['adsp', 'computer-1'] },
  { ...fieldBase, id: 'j8', companyId: 'c3', categoryId: 'resource-survey', title: '국가산림자원조사 방식 표준지 조사원', position: '산림자원조사원', description: '• 표준지 중심점 탐색 및 경계 설정\n• 매목조사(흉고직경·수고·수종)\n• 하층식생 및 임분 특성 기록', qualifications: '산림 관련 학과 재학생, 장기간 현장 근무 가능자', regionId: 'gyeongbuk', locationDetail: '경상북도 안동시·영주시 일원', workType: '현장 근무', start: 12, end: 72, workDays: WEEKDAYS_ONLY, workStartTime: '08:00', workEndTime: '17:00', payType: 'daily', payAmount: 135000, headcount: 5, deadlineIn: 8, createdAgo: 7, majorIds: ['forest-resources', 'forest-management', 'forest-env'], requiredSkillIds: ['plot-survey', 'dbh', 'species-id'], preferredSkillIds: ['gps', 'height'], preferredCertificationIds: ['forest-engineer', 'forest-industrial', 'forest-craftsman'], transportSupport: true, lodgingSupport: true },
  { ...fieldBase, id: 'j9', companyId: 'c9', categoryId: 'restoration', title: '산불피해지 복원 조림 현장 보조', position: '조림 현장 보조', description: '• 묘목 운반 및 식재 작업 보조\n• 식재 본수 기록 및 사진 촬영\n• 작업 구역 안전 표지 설치', qualifications: '체력적으로 현장 작업 가능자', regionId: 'gyeongbuk', locationDetail: '경상북도 동해안 산불피해지', workType: '현장 근무', start: 25, end: 40, workDays: MON_SAT, workStartTime: '08:00', workEndTime: '16:00', payType: 'daily', payAmount: 125000, headcount: 8, deadlineIn: 18, createdAgo: 2, majorIds: ['forest-resources', 'forest-env', 'landscape'], requiredSkillIds: ['planting'], preferredSkillIds: ['species-id'], preferredCertificationIds: ['forest-craftsman'], transportSupport: true, lodgingSupport: true },
  { ...fieldBase, id: 'j10', companyId: 'c7', categoryId: 'education', title: '주말 숲 체험 프로그램 운영 보조', position: '숲체험 진행 보조', description: '• 가족 단위 숲 체험 프로그램 진행 보조\n• 참가자 안전 관리 및 교구 준비\n• 활동 사진 기록', qualifications: '아이들과의 활동을 좋아하는 분', regionId: 'seoul', locationDetail: '서울특별시 은평구 도시숲', workType: '현장 근무', start: 10, end: 80, workDays: WEEKEND, workStartTime: '10:00', workEndTime: '16:00', payType: 'hourly', payAmount: 12500, headcount: 4, deadlineIn: 9, createdAgo: 8, majorIds: ['env-education', 'forest-landscape', 'forest-resources'], preferredSkillIds: ['interpretation'], preferredCertificationIds: ['forest-interpreter'], safetyNotes: '참가자 안전 교육을 사전에 실시합니다. 운동화 착용이 필요합니다.' },
  { ...officeBase, id: 'j11', companyId: 'c2', categoryId: 'gis', title: 'QGIS 임상도 편집 및 속성 입력', position: 'GIS 편집 보조(재택)', description: '• QGIS 기반 임상도 폴리곤 편집\n• 속성값 입력 및 검수\n• 주간 작업 보고', qualifications: 'QGIS 사용 가능자, 개인 PC 보유자', regionId: 'daejeon', locationDetail: '재택 근무 (온라인 업무 협의)', workType: '원격 근무', start: 5, end: 40, workDays: WEEKDAYS_ONLY, workStartTime: '10:00', workEndTime: '16:00', payType: 'project', payAmount: 1500000, headcount: 1, deadlineIn: 6, createdAgo: 3, majorIds: ['geoinformatics', 'geography'], requiredSkillIds: ['qgis'], preferredSkillIds: ['arcgis'] },
  { ...fieldBase, id: 'j12', companyId: 'c8', categoryId: 'lidar', title: '지상 LiDAR 스캔 현장 보조', position: 'LiDAR 현장 스캔 보조', description: '• 지상 레이저 스캐너 이동 및 설치 보조\n• 타깃 설치 및 스캔 위치 기록\n• 비교 검증용 매목조사', qualifications: '현장 장비 운반 가능자', regionId: 'gangwon', locationDetail: '강원특별자치도 홍천군 시험림', workType: '현장 근무', start: 14, end: 28, workDays: ['mon', 'tue', 'wed', 'thu'], workStartTime: '09:00', workEndTime: '17:00', payType: 'daily', payAmount: 140000, headcount: 2, deadlineIn: 4, createdAgo: 1, majorIds: ['forest-resources', 'geoinformatics', 'forest-env'], preferredSkillIds: ['lidar-processing', 'gps', 'dbh'], preferredCertificationIds: ['driver-license'], transportSupport: true },
  { ...officeBase, id: 'j13', companyId: 'c1', categoryId: 'data-analysis', title: '산림 조사 데이터 입력 및 시각화', position: '데이터 정리 보조', description: '• 현장 야장 데이터 엑셀 입력\n• 임분별 통계표 및 그래프 작성\n• 간단한 대시보드 자료 정리', qualifications: '엑셀 함수·피벗 활용 가능자', regionId: 'gangwon', locationDetail: '강원특별자치도 춘천시 사무실 (일부 재택)', workType: '혼합 근무', start: 7, end: 60, workDays: ['tue', 'thu'], workStartTime: '10:00', workEndTime: '17:00', payType: 'hourly', payAmount: 12000, headcount: 1, deadlineIn: 11, createdAgo: 10, majorIds: ['forest-resources', 'data-science'], requiredSkillIds: ['excel'], preferredSkillIds: ['python', 'statistics'], preferredCertificationIds: ['computer-1'] },
  { ...officeBase, id: 'j14', companyId: 'c6', categoryId: 'admin-support', title: '산림사업 행정 서류 정리 사무보조', position: '사무보조', description: '• 산림사업 신청 서류 접수 및 정리\n• 보조금 집행 증빙 자료 스캔·분류\n• 전화 응대 보조', qualifications: '문서 작성 및 엑셀 기본 활용 가능자', regionId: 'gyeonggi', locationDetail: '경기도 양평군 사무소', workType: '사무 근무', start: 3, end: 90, workDays: WEEKDAYS_ONLY, workStartTime: '09:00', workEndTime: '15:00', payType: 'hourly', payAmount: 11000, headcount: 1, deadlineIn: 7, createdAgo: 12, majorIds: ['public-admin', 'forest-management'], requiredSkillIds: ['report-writing', 'excel'], preferredCertificationIds: ['computer-1'] },
  { ...fieldBase, id: 'j15', companyId: 'c4', categoryId: 'research', title: '희귀식물 자생지 모니터링 연구보조', position: '연구보조원(현장)', description: '• 희귀식물 개체수 조사 및 위치 기록\n• 자생지 환경 요인 측정\n• 조사 데이터 정리 및 R 분석 보조', qualifications: '식물 분류학 수업 이수자', regionId: 'jeonnam', locationDetail: '전라남도 구례군 일원', workType: '현장 근무', start: 30, end: 60, workDays: ['wed', 'thu', 'fri'], workStartTime: '08:30', workEndTime: '17:00', payType: 'daily', payAmount: 130000, headcount: 2, deadlineIn: 25, createdAgo: 1, majorIds: ['biology', 'ecology', 'forest-env'], requiredSkillIds: ['plant-id'], preferredSkillIds: ['vegetation', 'r'], preferredCertificationIds: ['eco-restoration'], lodgingSupport: true },
  { ...officeBase, id: 'j16', companyId: 'c5', categoryId: 'drone', title: '드론 정사영상 제작 후처리 보조', position: '영상 후처리 보조', description: '• Pix4D/Metashape 정합 및 정사영상 생성\n• GCP 보정 및 품질 점검\n• GIS 레이어 변환', qualifications: '사진측량 소프트웨어 사용 경험자', regionId: 'chungbuk', locationDetail: '충청북도 청주시 사무실', workType: '사무 근무', start: 7, end: 50, workDays: WEEKDAYS_ONLY, workStartTime: '10:00', workEndTime: '18:00', payType: 'hourly', payAmount: 13000, headcount: 1, deadlineIn: 14, createdAgo: 4, majorIds: ['geoinformatics', 'geography'], requiredSkillIds: ['photogrammetry'], preferredSkillIds: ['arcgis', 'qgis'], preferredCertificationIds: ['drone-license'] },
  { ...fieldBase, id: 'j17', companyId: 'c3', categoryId: 'management-plan', title: '산림경영계획 현지조사 보조 (방학 단기)', position: '현지조사 보조', description: '• 경영계획 대상지 임분 현황 조사\n• 소반 구획 확인 및 사진 기록\n• 조사표 작성', qualifications: '방학 중 3주 이상 근무 가능자', regionId: 'gyeongbuk', locationDetail: '경상북도 영주시·봉화군', workType: '현장 근무', start: 40, end: 60, workDays: WEEKDAYS_ONLY, workStartTime: '08:00', workEndTime: '17:00', payType: 'daily', payAmount: 130000, headcount: 3, deadlineIn: 30, createdAgo: 0, majorIds: ['forest-management', 'forest-resources'], requiredSkillIds: ['dbh'], preferredSkillIds: ['mgmt-plan', 'gps'], preferredCertificationIds: ['forest-industrial', 'driver-license'], lodgingSupport: true },
  { ...officeBase, id: 'j18', companyId: 'c10', categoryId: 'data-analysis', title: '위성영상 기반 산림변화 분석 보조', position: '원격탐사 분석 보조', description: '• 위성영상 전처리(구름 마스킹 등)\n• 식생지수 시계열 산출 Python 스크립트 실행\n• 변화 탐지 결과 지도화', qualifications: 'Python 기초 활용 가능자', regionId: 'gangwon', locationDetail: '재택 근무 (주 1회 온라인 미팅)', workType: '원격 근무', start: 10, end: 100, workDays: ['mon', 'wed', 'fri'], workStartTime: '10:00', workEndTime: '16:00', payType: 'hourly', payAmount: 14000, headcount: 1, deadlineIn: 16, createdAgo: 2, majorIds: ['geoinformatics', 'data-science', 'forest-env'], requiredSkillIds: ['python', 'remote-sensing'], preferredSkillIds: ['qgis', 'statistics'], preferredCertificationIds: ['adsp'] },
  { ...fieldBase, id: 'j19', companyId: 'c9', categoryId: 'restoration', title: '도시숲 조성지 식재 관리 보조', position: '식재 관리 보조', description: '• 도시숲 조성지 수목 식재 보조\n• 활착 상태 점검 및 관수 기록\n• 작업일지 작성', qualifications: '조경·산림 관련 학과 재학생', regionId: 'gyeongnam', locationDetail: '경상남도 창원시 도시숲 조성지', workType: '현장 근무', start: 8, end: 38, workDays: ['mon', 'tue', 'wed'], workStartTime: '09:00', workEndTime: '16:00', payType: 'daily', payAmount: 120000, headcount: 4, deadlineIn: 1, createdAgo: 11, majorIds: ['landscape', 'forest-landscape', 'horticulture'], requiredSkillIds: ['planting'], preferredSkillIds: ['species-id'], preferredCertificationIds: ['landscape-engineer', 'forest-craftsman'] },
  { ...fieldBase, id: 'j20', companyId: 'c7', categoryId: 'education', title: '유아 숲교육 보조 강사', position: '유아숲 보조강사', description: '• 유아숲체험원 프로그램 보조 진행\n• 유아 안전 관리\n• 교육 활동 기록', qualifications: '숲해설 또는 유아교육 관련 경험자', regionId: 'gyeonggi', locationDetail: '경기도 고양시 유아숲체험원', workType: '현장 근무', start: 5, end: 75, workDays: ['tue', 'thu'], workStartTime: '09:30', workEndTime: '13:30', payType: 'hourly', payAmount: 13000, headcount: 2, deadlineIn: 13, createdAgo: 5, majorIds: ['env-education', 'forest-landscape'], requiredSkillIds: ['interpretation'], preferredCertificationIds: ['forest-interpreter'], safetyNotes: '아동 안전교육 이수 후 투입됩니다. 활동복과 장갑을 제공합니다.' },
  { ...officeBase, id: 'j21', companyId: 'c2', categoryId: 'gis', title: '산림 공간정보 DB 검수 아르바이트', position: 'DB 검수 보조', description: '• 산림 공간 DB 속성 오류 검수\n• 검수 결과 리포트 작성', qualifications: 'GIS 기초 수업 이수자', regionId: 'daejeon', locationDetail: '대전광역시 유성구 본사', workType: '사무 근무', start: -10, end: 20, workDays: WEEKDAYS_ONLY, workStartTime: '09:00', workEndTime: '18:00', payType: 'hourly', payAmount: 11500, headcount: 2, deadlineIn: -2, createdAgo: 25, majorIds: ['geoinformatics', 'geography'], requiredSkillIds: ['arcgis'], status: 'closed' },
  { ...officeBase, id: 'j22', companyId: 'c1', categoryId: 'data-analysis', title: '산림 탄소흡수량 산정 보조', position: '탄소흡수량 산정 보조', description: '• 임분 조사 자료 기반 탄소흡수량 계산\n• 수종별 계수 적용 및 엑셀 산출표 작성\n• 결과 보고서 표·그림 정리', qualifications: '산림측정학 수업 이수자', regionId: 'gangwon', locationDetail: '강원특별자치도 춘천시 사무실', workType: '혼합 근무', start: 15, end: 80, workDays: ['mon', 'tue', 'wed'], workStartTime: '10:00', workEndTime: '17:00', payType: 'hourly', payAmount: 12500, headcount: 2, deadlineIn: 21, createdAgo: 0, majorIds: ['forest-resources', 'forest-env', 'forest-management'], requiredSkillIds: ['excel', 'dbh'], preferredSkillIds: ['statistics', 'r'], preferredCertificationIds: ['forest-engineer'] },
]

const applicationSeeds: {
  id: string
  studentId: string
  jobId: string
  status: ApplicationStatus
  daysAgo: number
  message: string
}[] = [
  { id: 'a1', studentId: 's1', jobId: 'j1', status: 'reviewing', daysAgo: 1, message: '학과 실습으로 매목조사를 해 봤습니다. 성실하게 참여하겠습니다.' },
  { id: 'a2', studentId: 's2', jobId: 'j4', status: 'applied', daysAgo: 2, message: '산림기사 취득 후 경영계획 실무를 배우고 싶습니다.' },
  { id: 'a3', studentId: 's3', jobId: 'j6', status: 'accepted', daysAgo: 4, message: '무인멀티콥터 자격을 보유하고 있습니다.' },
  { id: 'a4', studentId: 's4', jobId: 'j2', status: 'reviewing', daysAgo: 1, message: 'LiDAR 개체목 탐지 프로젝트 경험이 있습니다.' },
  { id: 'a5', studentId: 's5', jobId: 'j5', status: 'applied', daysAgo: 2, message: '식물 동정 동아리에서 2년간 활동했습니다.' },
  { id: 'a6', studentId: 's8', jobId: 'j1', status: 'applied', daysAgo: 0, message: '체력에 자신 있습니다. 열심히 배우겠습니다.' },
  { id: 'a7', studentId: 's12', jobId: 'j8', status: 'reviewing', daysAgo: 3, message: '산림기능사 보유, 숲가꾸기 실습 경험이 있습니다.' },
  { id: 'a8', studentId: 's9', jobId: 'j15', status: 'applied', daysAgo: 0, message: '자연생태복원기사를 보유하고 있습니다.' },
  { id: 'a9', studentId: 's10', jobId: 'j18', status: 'rejected', daysAgo: 2, message: '위성영상 분석 프로젝트 경험이 있습니다.' },
  { id: 'a10', studentId: 's7', jobId: 'j10', status: 'accepted', daysAgo: 5, message: '숲해설가 과정을 수료했습니다.' },
  { id: 'a11', studentId: 's6', jobId: 'j19', status: 'applied', daysAgo: 6, message: '도시숲 조성에 관심이 많습니다.' },
  { id: 'a12', studentId: 's11', jobId: 'j14', status: 'reviewing', daysAgo: 4, message: '행정 서류 작성에 자신 있습니다.' },
  { id: 'a13', studentId: 's1', jobId: 'j13', status: 'rejected', daysAgo: 6, message: '엑셀 데이터 정리를 자주 해 왔습니다.' },
  { id: 'a14', studentId: 's3', jobId: 'j3', status: 'applied', daysAgo: 1, message: 'ArcGIS와 QGIS 모두 사용 가능합니다.' },
  { id: 'a15', studentId: 's2', jobId: 'j8', status: 'accepted', daysAgo: 5, message: '산림기사 보유, 현장 근무 가능합니다.' },
  { id: 'a16', studentId: 's4', jobId: 'j12', status: 'applied', daysAgo: 0, message: '점군 처리와 현장 스캔 모두 경험해 보고 싶습니다.' },
]

const bookmarkSeeds = [
  { studentId: 's1', jobId: 'j3' },
  { studentId: 's1', jobId: 'j8' },
  { studentId: 's1', jobId: 'j22' },
  { studentId: 's3', jobId: 'j16' },
]

function isoDaysAgo(now: Date, days: number, hour = 10): string {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hour, 0, 0).toISOString()
}

export interface SampleData {
  users: User[]
  studentProfiles: StudentProfile[]
  companyProfiles: CompanyProfile[]
  jobPosts: JobPost[]
  applications: Omit<Application, 'matchScoreAtApply'>[]
  bookmarks: Bookmark[]
}

export function buildSampleData(now: Date): SampleData {
  const created = isoDaysAgo(now, 30)
  const users: User[] = [
    ...companySeeds.map((c) => ({
      id: c.id,
      role: 'company' as const,
      displayName: c.companyName,
      email: `${c.id}@demo.forjob.local`,
      isSample: true,
      createdAt: created,
    })),
    ...studentSeeds.map((s) => ({
      id: s.id,
      role: 'student' as const,
      displayName: s.name,
      email: `${s.id}@demo.forjob.local`,
      isSample: true,
      createdAt: created,
    })),
  ]

  const companyProfiles: CompanyProfile[] = companySeeds.map(({ id, ...rest }) => ({
    userId: id,
    industryId: 'forest',
    ...rest,
    updatedAt: created,
  }))

  const studentProfiles: StudentProfile[] = studentSeeds.map(({ id, ...rest }) => ({
    userId: id,
    ...rest,
    availableFrom: null,
    availableUntil: null,
    updatedAt: created,
  }))

  const jobPosts: JobPost[] = jobSeeds.map(({ start, end, deadlineIn, createdAgo, status, ...rest }) => ({
    ...rest,
    industryId: 'forest',
    startDate: addDays(now, start),
    endDate: addDays(now, end),
    deadline: addDays(now, deadlineIn),
    status: status ?? 'open',
    isSample: true,
    createdAt: isoDaysAgo(now, createdAgo, 9 + (Number(rest.id.slice(1)) % 8)),
    updatedAt: isoDaysAgo(now, createdAgo),
  }))

  const applications = applicationSeeds.map(({ daysAgo, ...a }) => ({
    ...a,
    createdAt: isoDaysAgo(now, daysAgo, 14),
    updatedAt: isoDaysAgo(now, Math.max(0, daysAgo - 1), 16),
  }))

  const bookmarks: Bookmark[] = bookmarkSeeds.map((b, i) => ({
    id: `b${i + 1}`,
    ...b,
    createdAt: isoDaysAgo(now, 1),
  }))

  return { users, studentProfiles, companyProfiles, jobPosts, applications, bookmarks }
}
