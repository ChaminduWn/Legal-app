const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500";
const base = `inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const primary = `${base} bg-blue-700 text-white hover:bg-blue-800`;
export const button = `${base} border border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50`;
export const secondary = button;
export const panel = "rounded-lg border border-slate-200 bg-white p-6 sm:p-8";
export const field = "mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200";
export const label = "block text-sm font-medium text-slate-800";
