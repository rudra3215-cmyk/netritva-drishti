/**
 * Every screen in the app enters the same way: its top level blocks rise 6px,
 * 30ms apart, at most 8 staggered (UI_BRIEF.md section 2). A template remounts
 * on each navigation, so this runs on every page change and nowhere else.
 */
export default function PageTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-stagger contents">{children}</div>;
}
