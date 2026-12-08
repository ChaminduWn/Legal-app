export async function requestJson(path, options = {}) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (response.status === 401) window.dispatchEvent(new Event("neethi-session-expired"));
    const detail = body?.detail;
    const message = Array.isArray(detail) ? detail.map(item => item.msg || String(item)).join(" ")
      : typeof detail === "string" ? detail : `Request failed (${response.status}).`;
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const getJson = path => requestJson(path);
export const post = path => requestJson(path, { method: "POST" });
export const postJson = (path, data) => requestJson(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
export const putJson = (path, data) => requestJson(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
export const patchJson = (path, data) => requestJson(path, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
export const deleteJson = path => requestJson(path, { method: "DELETE" });
export const postForm = (path, data) => requestJson(path, { method: "POST", body: data });

export async function getBlob(path) {
  const response = await fetch(path);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (response.status === 401) window.dispatchEvent(new Event("neethi-session-expired"));
    throw new Error(body?.detail || `Request failed (${response.status}).`);
  }
  return response.blob();
}
