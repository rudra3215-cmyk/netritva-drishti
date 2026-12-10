import "server-only";
import { cookies } from "next/headers";
import { CAMPAIGN_COOKIE, getCampaignConfig } from "./campaign";

export async function currentCampaign() {
  const jar = await cookies();
  return getCampaignConfig(jar.get(CAMPAIGN_COOKIE)?.value);
}
