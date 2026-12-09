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

// FastAPI serves the React entry point for these client-side routes.
export function RouteView() {
  return <Routes>
    <Route path="/" element={<Navigate to="/home" replace/>}/>
    <Route path="/home" element={<HomePage/>}/>
    <Route path="/evaluation" element={<EvaluationPage/>}/>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/register" element={<RegisterPage/>}/>
    <Route path="/account" element={<AccountPage/>}/>
    <Route path="/admin/login" element={<AuthPage adminOnly/>}/>
    <Route path="/admin" element={<AdminDashboardPage/>}/>
    <Route path="/admin/documents" element={<DocumentsPage/>}/>
    <Route path="*" element={<NotFoundPage/>}/>
  </Routes>;
}
