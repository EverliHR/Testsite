import type { NextApiRequest, NextApiResponse } from "next";
import { getOAuthAvailability } from "@/utils/oauthConfig";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const availability = await getOAuthAvailability();

    return res.json({
      available: availability.roblox || availability.discord,
      oauthOnly: availability.oauthOnly,
      providers: {
        roblox: availability.roblox,
        discord: availability.discord,
      },
    });
  } catch (error) {
    console.error("Failed to check OAuth configuration:", error);
    return res.json({
      available: false,
      providers: { roblox: false, discord: false },
      oauthOnly: false,
    });
  }
}
