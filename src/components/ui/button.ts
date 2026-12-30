type Variant = "primary" | "secondary" | "text" | "danger";
type Size = "student" | "panel";

const base =
  "press inline-flex items-center justify-center gap-2 rounded-md font-semibold cursor-pointer disabled:cursor-not-allowed disabled:border-dashed disabled:border-line-strong disabled:bg-sunken disabled:text-ink-2";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink px-[18px]",
  secondary: "border-[1.5px] border-line-strong bg-surface text-ink px-4",
  text: "text-accent px-3",
  danger: "border-[1.5px] border-bad text-bad px-4",
};

const sizes: Record<Size, string> = { student: "min-h-12", panel: "min-h-11" };

/** Shared button look for <button> and <Link>; 48px tall for students, 44px in the teacher panel. */
export function buttonClass(variant: Variant = "primary", size: Size = "panel", extra = ""): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}
