import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { expect, it } from "vitest";
import nextConfig from "../../next.config";

it("permanently redirects the former Vietnamese FAQ URL", async () => {
  const response = await unstable_getResponseFromNextConfig({
    url: "https://thehot.vn/hoi-dap",
    nextConfig,
  });

  expect(response.status).toBe(301);
  expect(new URL(response.headers.get("location")!).pathname).toBe("/faq");
});
