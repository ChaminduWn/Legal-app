import { useEffect, useState } from "react";
import { button, primary, field, label } from "../../shared/classes.js";
import PasswordInput from "../../components/PasswordInput.jsx";
import useAuth from "../../hooks/useAuth.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { notifyProfileUpdated } from "../../hooks/useProfileSummary.js";
import { getJson, postForm, postJson, putJson } from "../../api/client.js";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { UserShell } from "../../components/account/UserSidebar.jsx";

const EMPTY_PROFILE = {
  display_name: "",
  username: "",
  profile_picture: "",
  birthday: "",
  bio: "",
  preferred_language: "en",
  district: "",
  phone: "",
  interests: "",
  linkedin_url: "",
  website_url: "",
  public_author: false,
  username_changed_at: null,
  notification_preferences: { account: true, product: false },
};

const hint = "mt-1 block text-xs font-normal text-slate-500";

export default function AccountPage() {
  const auth = useAuth();
  const account = auth.account;
  const { t, language, setLanguage } = useLanguage();
  const locale = language === "si" ? "si-LK" : "en-US";

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(Date.now());
  const [photoFailed, setPhotoFailed] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    auth
      .loadAccount()
      .then(() => getJson("/api/auth/profile"))
      .then(value =>
        setProfile(current => ({
          ...current,
          ...value,
          display_name: value.display_name || "",
          username: value.username || "",
          profile_picture: value.profile_picture || "",
          birthday: value.birthday || "",
          bio: value.bio || "",
          district: value.district || "",
          phone: value.phone || "",
          interests: value.interests || "",
          linkedin_url: value.linkedin_url || "",
          website_url: value.website_url || "",
          public_author: !!value.public_author,
          notification_preferences: value.notification_preferences || EMPTY_PROFILE.notification_preferences,
        }))
      )
      .catch(() => location.assign("/login"));
  }, []);

  useEffect(() => setPhotoFailed(false), [profile.profile_picture, photoVersion]);

  const update = (key, value) => setProfile(current => ({ ...current, [key]: value }));

  async function logout() {
    await auth.signOut();
    location.assign("/home");
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const saved = await putJson("/api/auth/profile", {
        ...profile,
        display_name: profile.display_name.trim() || null,
        birthday: profile.birthday || null,
        linkedin_url: profile.linkedin_url || null,
        website_url: profile.website_url || null,
      });
      setProfile(current => ({ ...current, ...saved }));
      if (saved.preferred_language === "en" || saved.preferred_language === "si") setLanguage(saved.preferred_language);
      notifyProfileUpdated();
      setMessage(t("Profile saved.", "පැතිකඩ සුරැකුණි."));
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setPasswordMessage("");
    setPasswordError("");
    const form = Object.fromEntries(new FormData(formElement));
    if (form.new_password !== form.confirm_password) {
      setPasswordError(t("The new passwords don't match.", "නව මුරපද නොගැලපේ."));
      return;
    }
    setPasswordSaving(true);
    try {
      await postJson("/api/auth/change-password", form);
      formElement.reset();
      setPasswordMessage(t("Password changed.", "මුරපදය වෙනස් කරන ලදී."));
    } catch (e) {
      setPasswordError(e.message);
    } finally {
      setPasswordSaving(false);
    }
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingPhoto(true);
    setError("");
    setMessage("");
    const form = new FormData();
    form.append("photo", file);
    try {
      const result = await postForm("/api/auth/profile/photo", form);
      update("profile_picture", result.profile_picture);
      setPhotoVersion(Date.now());
      notifyProfileUpdated();
      setMessage(
        t(
          "Photo uploaded. Save your profile to keep the changes.",
          "ඡායාරූපය උඩුගත කරන ලදී. වෙනස්කම් තහවුරු කිරීමට පැතිකඩ සුරකින්න."
        )
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  // Username can only change once every 30 days. Only show the hint while the lock is active.
  const usernameChangedAt = profile.username_changed_at ? new Date(profile.username_changed_at) : null;
  const usernameAvailableAt = usernameChangedAt ? new Date(usernameChangedAt.getTime() + 30 * 86400000) : null;
  const usernameLocked = usernameAvailableAt && usernameAvailableAt > new Date();

  const shownName = profile.display_name || profile.username || account?.display_name || "";
  const Shell = account?.role === "admin" ? AdminShell : UserShell;
  const photoSrc = profile.profile_picture
    ? `${profile.profile_picture}${profile.profile_picture.includes("?") ? "&" : "?"}v=${photoVersion}`
    : "";

  const details = account && [
    [t("Email", "විද්‍යුත් තැපෑල"), account.email],
    [t("Account type", "ගිණුම් වර්ගය"), account.role === "admin" ? t("Administrator", "පරිපාලක") : t("Member", "සාමාජික")],
    [t("Member since", "සාමාජික වූ දිනය"), new Date(account.created_at).toLocaleDateString(locale)],
  ];

  return (
    <Shell>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-5 lg:px-8 lg:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-700">{t("Account centre", "ගිණුම් මධ්‍යස්ථානය")}</p>
            <p className="mt-1 text-sm text-slate-500">
              {t("Manage your identity, preferences, and security.", "ඔබේ අනන්‍යතාව, කැමැත්ත සහ ආරක්ෂාව කළමනාකරණය කරන්න.")}
            </p>
          </div>
        </div>

        <section className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-[0_18px_50px_rgba(15,23,80,0.10)]">
          {/* Banner */}
          <div className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-cyan-800 px-6 py-8 text-white sm:px-10">
            <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-cyan-300/20 blur-2xl" />
            <div className="relative flex items-center gap-4">
              {photoSrc && !photoFailed ? (
                <img src={photoSrc} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/30" onError={() => setPhotoFailed(true)} />
              ) : (
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-blue-800 font-serif text-2xl font-bold text-white ring-2 ring-white/30" aria-hidden="true">
                  {shownName[0]?.toUpperCase() || "·"}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-cyan-200">
                  {account?.role === "admin" ? t("Administrator profile", "පරිපාලක පැතිකඩ") : t("Your Neethi profile", "ඔබේ Neethi පැතිකඩ")}
                </p>
                <h1 className="mt-1 truncate font-serif text-3xl font-semibold text-white">{shownName || t("Your account", "ඔබේ ගිණුම")}</h1>
                <p className="mt-1 truncate text-sm text-blue-100">
                  {account ? `@${profile.username || account.username}` : t("Loading…", "පූරණය වෙමින්…")}
                </p>
              </div>
            </div>
          </div>

          {/* Body: padded so nothing touches the card edge */}
          <div className="px-6 pb-8 sm:px-10">
            {details && (
              <dl className="mt-7 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
                {details.map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="mt-1 break-words font-semibold text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <form onSubmit={save} className="mt-7 grid gap-x-6 gap-y-5 border-t border-slate-200 pt-6 lg:grid-cols-2">
              <div className="lg:col-span-2">
                <h2 className="font-serif text-2xl font-semibold text-slate-950">{t("Personal details", "පුද්ගලික විස්තර")}</h2>
                <p className="mt-1 text-sm text-slate-500">{t("Keep your profile information current.", "ඔබේ පැතිකඩ තොරතුරු යාවත්කාලීනව තබන්න.")}</p>
              </div>

              <label className={label}>
                {t("Display name", "පෙන්වන නම")}
                <input
                  maxLength="100"
                  placeholder={profile.username || t("Defaults to your username", "පෙරනිමියෙන් ඔබේ පරිශීලක නාමය")}
                  className={field}
                  value={profile.display_name}
                  onChange={e => update("display_name", e.target.value)}
                />
              </label>

              <label className={label}>
                {t("Username", "පරිශීලක නාමය")}
                <input
                  required
                  minLength="3"
                  maxLength="64"
                  pattern="[A-Za-z0-9_.-]+"
                  className={field}
                  value={profile.username}
                  onChange={e => update("username", e.target.value)}
                />
                <span className={hint}>
                  {t("You can change your username once every 30 days.", "ඔබට පරිශීලක නාමය දින 30කට වරක් වෙනස් කළ හැකිය.")}
                  {usernameLocked && (
                    <>
                      {" "}
                      {t("Next change available", "නැවත වෙනස් කළ හැකි දිනය")}: {usernameAvailableAt.toLocaleDateString(locale)}
                    </>
                  )}
                </span>
              </label>

              <label className={label}>
                {t("Upload profile photo", "පැතිකඩ ඡායාරූපය උඩුගත කරන්න")}
                <input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={uploadPhoto} disabled={uploadingPhoto} />
                <span className={hint}>
                  {uploadingPhoto
                    ? t("Uploading…", "උඩුගත කරමින්…")
                    : t(
                        "JPG, PNG, or WebP. Maximum 5 MB. You can also use a public photo URL below.",
                        "JPG, PNG හෝ WebP. උපරිමය 5 MB. නැතිනම් පහතින් පොදු ඡායාරූප සබැඳියක් දෙන්න."
                      )}
                </span>
              </label>

              <label className={label}>
                {t("Or use a photo URL", "හෝ ඡායාරූප සබැඳියක් භාවිත කරන්න")}
                <input
                  type="url"
                  maxLength="2000"
                  placeholder="https://…"
                  className={field}
                  value={profile.profile_picture.startsWith("/api/profile-photos/") ? "" : profile.profile_picture}
                  onChange={e => update("profile_picture", e.target.value)}
                />
              </label>

              <label className={label}>
                {t("Your birthday", "ඔබේ උපන් දිනය")}
                <input type="date" className={field} value={profile.birthday} onChange={e => update("birthday", e.target.value)} />
              </label>

              <label className={label}>
                {t("Preferred language", "කැමති භාෂාව")}
                <select className={field} value={profile.preferred_language} onChange={e => update("preferred_language", e.target.value)}>
                  <option value="en">English</option>
                  <option value="si">සිංහල</option>
                  <option value="ta">தமிழ்</option>
                </select>
                <span className={hint}>{t("The interface currently supports English and Sinhala.", "පද්ධති අතුරුමුහුණත දැනට ඉංග්‍රීසි සහ සිංහල භාෂා සඳහා සහාය දක්වයි.")}</span>
              </label>

              <label className={`${label} lg:col-span-2`}>
                {t("Bio", "හැඳින්වීම")}
                <textarea rows="3" maxLength="300" className={field} value={profile.bio} onChange={e => update("bio", e.target.value)} />
                <span className={`${hint} text-right`}>{profile.bio.length}/300</span>
              </label>

              <label className={label}>
                {t("District", "දිස්ත්‍රික්කය")}
                <input maxLength="80" className={field} value={profile.district} onChange={e => update("district", e.target.value)} />
                <span className={hint}>{t("Optional. Only a district or city name; never enter a street address.", "විකල්පයි. දිස්ත්‍රික්කය හෝ නගරය පමණක් ඇතුළත් කරන්න; ලිපිනයක් ඇතුළත් නොකරන්න.")}</span>
              </label>

              <label className={label}>
                {t("Phone number", "දුරකථන අංකය")}
                <input type="tel" maxLength="30" className={field} value={profile.phone} onChange={e => update("phone", e.target.value)} />
                <span className={hint}>{t("Private. No phone-based recovery service is configured.", "පුද්ගලිකයි. දුරකථනයෙන් ගිණුම යළි ලබාගැනීමේ සේවාවක් සකසා නැත.")}</span>
              </label>

              <label className={`${label} lg:col-span-2`}>
                {t("Areas of interest", "කැමති නීති මාතෘකා")}
                <input
                  maxLength="500"
                  placeholder={t("For example: employment, housing, family law", "උදාහරණ: රැකියා, නිවාස, පවුල් නීතිය")}
                  className={field}
                  value={profile.interests}
                  onChange={e => update("interests", e.target.value)}
                />
              </label>

              <label className={label}>
                {t("LinkedIn profile", "LinkedIn පැතිකඩ")}
                <input type="url" maxLength="500" placeholder="https://www.linkedin.com/in/…" className={field} value={profile.linkedin_url} onChange={e => update("linkedin_url", e.target.value)} />
              </label>

              <label className={label}>
                {t("Personal website", "පුද්ගලික වෙබ් අඩවිය")}
                <input type="url" maxLength="500" placeholder="https://…" className={field} value={profile.website_url} onChange={e => update("website_url", e.target.value)} />
              </label>

              {/* Public author profile */}
              <div className="rounded-lg border border-slate-200 p-4 lg:col-span-2">
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-1" checked={!!profile.public_author} onChange={e => update("public_author", e.target.checked)} />
                  <span>
                    {t(
                      "Show my author profile publicly. Only my photo, display name, username, bio, district and links will be public.",
                      "මගේ ලේඛක පැතිකඩ ප්‍රසිද්ධ කරන්න. මගේ ඡායාරූපය, පෙන්වන නම, පරිශීලක නාමය, හැඳින්වීම, දිස්ත්‍රික්කය සහ සබැඳි පමණක් ප්‍රසිද්ධ වේ."
                    )}
                  </span>
                </label>
                {profile.public_author && profile.username && (
                  <a className="mt-2 inline-block text-sm text-blue-800 underline" href={`/authors/${encodeURIComponent(profile.username)}`} target="_blank" rel="noreferrer">
                    {t("Preview public author profile", "පොදු ලේඛක පැතිකඩ පෙරදසුන")}
                  </a>
                )}
              </div>

              <fieldset className="rounded-lg border border-slate-200 p-4 lg:col-span-2">
                <legend className="px-1 text-sm font-semibold">{t("Email notification preferences", "විද්‍යුත් තැපැල් දැනුම්දීම්")}</legend>
                <label className="flex items-start gap-2 py-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={!!profile.notification_preferences.account}
                    onChange={e => update("notification_preferences", { ...profile.notification_preferences, account: e.target.checked })}
                  />
                  <span>{t("Important account and security notices", "වැදගත් ගිණුම් සහ ආරක්ෂක දැනුම්දීම්")}</span>
                </label>
                <label className="flex items-start gap-2 py-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={!!profile.notification_preferences.product}
                    onChange={e => update("notification_preferences", { ...profile.notification_preferences, product: e.target.checked })}
                  />
                  <span>{t("Product and service updates", "නිෂ්පාදන සහ සේවා යාවත්කාලීන")}</span>
                </label>
                <p className="text-xs text-slate-500">{t("Preferences are saved. Email delivery is not configured yet.", "කැමති සැකසුම් සුරැකේ. විද්‍යුත් තැපැල් යැවීමේ සේවාව තවම සකසා නැත.")}</p>
              </fieldset>

              <div className="flex flex-wrap items-center gap-4 lg:col-span-2">
                <button className={primary} disabled={saving}>
                  {saving ? t("Saving…", "සුරකිමින්…") : t("Save profile", "පැතිකඩ සුරකින්න")}
                </button>
                {message && <p role="status" className="text-sm text-blue-800">{message}</p>}
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              </div>
            </form>

            <form onSubmit={changePassword} className="mt-7 grid gap-5 border-t border-slate-200 pt-6 md:max-w-md">
              <h2 className="font-serif text-2xl font-semibold text-slate-950">{t("Change password", "මුරපදය වෙනස් කරන්න")}</h2>
              <label className={label}>
                {t("Current password", "වත්මන් මුරපදය")}
                <PasswordInput name="current_password" required autoComplete="current-password" />
              </label>
              <label className={label}>
                {t("New password", "නව මුරපදය")}
                <PasswordInput name="new_password" required minLength="8" autoComplete="new-password" />
                <span className={hint}>{t("At least 8 characters.", "අවම වශයෙන් අකුරු 8ක්.")}</span>
              </label>
              <label className={label}>
                {t("Confirm new password", "නව මුරපදය තහවුරු කරන්න")}
                <PasswordInput name="confirm_password" required minLength="8" autoComplete="new-password" />
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <button className={button} disabled={passwordSaving}>
                  {passwordSaving ? t("Saving…", "සුරකිමින්…") : t("Update password", "මුරපදය යාවත්කාලීන කරන්න")}
                </button>
                {passwordMessage && <p role="status" className="text-sm text-blue-800">{passwordMessage}</p>}
                {passwordError && <p role="alert" className="text-sm text-red-700">{passwordError}</p>}
              </div>
            </form>

            <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-200 pt-6">
              <a className={button} href="/notifications">{t("Notifications", "දැනුම්දීම්")}</a>
              {account?.role === "admin" && (
                <a className={primary} href="/admin">{t("Open admin dashboard", "පරිපාලක පුවරුව විවෘත කරන්න")}</a>
              )}
              <button type="button" className={button} onClick={logout}>{t("Sign out", "ඉවත් වන්න")}</button>
            </div>
          </div>
        </section>
      </main>
    </Shell>
  );
}
