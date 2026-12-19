import { useEffect, useMemo, useRef, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { deleteJson, getJson, patchJson, postForm, postJson, putJson } from "../../api/client.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { headerBtn } from "../../components/layout/Header.jsx";
import { field, label } from "../../shared/classes.js";
import { showToast } from "../../components/ToastHost.jsx";

const empty = {
  category: "",
  heading: "",
  subheading: "",
  excerpt: "",
  body: "",
  video_url: "",
  external_url: "",
  scheduled_at: "",
};

const STATUS_META = {
  published: {
    en: "Published",
    si: "පළ කළ",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    bar: "from-emerald-500 via-teal-500 to-cyan-600",
  },
  pending: {
    en: "Pending approval",
    si: "අනුමැතිය අපේක්ෂිත",
    badge: "bg-amber-50 text-amber-800 ring-amber-600/25",
    dot: "bg-amber-500",
    bar: "from-amber-500 via-orange-500 to-amber-600",
  },
  scheduled: {
    en: "Scheduled",
    si: "කාලසටහන්ගත",
    badge: "bg-violet-50 text-violet-700 ring-violet-600/20",
    dot: "bg-violet-500",
    bar: "from-violet-600 via-purple-600 to-indigo-600",
  },
  rejected: {
    en: "Rejected",
    si: "ප්‍රතික්ෂේපිත",
    badge: "bg-red-50 text-red-700 ring-red-600/20",
    dot: "bg-red-500",
    bar: "from-rose-500 via-red-600 to-red-700",
  },
};

function ModalShell({ title, onClose, wide = false, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl ${
          wide ? "max-w-3xl" : "max-w-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ status, t }) {
  const meta = STATUS_META[status] || STATUS_META.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {t(meta.en, meta.si)}
    </span>
  );
}

function PostPreviewModal({ post, detail, loading, onClose, onEdit, onApprove, onReject, onDelete, busy, t }) {
  const data = detail || post;
  const images = (detail?.assets || []).filter((a) => a.kind === "image");
  const pdfs = (detail?.assets || []).filter((a) => a.kind === "pdf");

  return (
    <ModalShell title={data.heading} wide onClose={onClose}>
      <div className="bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-5 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-blue-100 ring-1 ring-white/20">
                {data.category}
              </span>
              <StatusBadge status={data.status} t={t} />
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold leading-snug text-white">{data.heading}</h2>
            {data.subheading && <p className="mt-1 text-sm text-blue-100/90">{data.subheading}</p>}
            <p className="mt-2 text-xs text-blue-200/80">
              {data.author_name || "Admin"} · {new Date(data.created_at).toLocaleDateString()}
              {data.scheduled_at && ` · ${t("Scheduled", "කාලසටහන්ගත")}: ${new Date(data.scheduled_at).toLocaleString()}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close", "වසන්න")}
            className="rounded-lg p-1.5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="space-y-5 p-6">
        {data.thumbnail_id && (
          <img
            src={`/api/content/assets/${data.thumbnail_id}`}
            alt=""
            className="max-h-64 w-full rounded-xl border border-slate-200 object-cover"
          />
        )}

        {data.rejection_reason && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <strong className="font-semibold">{t("Rejection reason:", "ප්‍රතික්ෂේප කිරීමට හේතුව:")}</strong>{" "}
            {data.rejection_reason}
          </div>
        )}

        {data.excerpt && (
          <p className="rounded-xl border-l-4 border-[#2e4097] bg-blue-50/50 px-4 py-3 text-sm font-medium leading-6 text-slate-800">
            {data.excerpt}
          </p>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="whitespace-pre-line font-serif text-[15.5px] leading-7 text-slate-800">{data.body}</p>
        </div>

        {(data.video_url || data.external_url) && (
          <div className="flex flex-wrap gap-2.5">
            {data.video_url && (
              <a
                href={data.video_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#151b54] hover:bg-blue-100"
              >
                {t("Watch video", "වීඩියෝව බලන්න")} ↗
              </a>
            )}
            {data.external_url && (
              <a
                href={data.external_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("Related link", "අදාළ සබැඳිය")} ↗
              </a>
            )}
          </div>
        )}

        {loading && <div className="h-16 animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />}

        {images.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{t("Attached photos", "ඇමිණූ ඡායාරූප")}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {images.map((img) => (
                <img key={img.id} src={img.url} alt={img.original_name} className="h-40 w-full rounded-xl border border-slate-200 object-cover" />
              ))}
            </div>
          </div>
        )}

        {pdfs.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{t("PDF attachments", "PDF අමුණුම්")}</h3>
            <div className="flex flex-wrap gap-2">
              {pdfs.map((pdf) => (
                <a
                  key={pdf.id}
                  href={pdf.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-blue-300 hover:bg-blue-50"
                >
                  {pdf.original_name} ↗
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(data);
              }}
              className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t("Edit", "සංස්කරණය")}
            </button>
            {data.kind === "blog" && data.status !== "published" && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await onApprove(data);
                  onClose();
                }}
                className="h-9.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {t("Approve & publish", "අනුමත කර පළ කරන්න")}
              </button>
            )}
            {data.kind === "blog" && data.status !== "rejected" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onClose();
                  onReject(data);
                }}
                className="h-9.5 rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                {t("Reject", "ප්‍රතික්ෂේප කරන්න")}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onClose();
                onDelete(data);
              }}
              className="h-9.5 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-600 hover:text-white disabled:opacity-50"
            >
              {t("Delete", "මකන්න")}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t("Close", "වසන්න")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export default function ContentManagementPage({ initialKind = "blog", separate = false }) {
  const { t } = useLanguage();
  const composerRef = useRef(null);
  const [kind, setKind] = useState(initialKind);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState({ thumbnail: "", photos: 0, pdfs: 0 });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [viewMode, setViewMode] = useState("cards");

  const [previewTarget, setPreviewTarget] = useState(null);
  const [previewDetail, setPreviewDetail] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    setKind(initialKind);
    setEditing(null);
    setForm(empty);
    setComposerOpen(false);
    setStatusFilter("all");
    setCategoryFilter("all");
    setQuery("");
  }, [initialKind]);

  async function loadPosts() {
    setLoading(true);
    try {
      setPosts(await getJson(`/api/admin/content/posts?kind=${kind}`));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, [kind]);

  function openNewComposer() {
    setEditing(null);
    setForm(empty);
    setSelectedFiles({ thumbnail: "", photos: 0, pdfs: 0 });
    setComposerOpen(true);
    requestAnimationFrame(() => composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function edit(post) {
    setEditing(post);
    setForm({
      category: post.category,
      heading: post.heading,
      subheading: post.subheading || "",
      excerpt: post.excerpt || "",
      body: post.body,
      video_url: post.video_url || "",
      external_url: post.external_url || "",
      scheduled_at: post.scheduled_at ? post.scheduled_at.slice(0, 16) : "",
    });
    setSelectedFiles({ thumbnail: "", photos: 0, pdfs: 0 });
    setComposerOpen(true);
    requestAnimationFrame(() => composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function reset() {
    setEditing(null);
    setForm(empty);
    setSelectedFiles({ thumbnail: "", photos: 0, pdfs: 0 });
    setComposerOpen(false);
  }

  async function uploadFiles(postId, domForm) {
    const selected = [
      ["thumbnail", domForm.elements.thumbnail.files[0]],
      ...[...domForm.elements.photos.files].map((f) => ["image", f]),
      ...[...domForm.elements.pdfs.files].map((f) => ["pdf", f]),
    ].filter(([, f]) => f);
    for (const [assetKind, file] of selected) {
      const data = new FormData();
      data.append("kind", assetKind);
      data.append("file", file);
      await postForm(`/api/content/posts/${postId}/assets`, data);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const domForm = event.currentTarget;
    const values = {
      ...form,
      subheading: form.subheading || null,
      video_url: form.video_url || null,
      external_url: form.external_url || null,
      status: form.scheduled_at ? "scheduled" : editing?.status || undefined,
      scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
    };
    try {
      const post = editing
        ? await putJson(`/api/content/posts/${editing.id}`, { ...values, status: editing.status })
        : await postJson("/api/content/posts", { kind, ...values });
      await uploadFiles(post.id, domForm);
      const message = editing
        ? t("Content updated.", "අන්තර්ගතය යාවත්කාලීන විය.")
        : kind === "blog"
          ? t("Blog post submitted for approval.", "බ්ලොග් ලිපිය අනුමැතිය සඳහා යොමු කරන ලදී.")
          : t("Content published.", "අන්තර්ගතය පළ කරන ලදී.");
      setNotice(message);
      showToast(message);
      domForm.reset();
      reset();
      await loadPosts();
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function moderate(post, status, rejection_reason = null) {
    setBusy(true);
    setError("");
    try {
      await patchJson(`/api/admin/content/posts/${post.id}`, {
        category: post.category,
        heading: post.heading,
        subheading: post.subheading,
        excerpt: post.excerpt || "",
        body: post.body,
        video_url: post.video_url,
        external_url: post.external_url,
        status,
        rejection_reason,
      });
      setRejectTarget(null);
      setRejectReason("");
      await loadPosts();
      showToast(
        status === "published"
          ? t("Post approved and published.", "ලිපිය අනුමත කර පළ කරන ලදී.")
          : t("Post rejected.", "ලිපිය ප්‍රතික්ෂේප කරන ලදී.")
      );
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteJson(`/api/admin/content/posts/${deleteTarget.id}`);
      if (editing?.id === deleteTarget.id) reset();
      setDeleteTarget(null);
      await loadPosts();
      showToast(t("Post deleted.", "ලිපිය මකා දමන ලදී."));
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function openPreview(post) {
    setPreviewTarget(post);
    setPreviewDetail(null);
    setPreviewLoading(true);
    try {
      setPreviewDetail(await getJson(`/api/content/posts/${post.slug}`));
    } catch {
      setPreviewDetail(post);
    } finally {
      setPreviewLoading(false);
    }
  }

  const counts = useMemo(() => {
    const published = posts.filter((p) => p.status === "published").length;
    const pending = posts.filter((p) => p.status === "pending").length;
    const scheduled = posts.filter((p) => p.status === "scheduled").length;
    const rejected = posts.filter((p) => p.status === "rejected").length;
    const engagement = posts.reduce((sum, p) => sum + (p.like_count || 0) + (p.comment_count || 0), 0);
    return { total: posts.length, published, pending, scheduled, rejected, engagement };
  }, [posts]);

  const categories = useMemo(
    () => Array.from(new Set(posts.map((p) => p.category).filter(Boolean))).sort(),
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (categoryFilter !== "all" && post.category !== categoryFilter) return false;
      if (!needle) return true;
      return [post.heading, post.subheading, post.category, post.author_name, post.excerpt].some((v) =>
        v?.toLocaleLowerCase().includes(needle)
      );
    });
  }, [posts, query, statusFilter, categoryFilter]);

  const pageTitle = separate
    ? t(
        kind === "blog" ? "Blog management" : "News management",
        kind === "blog" ? "බ්ලොග් කළමනාකරණය" : "පුවත් කළමනාකරණය"
      )
    : t("News, advertisements & blog", "පුවත්, දැන්වීම් සහ බ්ලොග්");

  const pageSubtitle = separate
    ? t(
        kind === "blog"
          ? "Review community submissions, approve articles, and publish legal insights."
          : "Create, schedule, and manage official news updates for citizens.",
        kind === "blog"
          ? "ප්‍රජා බ්ලොග් ලිපි සමාලෝචනය කර, අනුමත කර පළ කරන්න."
          : "නිල පුවත් යාවත්කාලීන සාදන්න, කාලසටහන්ගත කරන්න සහ කළමනාකරණය කරන්න."
      )
    : t(
        "Publish news and advertisements. Review blog submissions before they appear publicly.",
        "පුවත් සහ දැන්වීම් පළ කරන්න. බ්ලොග් ලිපි ප්‍රසිද්ධ වීමට පෙර සමාලෝචනය කරන්න."
      );

  const createLabel =
    kind === "blog"
      ? t("New blog post", "නව බ්ලොග් ලිපියක්")
      : kind === "news"
        ? t("Add news", "පුවතක් එක් කරන්න")
        : t("Add advertisement", "දැන්වීමක් එක් කරන්න");

  const statCards =
    kind === "blog"
      ? [
          {
            key: "all",
            label: t("Total blog posts", "මුළු බ්ලොග් ලිපි"),
            value: counts.total,
            hint: t("Show all posts", "සියලු ලිපි පෙන්වන්න"),
            tone: "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20",
          },
          {
            key: "published",
            label: t("Published", "පළ කළ ලිපි"),
            value: counts.published,
            hint: t("Filter published", "පළ කළ ලිපි පෙරන්න"),
            tone: "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20",
          },
          {
            key: "pending",
            label: t("Pending approval", "අනුමැතිය අපේක්ෂිත"),
            value: counts.pending,
            hint: t("Review queue", "සමාලෝචන පෝලිම"),
            tone: "border-orange-600 bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 shadow-md shadow-orange-600/20",
          },
          {
            key: "rejected",
            label: t("Rejected", "ප්‍රතික්ෂේපිත"),
            value: counts.rejected,
            hint: t("Filter rejected", "ප්‍රතික්ෂේපිත පෙරන්න"),
            tone: "border-rose-700 bg-gradient-to-br from-rose-600 via-red-600 to-rose-800 shadow-md shadow-rose-600/20",
          },
        ]
      : [
          {
            key: "all",
            label: kind === "news" ? t("Total news posts", "මුළු පුවත්") : t("Total advertisements", "මුළු දැන්වීම්"),
            value: counts.total,
            hint: t("Show all items", "සියල්ල පෙන්වන්න"),
            tone: "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20",
          },
          {
            key: "published",
            label: t("Published live", "සජීවීව පළ කළ"),
            value: counts.published,
            hint: t("Filter published", "පළ කළ අයිතම පෙරන්න"),
            tone: "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20",
          },
          {
            key: "scheduled",
            label: t("Scheduled", "කාලසටහන්ගත"),
            value: counts.scheduled,
            hint: t("Filter scheduled", "කාලසටහන්ගත පෙරන්න"),
            tone: "border-violet-700 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 shadow-md shadow-violet-600/20",
          },
          {
            key: "engagement",
            clickable: false,
            label: t("Community engagement", "ප්‍රජා ප්‍රතිචාර"),
            value: counts.engagement,
            hint: t("Likes & comments", "කැමැත්ත සහ අදහස්"),
            tone: "border-amber-600 bg-gradient-to-br from-amber-500 via-orange-600 to-rose-600 shadow-md shadow-amber-600/20",
          },
        ];

  return (
    <AdminShell
      actions={
        <>
          <button type="button" className={headerBtn.success} onClick={loadPosts} disabled={loading}>
            {loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}
          </button>
          <button
            type="button"
            className={headerBtn.primary}
            onClick={() => (composerOpen && !editing ? setComposerOpen(false) : openNewComposer())}
          >
            {composerOpen && !editing ? t("Close editor", "සංස්කාරකය වසන්න") : `+ ${createLabel}`}
          </button>
        </>
      }
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">{pageTitle}</h1>
            <p className="mt-2 max-w-2xl text-slate-600">{pageSubtitle}</p>
          </div>
          {!separate && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
              {[
                ["blog", t("Blog", "බ්ලොග්")],
                ["news", t("News", "පුවත්")],
                ["advertisement", t("Advertisements", "දැන්වීම්")],
              ].map(([value, labelText]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setKind(value);
                    reset();
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                    kind === value ? "bg-[#151b54] text-white shadow-xs" : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {labelText}
                </button>
              ))}
            </div>
          )}
        </div>

        {notice && (
          <p role="status" className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-900">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
            {error}
          </p>
        )}

        <dl className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => {
            const isButton = card.clickable !== false;
            const active = isButton && statusFilter === card.key;
            const Tag = isButton ? "button" : "div";
            return (
              <Tag
                key={card.key}
                type={isButton ? "button" : undefined}
                onClick={isButton ? () => setStatusFilter(card.key) : undefined}
                className={`rounded-2xl border p-5 text-left text-white transition-all duration-200 ${
                  isButton ? "hover:-translate-y-0.5 hover:shadow-lg" : ""
                } ${card.tone} ${active ? "ring-2 ring-slate-900/20 ring-offset-2" : ""}`}
              >
                <dt className="text-sm font-medium text-white/85">{card.label}</dt>
                <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-white">{card.value}</dd>
                <p className="mt-2 text-xs font-semibold text-white/80">
                  {card.hint} {isButton ? "→" : ""}
                </p>
              </Tag>
            );
          })}
        </dl>

        {composerOpen && (
          <section
            ref={composerRef}
            className="mt-6 overflow-hidden rounded-2xl border-2 border-[#151b54]/15 bg-white shadow-lg shadow-blue-950/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-4 text-white">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
                  {editing ? t("Editing post", "ලිපිය සංස්කරණය") : t("Editorial studio", "ලේඛන මැදිරිය")}
                </span>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {editing
                    ? t("Edit post", "ලිපිය සංස්කරණය කරන්න")
                    : kind === "blog"
                      ? t("Create a blog post", "බ්ලොග් ලිපියක් සාදන්න")
                      : kind === "news"
                        ? t("Add news article", "පුවත් ලිපියක් එක් කරන්න")
                        : t("Add advertisement", "දැන්වීමක් එක් කරන්න")}
                </h2>
              </div>
              <button
                type="button"
                onClick={reset}
                className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                {t("Close", "වසන්න")}
              </button>
            </div>

            <form className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" onSubmit={submit}>
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>
                    {t("Category", "වර්ගය")}
                    <input
                      className={field}
                      required
                      minLength="2"
                      maxLength="80"
                      placeholder={kind === "blog" ? "e.g. Employment Law" : "e.g. Gazette Update"}
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    />
                  </label>
                  <label className={label}>
                    {t("Subheading (optional)", "උපමාතෘකාව (විකල්ප)")}
                    <input
                      className={field}
                      maxLength="240"
                      value={form.subheading}
                      onChange={(e) => setForm({ ...form, subheading: e.target.value })}
                    />
                  </label>
                </div>

                <label className={label}>
                  {t("Heading", "මාතෘකාව")}
                  <input
                    className={field}
                    required
                    minLength="3"
                    maxLength="180"
                    value={form.heading}
                    onChange={(e) => setForm({ ...form, heading: e.target.value })}
                  />
                </label>

                <label className={label}>
                  <span className="flex items-center justify-between">
                    <span>{t("Short introduction", "කෙටි හැඳින්වීම")}</span>
                    <span className="text-xs font-normal text-slate-400">{form.excerpt.length} / 500</span>
                  </span>
                  <textarea
                    className={field}
                    rows="2"
                    maxLength="500"
                    value={form.excerpt}
                    onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  />
                </label>

                <label className={label}>
                  <span className="flex items-center justify-between">
                    <span>{t("Post text", "ලිපියේ පෙළ")}</span>
                    <span className="text-xs font-normal text-slate-400">{form.body.length} / 50000</span>
                  </span>
                  <textarea
                    className={`${field} min-h-[220px] leading-6`}
                    rows="9"
                    required
                    minLength="20"
                    maxLength="50000"
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                  />
                </label>
              </div>

              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t("Links, schedule & media", "සබැඳි, කාලසටහන සහ මාධ්‍ය")}
                </h3>

                <label className={label}>
                  {t("YouTube or Facebook video link", "YouTube හෝ Facebook වීඩියෝ සබැඳිය")}
                  <input
                    type="url"
                    placeholder="https://youtube.com/…"
                    className={field}
                    value={form.video_url}
                    onChange={(e) => setForm({ ...form, video_url: e.target.value })}
                  />
                </label>

                <label className={label}>
                  {t("Related link", "අදාළ සබැඳිය")}
                  <input
                    type="url"
                    placeholder="https://…"
                    className={field}
                    value={form.external_url}
                    onChange={(e) => setForm({ ...form, external_url: e.target.value })}
                  />
                </label>

                {kind !== "blog" && (
                  <label className={label}>
                    {t("Schedule publication (optional)", "පළ කිරීම කාලසටහන්ගත කරන්න (විකල්ප)")}
                    <input
                      type="datetime-local"
                      className={field}
                      value={form.scheduled_at}
                      onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
                    />
                  </label>
                )}

                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t("Cover thumbnail", "කවරයේ කුඩා රූපය")}
                    {selectedFiles.thumbnail && <span className="ml-2 font-normal text-blue-700">({selectedFiles.thumbnail})</span>}
                    <input
                      type="file"
                      name="thumbnail"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setSelectedFiles((prev) => ({ ...prev, thumbnail: e.target.files?.[0]?.name || "" }))
                      }
                      className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#151b54] hover:file:bg-blue-100"
                    />
                  </label>

                  <label className="block border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">
                    {t("Gallery photos", "ඡායාරූප")}
                    {selectedFiles.photos > 0 && (
                      <span className="ml-2 font-normal text-blue-700">({selectedFiles.photos} selected)</span>
                    )}
                    <input
                      type="file"
                      name="photos"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setSelectedFiles((prev) => ({ ...prev, photos: e.target.files?.length || 0 }))
                      }
                      className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#151b54] hover:file:bg-blue-100"
                    />
                  </label>

                  <label className="block border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">
                    {t("PDF attachments", "PDF අමුණුම්")}
                    {selectedFiles.pdfs > 0 && (
                      <span className="ml-2 font-normal text-blue-700">({selectedFiles.pdfs} selected)</span>
                    )}
                    <input
                      type="file"
                      name="pdfs"
                      multiple
                      accept="application/pdf,.pdf"
                      onChange={(e) =>
                        setSelectedFiles((prev) => ({ ...prev, pdfs: e.target.files?.length || 0 }))
                      }
                      className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#151b54] hover:file:bg-blue-100"
                    />
                  </label>
                </div>

                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <button type="submit" className={`${headerBtn.primary} flex-1`} disabled={busy}>
                    {busy
                      ? t("Saving…", "සුරකිමින්…")
                      : editing
                        ? t("Update post", "ලිපිය යාවත්කාලීන කරන්න")
                        : t("Save content", "අන්තර්ගතය සුරකින්න")}
                  </button>
                  <button type="button" className={headerBtn.secondary} onClick={reset}>
                    {t("Cancel", "අවලංගු කරන්න")}
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-slate-800" htmlFor="content-search">
                {t("Search posts", "ලිපි සොයන්න")}
              </label>
              <div className="relative mt-2">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  id="content-search"
                  type="search"
                  className="block w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder={t("Heading, category, or author…", "මාතෘකාව, වර්ගය හෝ කර්තෘ…")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                {(kind === "blog"
                  ? [
                      ["all", t("All", "සියල්ල")],
                      ["published", t("Published", "පළ කළ")],
                      ["pending", t("Pending", "අපේක්ෂිත")],
                      ["rejected", t("Rejected", "ප්‍රතික්ෂේපිත")],
                    ]
                  : [
                      ["all", t("All", "සියල්ල")],
                      ["published", t("Published", "පළ කළ")],
                      ["scheduled", t("Scheduled", "කාලසටහන්ගත")],
                    ]
                ).map(([value, text]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === value
                        ? "bg-[#151b54] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>

              {categories.length > 0 && (
                <select
                  aria-label={t("Filter by category", "වර්ගය අනුව පෙරන්න")}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="all">{t("All categories", "සියලු වර්ග")}</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === "cards" ? "bg-white text-[#151b54] shadow-xs" : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {t("Cards", "කාඩ්පත්")}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === "list" ? "bg-white text-[#151b54] shadow-xs" : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {t("List", "ලැයිස්තුව")}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs font-medium text-slate-500">
            {t("Showing", "පෙන්වන්නේ")} <strong className="text-slate-800">{filteredPosts.length}</strong> {t("of", "න්")}{" "}
            <strong className="text-slate-800">{posts.length}</strong> {t("items", "අයිතම")}
          </p>
        </section>

        <section className="mt-5">
          {!filteredPosts.length ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center shadow-xs">
              <p className="text-base font-semibold text-slate-700">
                {loading ? t("Loading content…", "පූරණය වෙමින්…") : t("No matching posts yet.", "ගැළපෙන ලිපි තවම නැත.")}
              </p>
              {!loading && !composerOpen && (
                <button type="button" onClick={openNewComposer} className={`${headerBtn.primary} mt-4`}>
                  + {createLabel}
                </button>
              )}
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-3">
              {filteredPosts.map((post) => {
                const meta = STATUS_META[post.status] || STATUS_META.pending;
                return (
                  <article
                    key={post.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      {post.thumbnail_id ? (
                        <img
                          src={`/api/content/assets/${post.thumbnail_id}`}
                          alt=""
                          className="h-16 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className={`grid h-16 w-24 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${meta.bar} text-xs font-bold uppercase text-white`}>
                          {post.category?.slice(0, 6) || kind}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#151b54]">
                            {post.category}
                          </span>
                          <StatusBadge status={post.status} t={t} />
                        </div>
                        <h3 className="mt-1 truncate font-serif text-lg font-bold text-slate-950">{post.heading}</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {post.author_name || "Admin"} · {new Date(post.created_at).toLocaleDateString()} · {post.like_count || 0} ♥ ·{" "}
                          {post.comment_count || 0} {t("comments", "අදහස්")}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPreview(post)}
                        className="h-9 rounded-lg bg-[#151b54] px-3 text-xs font-semibold text-white hover:bg-[#223082]"
                      >
                        {t("View", "බලන්න")}
                      </button>
                      <button
                        type="button"
                        onClick={() => edit(post)}
                        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {t("Edit", "සංස්කරණය")}
                      </button>
                      {kind === "blog" && post.status !== "published" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => moderate(post, "published")}
                          className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {t("Approve", "අනුමත කරන්න")}
                        </button>
                      )}
                      {kind === "blog" && post.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setRejectTarget(post);
                            setRejectReason(post.rejection_reason || "");
                          }}
                          className="h-9 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                        >
                          {t("Reject", "ප්‍රතික්ෂේප")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-600 hover:text-white"
                      >
                        {t("Delete", "මකන්න")}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredPosts.map((post) => {
                const meta = STATUS_META[post.status] || STATUS_META.pending;
                const isBlogModeration = kind === "blog";
                return (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-950/10"
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${meta.bar}`} aria-hidden="true" />

                    {post.thumbnail_id ? (
                      <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                        <img
                          src={`/api/content/assets/${post.thumbnail_id}`}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#151b54] shadow-xs">
                            {post.category}
                          </span>
                          <StatusBadge status={post.status} t={t} />
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-3.5">
                        <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#151b54]">
                          {post.category}
                        </span>
                        <StatusBadge status={post.status} t={t} />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="line-clamp-2 font-serif text-xl font-bold leading-snug text-slate-950">
                        {post.heading}
                      </h3>
                      {post.subheading && (
                        <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-500">{post.subheading}</p>
                      )}
                      <p className="mt-2.5 line-clamp-3 text-sm leading-6 text-slate-600">
                        {post.excerpt || post.body}
                      </p>

                      {post.rejection_reason && (
                        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                          <strong>{t("Rejected:", "ප්‍රතික්ෂේපිත:")}</strong> {post.rejection_reason}
                        </p>
                      )}

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span className="truncate font-medium text-slate-700">{post.author_name || "Admin"}</span>
                        <span className="shrink-0 tabular-nums">
                          {new Date(post.created_at).toLocaleDateString()} · {post.like_count || 0} ♥ · {post.comment_count || 0} 💬
                        </span>
                      </div>

                      <div className={`mt-4 grid gap-2 ${isBlogModeration ? "grid-cols-2" : "grid-cols-3"}`}>
                        <button
                          type="button"
                          onClick={() => openPreview(post)}
                          className="inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#151b54] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#223082]"
                        >
                          {t("View", "බලන්න")}
                        </button>
                        <button
                          type="button"
                          onClick={() => edit(post)}
                          className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          {t("Edit", "සංස්කරණය")}
                        </button>
                        {isBlogModeration && post.status !== "published" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => moderate(post, "published")}
                            className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {t("Approve", "අනුමත")}
                          </button>
                        )}
                        {isBlogModeration && post.status !== "rejected" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setRejectTarget(post);
                              setRejectReason(post.rejection_reason || "");
                            }}
                            className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
                          >
                            {t("Reject", "ප්‍රතික්ෂේප")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(post)}
                          className={`inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white ${
                            isBlogModeration && (post.status === "published" || post.status === "rejected")
                              ? ""
                              : isBlogModeration
                                ? "col-span-2"
                                : ""
                          }`}
                        >
                          {t("Delete", "මකන්න")}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {previewTarget && (
        <PostPreviewModal
          post={previewTarget}
          detail={previewDetail}
          loading={previewLoading}
          onClose={() => {
            setPreviewTarget(null);
            setPreviewDetail(null);
          }}
          onEdit={edit}
          onApprove={(post) => moderate(post, "published")}
          onReject={(post) => {
            setRejectTarget(post);
            setRejectReason(post.rejection_reason || "");
          }}
          onDelete={(post) => setDeleteTarget(post)}
          busy={busy}
          t={t}
        />
      )}

      {rejectTarget && (
        <ModalShell title={t("Reject post", "ලිපිය ප්‍රතික්ෂේප කරන්න")} onClose={() => !busy && setRejectTarget(null)}>
          <form
            className="p-6"
            onSubmit={(e) => {
              e.preventDefault();
              moderate(rejectTarget, "rejected", rejectReason.trim() || null);
            }}
          >
            <h2 className="font-serif text-xl font-bold text-slate-950">{t("Reject submission", "ඉදිරිපත් කිරීම ප්‍රතික්ෂේප කරන්න")}</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {t("Optionally explain why this post is being rejected so the author can revise it.", "කර්තෘට සංශෝධනය කළ හැකි වන පරිදි ප්‍රතික්ෂේප කිරීමට හේතුව සඳහන් කරන්න.")}
            </p>
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800">
              {rejectTarget.heading}
            </div>
            <label className={`${label} mt-4`}>
              {t("Rejection reason", "ප්‍රතික්ෂේප කිරීමට හේතුව")}
              <textarea
                rows="3"
                className={field}
                placeholder={t("Add a clear note for the author…", "කර්තෘ සඳහා පැහැදිලි සටහනක් එක් කරන්න…")}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </label>
            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => setRejectTarget(null)}
                className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("Cancel", "අවලංගු කරන්න")}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-9.5 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {busy ? t("Saving…", "සුරකිමින්…") : t("Reject post", "ලිපිය ප්‍රතික්ෂේප කරන්න")}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {deleteTarget && (
        <ModalShell title={t("Delete post", "ලිපිය මකන්න")} onClose={() => !busy && setDeleteTarget(null)}>
          <div className="p-6">
            <h2 className="font-serif text-xl font-bold text-slate-950">{t("Delete post permanently?", "ලිපිය ස්ථිරවම මකන්නද?")}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {t("This will permanently remove the post, attachments, likes, and comments.", "මෙය ලිපිය, අමුණුම්, කැමැත්ත සහ අදහස් ස්ථිරවම ඉවත් කරනු ඇත.")}
            </p>
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <strong className="block text-slate-900">{deleteTarget.heading}</strong>
              <span className="text-slate-500">
                {deleteTarget.category} · {deleteTarget.author_name || "Admin"}
              </span>
            </div>
            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeleteTarget(null)}
                className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("Cancel", "අවලංගු කරන්න")}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={confirmDelete}
                className="h-9.5 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? t("Deleting…", "මකමින්…") : t("Delete post", "ලිපිය මකන්න")}
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </AdminShell>
  );
}
