
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

// Public pages
const HomePage = lazy(() => import("./pages/HomePage.jsx"));
const EvaluationPage = lazy(() => import("./pages/EvaluationPage.jsx"));
const ToolsPage = lazy(() => import("./pages/ToolsPage.jsx"));
const LegalLibraryPage = lazy(() => import("./pages/LegalLibraryPage.jsx"));
const ContactPage = lazy(() => import("./pages/ContactPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage.jsx"));
const StudentSupportPage = lazy(() => import("./pages/StudentSupportPage.jsx"));
const QuietGardenPage = lazy(() => import("./pages/QuietGardenPage.jsx"));

// Authentication
const AuthPage = lazy(() => import("./pages/auth/AuthPage.jsx"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage.jsx"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage.jsx"));

// Account pages
const AccountPage = lazy(() => import("./pages/account/AccountPage.jsx"));
const DashboardPage = lazy(() => import("./pages/account/DashboardPage.jsx"));
const BookmarksPage = lazy(() => import("./pages/account/BookmarksPage.jsx"));
const TopicSubscriptionsPage = lazy(() => import("./pages/account/TopicSubscriptionsPage.jsx"));
const TemplatesPage = lazy(() => import("./pages/account/TemplatesPage.jsx"));

// Editorial and blog pages
const AuthorPage = lazy(() => import("./pages/AuthorPage.jsx"));
const EditorialListPage = lazy(() => import("./pages/EditorialListPage.jsx"));
const ContentPostPage = lazy(() => import("./pages/ContentPostPage.jsx"));
const BlogWritePage = lazy(() => import("./pages/BlogWritePage.jsx"));
const MyPostsPage = lazy(() => import("./pages/MyPostsPage.jsx"));

// Admin pages
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage.jsx"));
const DocumentsPage = lazy(() => import("./pages/admin/DocumentsPage.jsx"));
const SiteManagementPage = lazy(() => import("./pages/admin/SiteManagementPage.jsx"));
const ContentManagementPage = lazy(() => import("./pages/admin/ContentManagementPage.jsx"));
const BlogManagementPage = lazy(() => import("./pages/admin/BlogManagementPage.jsx"));
const NewsManagementPage = lazy(() => import("./pages/admin/NewsManagementPage.jsx"));
const StudentSupportManagementPage = lazy(() => import("./pages/admin/StudentSupportManagementPage.jsx"));
const UserManagementPage = lazy(() => import("./pages/admin/UserManagementPage.jsx"));
const LegalToolsManagementPage = lazy(() => import("./pages/admin/LegalToolsManagementPage.jsx"));
const ContactMessagesPage = lazy(() => import("./pages/admin/ContactMessagesPage.jsx"));

// 404 page
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

// Loading fallback
function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
        <p className="text-sm text-gray-500">Loading page...</p>
      </div>
    </div>
  );
}

// FastAPI serves the React entry point for these client-side routes.
export function RouteView() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />

        {/* Public pages */}
        <Route path="/home" element={<HomePage />} />
        <Route path="/evaluation" element={<EvaluationPage />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/library" element={<LegalLibraryPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />

        {/* Authentication */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Account */}
        <Route path="/account" element={<DashboardPage />} />
        <Route path="/account/profile" element={<AccountPage />} />
        <Route path="/account/bookmarks" element={<BookmarksPage />} />
        <Route path="/account/topics" element={<TopicSubscriptionsPage />} />
        <Route path="/account/templates" element={<TemplatesPage />} />

        {/* Editorial */}
        <Route path="/news" element={<EditorialListPage kind="news" />} />
        <Route path="/advertisements" element={<EditorialListPage kind="advertisement" />} />
        <Route path="/blog" element={<EditorialListPage kind="blog" />} />
        <Route path="/blog/write" element={<BlogWritePage />} />
        <Route path="/blog/mine" element={<MyPostsPage />} />
        <Route path="/blog/:slug" element={<ContentPostPage kind="blog" />} />
        <Route path="/content/:kind/:slug" element={<ContentPostPage />} />
        <Route path="/authors/:username" element={<AuthorPage />} />

        {/* Student support */}
        <Route path="/student-support" element={<StudentSupportPage />} />
        <Route path="/student-support/quiet-garden" element={<QuietGardenPage />} />

        {/* Admin authentication */}
        <Route path="/admin/login" element={<AuthPage adminOnly />} />

        {/* Admin dashboard */}
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
        <Route path="/admin/legal-tools" element={<LegalToolsManagementPage />} />
        <Route path="/admin/contact-messages" element={<ContactMessagesPage />} />
        <Route path="/admin/documents" element={<DocumentsPage />} />
        <Route path="/admin/site-content" element={<SiteManagementPage />} />
        <Route path="/admin/content" element={<ContentManagementPage />} />
        <Route path="/admin/blog" element={<BlogManagementPage />} />
        <Route path="/admin/news" element={<NewsManagementPage />} />
        <Route path="/admin/student-support" element={<StudentSupportManagementPage />} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
