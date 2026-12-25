import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllEnvs());

it.each([
  {
    gaId: "G-TEST123456",
    viBody: "Website lưu các cookie do Google Analytics tạo để phục vụ thống kê (xem mục Google Analytics). Website cũng lưu trong trình duyệt thời điểm phần giới thiệu logo và tiếng cụng ly ở nút đặt bàn phát gần nhất, để mỗi thứ chỉ phát một lần trong 24 giờ. Nội dung biểu mẫu chỉ nằm trên trang đang mở.",
    enBody: "The website stores Google Analytics cookies in your browser (see Google Analytics). It also stores the time the logo intro and the booking button's clink sound last played, so each plays only once every 24 hours. Your form entries stay on the open page.",
  },
  {
    gaId: "",
    viBody: "Website không đặt cookie. Website lưu trong trình duyệt thời điểm phần giới thiệu logo và tiếng cụng ly ở nút đặt bàn phát gần nhất, để mỗi thứ chỉ phát một lần trong 24 giờ. Nội dung biểu mẫu chỉ nằm trên trang đang mở.",
    enBody: "The website sets no cookies. It stores the time the logo intro and the booking button's clink sound last played in your browser, so each plays only once every 24 hours. Your form entries stay on the open page.",
  },
])("explains cookies and audio playback storage in both languages with GA ID '$gaId'", async ({ gaId, viBody, enBody }) => {
  vi.stubEnv("NEXT_PUBLIC_GA_ID", gaId);
  vi.resetModules();
  const { legalContent } = await import("./content");

  expect.soft(legalContent.vi.privacy.updated).toBe("25 tháng 12, 2026");
  expect.soft(legalContent.vi.privacy.sections).toContainEqual({ title: "Cookie và lưu trữ trên trình duyệt", body: viBody });
  expect.soft(legalContent.en.privacy.updated).toBe("25 December 2026");
  expect.soft(legalContent.en.privacy.sections).toContainEqual({ title: "Cookies and browser storage", body: enBody });
});
