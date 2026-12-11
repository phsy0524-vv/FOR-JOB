import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from './AppContext'
import { toggleBookmark } from '../services/operations'

/** 관심 공고 저장 토글. 대학생 계정이 아니면 안내 후 계정 전환 화면으로 이동합니다. */
export function useBookmark() {
  const { db, currentUser, mutate, notify } = useApp()
  const navigate = useNavigate()
  const isStudent = currentUser?.role === 'student'

  const isSaved = useCallback(
    (jobId: string) => isStudent && db.bookmarks.some((b) => b.studentId === currentUser!.id && b.jobId === jobId),
    [db.bookmarks, currentUser, isStudent],
  )

  const toggle = useCallback(
    (jobId: string) => {
      if (!currentUser) {
        notify('관심 공고 저장은 대학생 계정으로 로그인 후 이용할 수 있습니다.', 'info')
        navigate('/login')
        return
      }
      if (!isStudent) {
        notify('관심 공고 저장은 대학생 계정에서 이용할 수 있습니다.', 'info')
        return
      }
      const saved = mutate((d) => {
        const r = toggleBookmark(d, currentUser.id, jobId)
        return { db: r.db, result: r.saved }
      })
      if (saved !== null) notify(saved ? '관심 공고에 저장했습니다.' : '관심 공고에서 삭제했습니다.', saved ? 'success' : 'info')
    },
    [currentUser, isStudent, mutate, navigate, notify],
  )

  return { isSaved, toggle, canBookmark: isStudent || !currentUser }
}
