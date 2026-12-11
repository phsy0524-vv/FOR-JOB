/**
 * 서비스명·로고·문구 설정.
 * 서비스명을 바꿀 때는 이 파일과 index.html의 <title>만 수정하면 됩니다.
 */
export const BRAND = {
  name: 'FOR:JOB',
  subName: '전공알바 · MAJOR JOB',
  tagline: '전공을 실무 경험으로 연결하다',
  heroTitle: '전공을 경험으로, 경험을 커리어로.',
  heroDescription:
    '산림 분야의 전문 지식이 필요한 기업과 실무 경험을 원하는 대학생을 연결합니다.',
  /** 베타 서비스 대상 산업 (industries 데이터의 id) */
  betaIndustryId: 'forest',
  betaNotice: "베타 서비스 · '가상 데이터' 표시가 있는 기업·공고는 시연용 샘플입니다.",
  contestNotice: '창업아이디어 공모전 시연용 MVP · 모든 기업·공고·인물 정보는 가상 데이터입니다.',
} as const
