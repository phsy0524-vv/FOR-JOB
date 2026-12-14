import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../store/AppContext'
import { Button, Modal } from '../ui'

const CONFIRM_WORD = '탈퇴'

/** 프로필 관리 화면 하단의 회원 탈퇴 영역 (확인 문구 입력 후 탈퇴) */
export function DeleteAccountSection() {
  const { mode, currentUser, deleteAccount, notify } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!currentUser) return null
  const isCompany = currentUser.role === 'company'

  const close = () => {
    if (busy) return
    setOpen(false)
    setConfirmText('')
    setError('')
  }

  const submit = async () => {
    if (confirmText.trim() !== CONFIRM_WORD) return
    setBusy(true)
    setError('')
    const err = await deleteAccount(() => {
      navigate('/', { replace: true })
      notify('회원 탈퇴가 완료되었습니다. 그동안 이용해 주셔서 감사합니다.', 'info')
    })
    if (err) {
      setBusy(false)
      setError(err)
    }
  }

  return (
    <section className="mt-10 rounded-xl border border-red-200 bg-red-50/40 p-5 sm:p-6" aria-labelledby="delete-account-title">
      <h2 id="delete-account-title" className="font-bold text-slate-900">
        회원 탈퇴
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        탈퇴하면 계정과 {isCompany ? '기업 정보, 등록한 공고와 받은 지원 내역' : '프로필, 지원 내역과 찜한 공고'}이 모두 삭제되며 되돌릴 수 없습니다.
      </p>
      <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>
        회원 탈퇴하기
      </Button>

      <Modal
        open={open}
        onClose={close}
        title="정말 탈퇴하시겠어요?"
        footer={
          <>
            <Button variant="outline" onClick={close} disabled={busy}>
              취소
            </Button>
            <Button variant="danger" onClick={() => void submit()} disabled={busy || confirmText.trim() !== CONFIRM_WORD}>
              {busy ? '처리 중…' : '탈퇴하기'}
            </Button>
          </>
        }
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>로그인 계정{mode === 'supabase' && `(${currentUser.email})`}이 삭제됩니다.</li>
          {isCompany ? (
            <>
              <li>기업 정보와 사업자 확인 정보가 삭제됩니다.</li>
              <li>등록한 모든 공고와 그 공고에 접수된 지원 내역이 삭제됩니다.</li>
            </>
          ) : (
            <>
              <li>프로필(전공·기술·자격증)이 삭제됩니다.</li>
              <li>지원 내역과 찜한 공고가 모두 삭제됩니다.</li>
            </>
          )}
          <li>삭제된 정보는 복구할 수 없습니다. 같은 이메일로 다시 가입할 수 있습니다.</li>
        </ul>
        <label htmlFor="delete-confirm" className="mt-5 block text-sm font-semibold text-slate-800">
          확인을 위해 <span className="text-error">{CONFIRM_WORD}</span>라고 입력해 주세요.
        </label>
        <input
          id="delete-confirm"
          className="input mt-2"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          autoComplete="off"
          disabled={busy}
        />
        {error && (
          <p role="alert" className="mt-3 text-sm text-error">
            {error}
          </p>
        )}
      </Modal>
    </section>
  )
}
