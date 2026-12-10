/**
 * The five minute story (BRIEF.md section 10). Shared by the /demo page and
 * the bar that follows the presenter across screens. The real link for each
 * step is worked out on the server when the presenter gets there
 * (`/demo/go/[step]`), so it points at tonight's data, not yesterday's.
 */
export type DemoStep = {
  n: number;
  title: string;
  screen: string;
  say: string;
  /** What the presenter does on this screen. */
  doThis: string;
  extra?: { label: string; href: string };
};

export const DEMO_STEPS: DemoStep[] = [
  {
    n: 1,
    title: "It is 8 pm in Lucknow.",
    screen: "War room",
    say: "Every evening Drishti reads the day's news and the party's own field reports.",
    doThis: "Press Run tonight's cycle and watch each step finish, about 20 seconds.",
  },
  {
    n: 2,
    title: "Drishti found tonight's issue.",
    screen: "Seat page",
    say: "The issue rising fastest in this seat, with its score and every news item and report behind it.",
    doThis: "Point at the score and open a source card.",
  },
  {
    n: 3,
    title: "It looks ahead.",
    screen: "Seat page, forecast",
    say: "What is likely to come up in the next 3 to 5 days, and why.",
    doThis: "Read one forecast and its reason.",
  },
  {
    n: 4,
    title: "It drafts, people check.",
    screen: "Brief editor",
    say: "The morning brief is drafted for each seat. An analyst checks every line against its sources. Nothing goes out unchecked.",
    doThis: "Press Check on a few lines (or the keys j, k and c), then Send for approval.",
  },
  {
    n: 5,
    title: "The party approves.",
    screen: "Approvals",
    say: "The point person sees what is waiting and approves, or sends it back with a note.",
    doThis: "Press Approve on the brief.",
  },
  {
    n: 6,
    title: "7 am.",
    screen: "Phone preview",
    say: "The seat lead gets the brief on the phone, marked with their name so a leak can be traced.",
    doThis: "Point at the reader's name across the brief, and the AI drafted, human checked label.",
  },
  {
    n: 7,
    title: "Every screen, cleared.",
    screen: "Film bank",
    say: "Every film is cleared by the MCMC at least 2 days before it plays, and every screen proves it played.",
    doThis: "Show the cleared column, then open the screens map.",
    extra: { label: "Screens map", href: "/screens" },
  },
  {
    n: 8,
    title: "Every week, a scorecard.",
    screen: "Scorecard",
    say: "Each seat's week: briefs sent, lines checked, tasks done, screens played, films cleared, and spend against the ₹40 lakh limit.",
    doThis: "Point at a seat near the spend limit. That is the end of the story.",
  },
];

export const DEMO_STORAGE_KEY = "drishti_demo_step";
