import { NextResponse } from "next/server";
import { seedDatabase } from "@/scripts/seed";

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const result = await seedDatabase({ days: 90 });

  return NextResponse.json({
    merchants: result.merchants,
    days: result.days,
    scenarios: result.scenarios,
  });
}
