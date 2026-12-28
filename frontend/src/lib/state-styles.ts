import type { FieldState } from "../types/audit";

export const STATE_STYLES: Record<
  FieldState,
  { label: string; chip: string; dot: string; mark: string; bar: string; text: string }
> = {
  confirmed: {
    label: "Confirmed",
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-600",
    mark: "bg-emerald-100/80 decoration-emerald-600/70 hover:bg-emerald-200/80",
    bar: "bg-emerald-600",
    text: "text-emerald-700",
  },
  unclear: {
    label: "Unclear",
    chip: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    mark: "bg-amber-100/90 decoration-amber-500/80 hover:bg-amber-200/80",
    bar: "bg-amber-500",
    text: "text-amber-800",
  },
  missing: {
    label: "Missing",
    chip: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    mark: "bg-rose-100 decoration-rose-500/80",
    bar: "bg-rose-500",
    text: "text-rose-700",
  },
};
