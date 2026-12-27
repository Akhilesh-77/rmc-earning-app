import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth/session";
import { signImageKitUrl } from "@/lib/imagekit/signer";

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path");
  if (!path || !path.startsWith("/") || path.includes("..")) {
    return NextResponse.json({ error: "Invalid media path." }, { status: 400 });
  }

  const user = await getRequestUser(request);
  if (!user && process.env.IMAGEKIT_PRIVATE_KEY) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const signed = signImageKitUrl(path, 300);
  return NextResponse.json(signed);
}
