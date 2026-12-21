import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const localize = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const response = localize(request);
  const location = response.headers.get("location");
  return location ? NextResponse.redirect(location, 308) : response;
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
