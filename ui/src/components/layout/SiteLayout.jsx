import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import FocusMode from "../FocusMode.jsx";

export default function SiteLayout({ children, headerVariant = "public", footerVariant = "public", headerActions, subtitle }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <Header variant={headerVariant} subtitle={subtitle}>{headerActions}</Header>
      <div className="flex-1">{children}</div>
      <Footer variant={footerVariant} /><FocusMode />
    </div>
  );
}
