import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { useApp } from '../../store/AppContext'
import { createJobPost, updateJobPost, validateJobPost, type JobPostInput } from '../../services/operations'
import { addDays, WEEKDAYS } from '../../lib/date'
import { hourlyEquivalent, MIN_HOURLY_WAGE, PAY_TYPE_LABEL } from '../../lib/jobs'
import { toOptions } from '../../lib/lookup'
import { WORK_TYPES, type JobPost, type PayType, type Weekday, type WorkType } from '../../types'
import { Button, ButtonLink, ChipGroup, Field, MultiSelect, Toggle, cn } from '../../components/ui'

const FIELD_SAFETY_TEMPLATE = '산악 지형 이동이 많아 등산화·긴 옷 착용이 필요합니다. 기상 악화 시 일정이 조정될 수 있습니다.'

function defaultInput(regionId: string): JobPostInput {
  const now = new Date()
  return {
    categoryId: '',
    title: '',
    position: '',
    description: '',
    qualifications: '',
    regionId,
    locationDetail: '',
    workType: '현장 근무',
    startDate: addDays(now, 14),
    endDate: addDays(now, 44),
    workDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
    workStartTime: '09:00',
    workEndTime: '18:00',
    payType: 'daily',
    payAmount: 130000,
    headcount: 2,
    deadline: addDays(now, 7),
    majorIds: [],
    requiredSkillIds: [],
    preferredSkillIds: [],
    preferredCertificationIds: [],
    safetyTraining: true,
    safetyGear: true,
    safetyNotes: FIELD_SAFETY_TEMPLATE,
    transportSupport: false,
    lodgingSupport: false,
  }
}

function toInput(job: JobPost): JobPostInput {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, companyId, industryId, status, isSample, createdAt, updatedAt, ...input } = job
  return input
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="card space-y-5 p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div>
        <p className="font-bold text-slate-900">{title}</p>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      {children}
    </fieldset>
  )
}

export function JobFormPage() {
  const { id } = useParams()
  const { db, currentUser, companyProfile, mutate } = useApp()
  const navigate = useNavigate()
  const editing = id ? db.jobPosts.find((j) => j.id === id) : undefined
  const isEdit = !!id
  const [form, setForm] = useState<JobPostInput>(() => (editing ? toInput(editing) : defaultInput(companyProfile?.regionId ?? '')))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = <K extends keyof JobPostInput>(k: K, v: JobPostInput[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => {
      const key = k === 'workStartTime' || k === 'workEndTime' ? 'workTime' : (k as string)
      return e[key] ? { ...e, [key]: '' } : e
    })
  }

  const hourly = useMemo(() => {
    if (!form.payAmount || !form.workDays.length || form.workEndTime <= form.workStartTime) return null
    return Math.round(hourlyEquivalent({ ...form } as JobPost))
  }, [form])

  if (isEdit && (!editing || editing.companyId !== currentUser?.id)) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-lg font-bold text-slate-800">수정할 수 없는 공고입니다</p>
        <p className="mt-2 text-sm text-slate-500">본인 기업의 공고만 수정할 수 있습니다.</p>
        <ButtonLink to="/company" className="mt-6">
          대시보드로
        </ButtonLink>
      </div>
    )
  }

  const categories = db.jobCategories
    .filter((c) => c.industryId === (companyProfile?.industryId ?? 'forest'))
    .sort((a, b) => a.order - b.order)

  const onWorkTypeChange = (wt: WorkType) => {
    setForm((f) => {
      const next = { ...f, workType: wt }
      // 현장 근무로 바꾸면 안전 항목 기본값을 켭니다(사용자가 이미 입력했으면 유지).
      if (wt === '현장 근무' && !f.safetyNotes) next.safetyNotes = FIELD_SAFETY_TEMPLATE
      return next
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const input = { ...form, preferredSkillIds: form.preferredSkillIds.filter((s) => !form.requiredSkillIds.includes(s)) }
    const v = validateJobPost(input, isEdit ? 'edit' : 'create')
    setErrors(v)
    if (Object.keys(v).length > 0) {
      document.getElementById(`j-${Object.keys(v)[0]}`)?.focus()
      document.getElementById(`j-${Object.keys(v)[0]}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    if (isEdit && editing) {
      const ok = mutate((d) => ({ db: updateJobPost(d, currentUser!.id, editing.id, input), result: true }), '공고를 수정했습니다.')
      if (ok) navigate(`/jobs/${editing.id}`)
    } else {
      const job = mutate((d) => {
        const r = createJobPost(d, currentUser!.id, input)
        return { db: r.db, result: r.job }
      }, '공고가 등록되었습니다. 메인 화면과 전체 공고 목록에 바로 노출됩니다.')
      if (job) navigate(`/jobs/${job.id}`)
    }
  }

  const err = (k: string) => (errors[k] ? 'input-error' : '')

  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="text-2xl font-bold text-slate-900">{isEdit ? '채용 공고 수정' : '채용 공고 등록'}</h1>
      <p className="mt-1 text-sm text-slate-500">
        관련 전공·필요 기술·자격증을 입력하면 지원자와의 조건 적합도(매칭률)가 자동 계산됩니다. 입력하지 않은 항목은 매칭 평가에서 제외됩니다.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
        <Section title="기본 정보">
          <Field label="공고 제목" required error={errors.title} htmlFor="j-title">
            <input id="j-title" className={cn('input', err('title'))} value={form.title} maxLength={60} placeholder="예: 산림 현장조사 및 흉고직경 측정 보조" onChange={(e) => set('title', e.target.value)} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="직무 분야" required error={errors.categoryId} htmlFor="j-categoryId">
              <select id="j-categoryId" className={cn('input', err('categoryId'))} value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                <option value="">선택하세요</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="모집 직무" required error={errors.position} htmlFor="j-position">
              <input id="j-position" className={cn('input', err('position'))} value={form.position} maxLength={30} placeholder="예: 산림 현장조사원(보조)" onChange={(e) => set('position', e.target.value)} />
            </Field>
          </div>
          <Field label="상세 업무" required error={errors.description} htmlFor="j-description" hint="줄바꿈으로 업무를 구분하면 보기 좋게 표시됩니다.">
            <textarea id="j-description" rows={5} className={cn('input resize-y', err('description'))} value={form.description} maxLength={1500} placeholder={'• 표준지 내 입목 흉고직경 측정\n• 야장 작성 및 데이터 입력'} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field label="지원 자격" htmlFor="j-qualifications">
            <textarea id="j-qualifications" rows={2} className="input resize-y" value={form.qualifications} maxLength={500} placeholder="예: 산림 관련 학과 재학생" onChange={(e) => set('qualifications', e.target.value)} />
          </Field>
        </Section>

        <Section title="근무 조건">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="근무 지역 (시·도)" required error={errors.regionId} htmlFor="j-regionId">
              <select id="j-regionId" className={cn('input', err('regionId'))} value={form.regionId} onChange={(e) => set('regionId', e.target.value)}>
                <option value="">선택하세요</option>
                {db.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="상세 근무 장소" htmlFor="j-locationDetail">
              <input id="j-locationDetail" className="input" value={form.locationDetail} maxLength={60} placeholder="예: 강원특별자치도 춘천시 일원 사유림" onChange={(e) => set('locationDetail', e.target.value)} />
            </Field>
          </div>
          <Field label="근무 형태" required>
            <ChipGroup single options={WORK_TYPES.map((w) => ({ id: w, label: w }))} value={[form.workType]} onChange={(v) => v[0] && onWorkTypeChange(v[0] as WorkType)} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="근무 시작일" required error={errors.startDate} htmlFor="j-startDate">
              <input id="j-startDate" type="date" className={cn('input', err('startDate'))} value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
            </Field>
            <Field label="근무 종료일" required error={errors.endDate} htmlFor="j-endDate">
              <input id="j-endDate" type="date" className={cn('input', err('endDate'))} value={form.endDate} min={form.startDate} onChange={(e) => set('endDate', e.target.value)} />
            </Field>
          </div>
          <Field label="근무 요일" required error={errors.workDays} htmlFor="j-workDays">
            <div id="j-workDays" tabIndex={-1}>
              <ChipGroup<Weekday> options={WEEKDAYS.map((w) => ({ id: w.id, label: w.label }))} value={form.workDays} onChange={(v) => set('workDays', v)} />
            </div>
          </Field>
          <Field label="근무 시간" required error={errors.workTime} htmlFor="j-workTime">
            <div className="flex items-center gap-2">
              <input id="j-workTime" type="time" className={cn('input', err('workTime'))} value={form.workStartTime} onChange={(e) => set('workStartTime', e.target.value)} />
              <span className="text-slate-400">~</span>
              <input type="time" aria-label="근무 종료 시간" className={cn('input', err('workTime'))} value={form.workEndTime} onChange={(e) => set('workEndTime', e.target.value)} />
            </div>
          </Field>
          <div className="grid gap-5 sm:grid-cols-[160px_1fr_140px]">
            <Field label="급여 유형" required htmlFor="j-payType">
              <select id="j-payType" className="input" value={form.payType} onChange={(e) => set('payType', e.target.value as PayType)}>
                {(Object.keys(PAY_TYPE_LABEL) as PayType[]).map((p) => (
                  <option key={p} value={p}>
                    {PAY_TYPE_LABEL[p]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="급여 금액 (원)" required error={errors.payAmount} htmlFor="j-payAmount">
              <input
                id="j-payAmount"
                type="number"
                inputMode="numeric"
                min={0}
                step={100}
                className={cn('input', err('payAmount'))}
                value={form.payAmount || ''}
                onChange={(e) => set('payAmount', Number(e.target.value))}
              />
            </Field>
            <Field label="모집 인원" required error={errors.headcount} htmlFor="j-headcount">
              <input id="j-headcount" type="number" min={1} max={100} className={cn('input', err('headcount'))} value={form.headcount || ''} onChange={(e) => set('headcount', Number(e.target.value))} />
            </Field>
          </div>
          {hourly !== null && (
            <p className={cn('flex items-start gap-1.5 text-xs', hourly < MIN_HOURLY_WAGE ? 'text-red-600' : 'text-slate-500')}>
              {hourly < MIN_HOURLY_WAGE && <AlertTriangle className="mt-px size-3.5 shrink-0" />}
              시급 환산 약 {hourly.toLocaleString()}원
              {hourly < MIN_HOURLY_WAGE && ` — 최저임금(${MIN_HOURLY_WAGE.toLocaleString()}원)보다 낮을 수 있습니다. 급여 조건을 확인해 주세요.`}
            </p>
          )}
          <Field label="모집 마감일" required error={errors.deadline} htmlFor="j-deadline">
            <input id="j-deadline" type="date" className={cn('input sm:max-w-xs', err('deadline'))} value={form.deadline} max={form.endDate} onChange={(e) => set('deadline', e.target.value)} />
          </Field>
        </Section>

        <Section
          title="자격 및 우대 조건"
          description="매칭률 계산에 사용됩니다. 요구하지 않는 항목은 비워 두세요. 목록에 없는 항목은 직접 입력하고 Enter를 누르면 추가됩니다."
        >
          <Field label="관련 전공" error={errors.majorIds} hint="매칭 30점 · 같은 계열 전공은 부분 점수 · 직접 입력한 전공은 학생 전공 이름과 같을 때만 일치" htmlFor="j-majorIds">
            <MultiSelect id="j-majorIds" options={toOptions(db.majors)} value={form.majorIds} onChange={(v) => set('majorIds', v)} placeholder="전공 선택" allowCustom invalid={!!errors.majorIds} />
          </Field>
          <Field label="필수 기술" error={errors.requiredSkillIds} hint="매칭 30점 중 우대 기술보다 2배 가중 · 직접 입력한 기술은 공고에 표시되지만 점수에는 반영되지 않음" htmlFor="j-requiredSkillIds">
            <MultiSelect id="j-requiredSkillIds" options={toOptions(db.skills)} value={form.requiredSkillIds} onChange={(v) => set('requiredSkillIds', v)} placeholder="기술 선택" allowCustom invalid={!!errors.requiredSkillIds} />
          </Field>
          <Field label="우대 기술" error={errors.preferredSkillIds} htmlFor="j-preferredSkillIds">
            <MultiSelect
              id="j-preferredSkillIds"
              options={toOptions(db.skills).filter((s) => !form.requiredSkillIds.includes(s.id))}
              value={form.preferredSkillIds.filter((s) => !form.requiredSkillIds.includes(s))}
              onChange={(v) => set('preferredSkillIds', v)}
              placeholder="기술 선택"
              allowCustom
              invalid={!!errors.preferredSkillIds}
            />
          </Field>
          <Field label="우대 자격증" error={errors.preferredCertificationIds} hint="매칭 10점 · 하나 이상 보유 시 만점 · 직접 입력한 자격증은 학생 자격증 이름과 같을 때 보유로 인정" htmlFor="j-preferredCertificationIds">
            <MultiSelect
              id="j-preferredCertificationIds"
              options={db.certifications.map((c) => ({ id: c.id, label: c.name, group: c.issuer }))}
              value={form.preferredCertificationIds}
              onChange={(v) => set('preferredCertificationIds', v)}
              placeholder="자격증 선택"
              allowCustom
              invalid={!!errors.preferredCertificationIds}
            />
          </Field>
        </Section>

        <Section title="안전 및 근무 지원">
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="안전교육 실시" checked={form.safetyTraining} onChange={(v) => set('safetyTraining', v)} />
            <Toggle label="보호구 제공" checked={form.safetyGear} onChange={(v) => set('safetyGear', v)} />
            <Toggle label="교통편 지원" checked={form.transportSupport} onChange={(v) => set('transportSupport', v)} />
            <Toggle label="숙소 지원" checked={form.lodgingSupport} onChange={(v) => set('lodgingSupport', v)} />
          </div>
          <Field label="안전 관련 유의사항" htmlFor="j-safetyNotes">
            <textarea id="j-safetyNotes" rows={3} className="input resize-y" value={form.safetyNotes} maxLength={500} onChange={(e) => set('safetyNotes', e.target.value)} />
          </Field>
        </Section>

        <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          <Button variant="outline" size="lg" onClick={() => navigate(-1)}>
            취소
          </Button>
          <Button type="submit" size="lg">
            {isEdit ? '수정 완료' : '공고 등록'}
          </Button>
        </div>
      </form>
    </div>
  )
}
