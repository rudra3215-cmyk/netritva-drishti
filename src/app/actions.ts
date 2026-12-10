"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut, auth } from "@/auth";
import { CAMPAIGN_COOKIE, CAMPAIGNS } from "@/lib/campaign";
import { ROLES } from "@/lib/auth/roles";
import { writeAudit } from "@/lib/audit";

const YEAR = 60 * 60 * 24 * 365;

export async function setCampaignAction(formData: FormData) {
  const id = z.string().parse(formData.get("campaign"));
  if (!CAMPAIGNS[id]) throw new Error("Unknown campaign");
  const s = await auth();
  if (!s?.user) redirect("/login");
  (await cookies()).set(CAMPAIGN_COOKIE, id, { path: "/", maxAge: YEAR, sameSite: "lax" });
  await writeAudit({ actor: s.user, campaignId: id, action: "campaign.switch", after: { campaign: id } });
  revalidatePath("/", "layout");
}

export async function toggleThemeAction() {
  const jar = await cookies();
  const next = jar.get("drishti_theme")?.value === "light" ? "dark" : "light";
  jar.set("drishti_theme", next, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function demoLoginAction(formData: FormData) {
  const role = z.enum(ROLES).parse(formData.get("role"));
  try {
    await signIn("demo", { role, redirectTo: role === "field" ? "/report" : "/" });
  } catch (e) {
    if (e instanceof AuthError) redirect("/login?error=1");
    throw e; // NEXT_REDIRECT must propagate
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
