import { Navigate, Route, Routes } from 'react-router-dom';
import { HOME, useAuth } from './context/AuthContext';
import AdminLayout from './layouts/AdminLayout';
import LecturerLayout from './layouts/LecturerLayout';
import StudentLayout from './layouts/StudentLayout';
import ProtectedRoute, { FullPageLoader } from './routes/ProtectedRoute';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import NotificationsPage from './pages/shared/NotificationsPage';
import ProfilePage from './pages/shared/ProfilePage';
import SubjectNotesPage from './pages/shared/SubjectNotesPage';
import PdfReaderPage from './pages/shared/PdfReaderPage';
import AssistantPage from './pages/shared/AssistantPage';
import PapersPage from './pages/shared/PapersPage';
import SearchPage from './pages/shared/SearchPage';

import StudentDashboard from './pages/student/DashboardPage';
import BranchesPage from './pages/student/BranchesPage';
import YearSemesterPage from './pages/student/YearSemesterPage';
import SubjectListingPage from './pages/student/SubjectListingPage';
import MaterialsPage from './pages/student/MaterialsPage';
import BookmarksPage from './pages/student/BookmarksPage';
import RecentPage from './pages/student/RecentPage';

import LecturerDashboard from './pages/lecturer/DashboardPage';
import LecturerSubjectsPage from './pages/lecturer/SubjectsPage';

import AdminDashboard from './pages/admin/DashboardPage';
import AdminStudents from './pages/admin/StudentsPage';
import AdminLecturers from './pages/admin/LecturersPage';
import AdminBranches from './pages/admin/BranchesPage';
import AdminYears from './pages/admin/YearsPage';
import AdminSemesters from './pages/admin/SemestersPage';
import AdminSubjects from './pages/admin/SubjectsPage';
import AdminUnits from './pages/admin/UnitsPage';
import AdminNotes from './pages/admin/NotesPage';
import AdminUpload from './pages/admin/UploadPage';
import AdminPapers from './pages/admin/PapersPage';
import AdminNotifications from './pages/admin/NotificationsPage';
import AdminAnalytics from './pages/admin/AnalyticsPage';
import AdminSettings from './pages/admin/SettingsPage';

function RootRedirect() {
  const { user, booting } = useAuth();
  if (booting) return <FullPageLoader />;
  return <Navigate to={user ? HOME[user.role] : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage portal="student" />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/admin/login" element={<LoginPage portal="admin" />} />

      <Route element={<ProtectedRoute role="student" />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="branches" element={<BranchesPage />} />
          <Route path="branches/:branchId" element={<YearSemesterPage />} />
          <Route path="subjects" element={<SubjectListingPage />} />
          <Route path="subjects/:id" element={<SubjectNotesPage />} />
          <Route path="upload" element={<AdminUpload />} />
          <Route path="materials" element={<MaterialsPage />} />
          <Route path="notes/:id" element={<PdfReaderPage />} />
          <Route path="papers" element={<PapersPage />} />
          <Route path="papers/:id/view" element={<PdfReaderPage kind="paper" />} />
          <Route path="bookmarks" element={<BookmarksPage />} />
          <Route path="recent" element={<RecentPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="search" element={<SearchPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="lecturer" />}>
        <Route path="/lecturer" element={<LecturerLayout />}>
          <Route index element={<LecturerDashboard />} />
          <Route path="subjects" element={<LecturerSubjectsPage />} />
          <Route path="upload" element={<AdminUpload />} />
          <Route path="subjects/:id" element={<SubjectNotesPage />} />
          <Route path="notes/:id" element={<PdfReaderPage />} />
          <Route path="papers" element={<PapersPage />} />
          <Route path="papers/:id/view" element={<PdfReaderPage kind="paper" />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="search" element={<SearchPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="lecturers" element={<AdminLecturers />} />
          <Route path="branches" element={<AdminBranches />} />
          <Route path="years" element={<AdminYears />} />
          <Route path="semesters" element={<AdminSemesters />} />
          <Route path="subjects" element={<AdminSubjects />} />
          <Route path="units" element={<AdminUnits />} />
          <Route path="notes" element={<AdminNotes />} />
          <Route path="notes/:id" element={<PdfReaderPage />} />
          <Route path="upload" element={<AdminUpload />} />
          <Route path="papers" element={<AdminPapers />} />
          <Route path="papers/:id/view" element={<PdfReaderPage kind="paper" />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
