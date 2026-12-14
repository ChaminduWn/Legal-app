import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import EvaluationPage from "./pages/EvaluationPage.jsx";
import AuthPage from "./pages/auth/AuthPage.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import AccountPage from "./pages/account/AccountPage.jsx";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage.jsx";
import DocumentsPage from "./pages/admin/DocumentsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";
import SiteManagementPage from "./pages/admin/SiteManagementPage.jsx";
import AuthorPage from "./pages/AuthorPage.jsx";
import EditorialListPage from "./pages/EditorialListPage.jsx";
import ContentPostPage from "./pages/ContentPostPage.jsx";
import BlogWritePage from "./pages/BlogWritePage.jsx";
import MyPostsPage from "./pages/MyPostsPage.jsx";
import StudentSupportPage from "./pages/StudentSupportPage.jsx";
import ContentManagementPage from "./pages/admin/ContentManagementPage.jsx";
import BlogManagementPage from "./pages/admin/BlogManagementPage.jsx";
import NewsManagementPage from "./pages/admin/NewsManagementPage.jsx";
import StudentSupportManagementPage from "./pages/admin/StudentSupportManagementPage.jsx";
import UserManagementPage from "./pages/admin/UserManagementPage.jsx";

// FastAPI serves the React entry point for these client-side routes.
export function RouteView() {
  return <Routes>
    <Route path="/" element={<Navigate to="/home" replace/>}/>
    <Route path="/home" element={<HomePage/>}/>
    <Route path="/evaluation" element={<EvaluationPage/>}/>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/register" element={<RegisterPage/>}/>
    <Route path="/account" element={<AccountPage/>}/>
    <Route path="/notifications" element={<NotificationsPage/>}/>
    <Route path="/contact" element={<ContactPage/>}/>
    <Route path="/news" element={<EditorialListPage kind="news"/>}/>
    <Route path="/advertisements" element={<EditorialListPage kind="advertisement"/>}/>
    <Route path="/student-support" element={<StudentSupportPage/>}/>
    <Route path="/blog" element={<EditorialListPage kind="blog"/>}/>
    <Route path="/blog/write" element={<BlogWritePage/>}/>
    <Route path="/blog/mine" element={<MyPostsPage/>}/>
    <Route path="/blog/:slug" element={<ContentPostPage kind="blog"/>}/>
    <Route path="/content/:kind/:slug" element={<ContentPostPage/>}/>
    <Route path="/authors/:username" element={<AuthorPage/>}/>
    <Route path="/admin/login" element={<AuthPage adminOnly/>}/>
    <Route path="/admin" element={<AdminDashboardPage/>}/>
    <Route path="/admin/users" element={<UserManagementPage/>}/>
    <Route path="/admin/documents" element={<DocumentsPage/>}/>
    <Route path="/admin/site-content" element={<SiteManagementPage/>}/>
    <Route path="/admin/content" element={<ContentManagementPage/>}/>
    <Route path="/admin/blog" element={<BlogManagementPage/>}/>
    <Route path="/admin/news" element={<NewsManagementPage/>}/>
    <Route path="/admin/student-support" element={<StudentSupportManagementPage/>}/>
    <Route path="*" element={<NotFoundPage/>}/>
  </Routes>;
}
