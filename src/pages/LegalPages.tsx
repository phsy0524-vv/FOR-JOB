import type { ReactNode } from 'react'
import { BRAND } from '../config/brand'

/**
 * 베타용 이용약관·개인정보 처리방침 초안.
 * 정식 서비스 전에는 반드시 전문가 검토를 거친 문서로 교체해야 합니다.
 */

function LegalLayout({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="container-page max-w-3xl py-10">
      <p className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">베타 초안 · 정식 출시 전 개정 예정</p>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">시행일 {updated}</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </div>
    </div>
  )
}

export function TermsPage() {
  return (
    <LegalLayout title={`${BRAND.name} 이용약관`} updated="2026-12-14">
      <section>
        <h2>제1조 (목적)</h2>
        <p>
          이 약관은 {BRAND.name}(이하 “서비스”)가 제공하는 대학생 전공 특화 아르바이트 매칭 서비스의 이용 조건과 절차, 이용자와 서비스의 권리·의무를
          정합니다.
        </p>
      </section>
      <section>
        <h2>제2조 (회원가입)</h2>
        <ul>
          <li>회원은 대학생 회원과 기업 회원으로 구분하며, 가입 후 회원 유형은 변경할 수 없습니다.</li>
          <li>회원가입은 이메일 인증을 완료한 때에 성립합니다.</li>
          <li>타인의 정보를 도용하거나 허위 정보를 입력한 경우 이용이 제한될 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제3조 (서비스의 성격)</h2>
        <ul>
          <li>서비스는 대학생과 기업을 연결하는 정보 제공 플랫폼이며, 근로계약의 당사자가 아닙니다.</li>
          <li>매칭 점수는 입력 정보를 바탕으로 한 참고 지표이며, 채용 결과를 보장하지 않습니다.</li>
          <li>현재 베타 서비스로 운영되며 기능과 데이터가 예고 없이 변경되거나 초기화될 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제4조 (기업 회원의 의무)</h2>
        <ul>
          <li>공고에는 최저임금 이상의 급여와 실제 근무 조건을 정확히 기재해야 합니다.</li>
          <li>지원자의 개인정보는 채용 목적으로만 사용하고, 목적 달성 후 지체 없이 파기해야 합니다.</li>
          <li>사업자등록번호는 형식 검증만 이루어지며, 허위 기재 시 이용이 제한될 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2>제5조 (회원 탈퇴)</h2>
        <p>회원은 언제든지 탈퇴를 요청할 수 있으며, 서비스는 관련 법령에 따라 처리합니다.</p>
      </section>
    </LegalLayout>
  )
}

export function PrivacyPage() {
  const rows = [
    ['대학생 회원', '이름, 이메일, 비밀번호(암호화 저장)', '학교·전공·학년·지역·기술·자격증·소개 등 프로필 정보'],
    ['기업 회원', '기업명, 사업자등록번호, 담당자 이름, 이메일, 비밀번호(암호화 저장)', '기업 소개, 지역, 공고 정보'],
  ]
  return (
    <LegalLayout title="개인정보 수집·이용 안내" updated="2026-12-14">
      <section>
        <h2>1. 수집 항목</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-2">구분</th>
                <th className="border border-slate-200 p-2">필수</th>
                <th className="border border-slate-200 p-2">선택(이용 중 입력)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]}>
                  {r.map((c) => (
                    <td key={c} className="border border-slate-200 p-2 align-top">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>2. 이용 목적</h2>
        <ul>
          <li>회원 식별, 이메일 인증, 비밀번호 재설정 등 계정 관리</li>
          <li>공고 추천·매칭 점수 계산, 지원 및 지원자 관리</li>
          <li>(선택 동의 시) 채용 소식·이벤트 안내 메일 발송</li>
        </ul>
      </section>
      <section>
        <h2>3. 보유 기간</h2>
        <p>회원 탈퇴 시까지 보유하며, 관계 법령에서 보존을 요구하는 경우 해당 기간 동안 보관합니다.</p>
      </section>
      <section>
        <h2>4. 제3자 제공</h2>
        <p>대학생 회원이 공고에 지원하면, 해당 공고를 등록한 기업 회원에게 지원자 프로필이 제공됩니다. 그 외에는 동의 없이 제공하지 않습니다.</p>
      </section>
      <section>
        <h2>5. 처리 위탁</h2>
        <ul>
          <li>Supabase Inc. — 회원 인증 및 데이터 저장</li>
          <li>Vercel Inc. — 웹사이트 호스팅</li>
          <li>Google LLC(Gmail) — 인증·안내 메일 발송</li>
        </ul>
      </section>
      <section>
        <h2>6. 동의 거부 권리</h2>
        <p>필수 항목 동의를 거부할 수 있으나, 이 경우 회원가입이 제한됩니다. 선택 항목은 동의하지 않아도 서비스를 이용할 수 있습니다.</p>
      </section>
    </LegalLayout>
  )
}
