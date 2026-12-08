import HomePage from "./pages/HomePage.jsx";
import EvaluationPage from "./pages/EvaluationPage.jsx";
import AuthPage from "./pages/auth/AuthPage.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import AccountPage from "./pages/account/AccountPage.jsx";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage.jsx";
import DocumentsPage from "./pages/admin/DocumentsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Explicit URL-to-page map; FastAPI serves the React entry point for these paths.
const routes = {
  "/home": <HomePage/>,
  "/evaluation": <EvaluationPage/>,
  "/login": <LoginPage/>,
  "/register": <RegisterPage/>,
  "/account": <AccountPage/>,
  "/admin/login": <AuthPage adminOnly/>,
  "/admin": <AdminDashboardPage/>,
  "/admin/documents": <DocumentsPage/>,
};

export function RouteView() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return routes[path] || <NotFoundPage/>;
}
