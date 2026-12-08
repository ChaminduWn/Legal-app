import { deleteJson, getBlob, getJson, patchJson, postForm } from "./client.js";

export const getAdminOverview = () => getJson("/api/admin/overview");
export const getAdminUsers = () => getJson("/api/admin/users");
export const updateAdminUser = (id, changes) => patchJson(`/api/admin/users/${id}`, changes);
export const deleteAdminUser = id => deleteJson(`/api/admin/users/${id}`);
export const downloadDatabaseBackup = () => getBlob("/api/admin/backup");
export const restoreDatabaseBackup = file => { const form = new FormData(); form.append("file", file); return postForm("/api/admin/restore", form); };
