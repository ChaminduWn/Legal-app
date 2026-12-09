import { createContext, useContext, useEffect, useMemo, useState } from "react";

const LanguageContext = createContext(null);

const translations = {
  "Search evaluation": "ඇගයීම් සෙවීම", "Sign in": "පුරනය වන්න", "Sign out": "ඉවත් වන්න",
  "Create account": "ගිණුමක් සාදන්න", "Contact us": "අප අමතන්න", "Home": "මුල් පිටුව",
  "Your account": "ඔබේ ගිණුම", "Account": "ගිණුම", "Notifications": "දැනුම්දීම්",
  "Back to the legal guide": "නීති මාර්ගෝපදේශය වෙත ආපසු", "Welcome back": "නැවත සාදරයෙන් පිළිගනිමු",
  "Create your account": "ඔබේ ගිණුම සාදන්න", "Username or email": "පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල",
  "Email address": "විද්‍යුත් තැපැල් ලිපිනය", "Password": "මුරපදය", "Your name": "ඔබේ නම",
  "At least 8 characters.": "අවම වශයෙන් අක්ෂර 8ක්.", "Please wait…": "කරුණාකර රැඳී සිටින්න…",
  "Administrator dashboard": "පරිපාලක පුවරුව", "Dashboard": "පුවරුව", "Review progress": "සමාලෝචන ප්‍රගතිය",
  "Review documents": "ලේඛන සමාලෝචනය", "Legal documents": "නීති ලේඛන", "Original page files": "මුල් පිටු ගොනු",
  "Active users": "සක්‍රිය පරිශීලකයන්", "Proposed law links": "යෝජිත නීති සබැඳි", "User accounts": "පරිශීලක ගිණුම්",
  "Refresh": "නැවුම් කරන්න", "Name": "නම", "Username": "පරිශීලක නාමය", "Email": "විද්‍යුත් තැපෑල",
  "Account type": "ගිණුම් වර්ගය", "Member since": "සාමාජික වූ දිනය", "Administrator": "පරිපාලක", "Member": "සාමාජික",
  "How it works": "මෙය ක්‍රියා කරන ආකාරය", "Describe it": "විස්තර කරන්න", "We check the sources": "අපි මූලාශ්‍ර පරීක්ෂා කරමු",
  "Read a cited brief": "මූලාශ්‍ර සහිත සාරාංශය කියවන්න", "Describe what happened": "සිදු වූ දේ විස්තර කරන්න",
  "Try:": "උත්සාහ කරන්න:", "Check the law as it stood on (optional)": "අදාළ දිනයේ නීතිය පරීක්ෂා කරන්න (විකල්ප)",
  "Find relevant law": "අදාළ නීතිය සොයන්න", "Searching sources…": "මූලාශ්‍ර සොයමින්…",
  "Leave out names, ID numbers and other private details.": "නම්, හැඳුනුම්පත් අංක සහ වෙනත් පෞද්ගලික තොරතුරු ඇතුළත් නොකරන්න.",
  "What happened?": "සිදු වූයේ කුමක්ද?", "Contact information": "සම්බන්ධතා තොරතුරු",
  "Send us a message": "අපට පණිවිඩයක් එවන්න", "Send message": "පණිවිඩය යවන්න", "Your message": "ඔබේ පණිවිඩය",
  "Your birthday": "ඔබේ උපන් දිනය", "Profile photo URL": "පැතිකඩ ඡායාරූප සබැඳිය", "Save profile": "පැතිකඩ සුරකින්න",
  "No notifications yet": "තවම දැනුම්දීම් නැත", "You’ll see account and service updates here.": "ගිණුම් සහ සේවා යාවත්කාලීන මෙහි පෙන්වනු ඇත.",
  "Site management": "අඩවි කළමනාකරණය", "Home page": "මුල් පිටුව", "Contact page": "සම්බන්ධතා පිටුව",
  "Document review": "ලේඛන සමාලෝචනය", "Users": "පරිශීලකයන්", "Save changes": "වෙනස්කම් සුරකින්න",
};

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem("neethi-language") === "si" ? "si" : "en");
  const setLanguage = (next) => setLanguageState(next === "si" ? "si" : "en");
  useEffect(() => {
    localStorage.setItem("neethi-language", language);
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(() => ({ language, setLanguage, t: (english, sinhala) => language === "si" ? (sinhala || translations[english] || english) : english }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export default function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used inside LanguageProvider");
  return value;
}
