import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import { Layout, RequireRole } from './components/layout/Layout'
import { HomePage } from './pages/HomePage'
import { JobsPage } from './pages/JobsPage'
import { JobDetailPage } from './pages/JobDetailPage'
import { LoginPage, SignupPage } from './pages/AuthPages'
import { BusinessPage, NotFoundPage, RecommendPage } from './pages/InfoPages'
import { StudentMyPage, StudentProfilePage } from './pages/student/StudentPages'
import { ApplicantsPage, CompanyDashboardPage, CompanyProfilePage } from './pages/company/CompanyPages'
import { JobFormPage } from './pages/company/JobFormPage'
import { StartRedirect } from './pages/EmailAuthPages'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="jobs" element={<JobsPage />} />
            <Route path="jobs/:id" element={<JobDetailPage />} />
            <Route path="recommend" element={<RecommendPage />} />
            <Route path="business" element={<BusinessPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignupPage />} />
            <Route path="start" element={<StartRedirect />} />

            <Route path="me" element={<RequireRole role="student"><StudentMyPage /></RequireRole>} />
            <Route path="me/profile" element={<RequireRole role="student"><StudentProfilePage /></RequireRole>} />

            <Route path="company" element={<RequireRole role="company"><CompanyDashboardPage /></RequireRole>} />
            <Route path="company/profile" element={<RequireRole role="company"><CompanyProfilePage /></RequireRole>} />
            <Route path="company/applicants" element={<RequireRole role="company"><ApplicantsPage /></RequireRole>} />
            <Route path="company/jobs/new" element={<RequireRole role="company"><JobFormPage key="new" /></RequireRole>} />
            <Route path="company/jobs/:id/edit" element={<RequireRole role="company"><JobFormPage /></RequireRole>} />
            <Route path="company/jobs/:id/applicants" element={<RequireRole role="company"><ApplicantsPage /></RequireRole>} />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
