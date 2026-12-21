import { Body, Column, Container, Head, Html, Row, render, toPlainText } from "react-email";
import type { ReactNode } from "react";
import { formatReservationDate, type ReservationData } from "../../components/sites/nokto/reservation/validation";

const gold = "#fde68a";
const border = "1px solid #27272a";
const display = { fontFamily: "'Barlow Condensed', Arial, sans-serif", fontWeight: 700, lineHeight: 1.1 };
const labelStyle = { fontSize: 14, color: "#a1a1aa", marginBottom: 5 };
const linkStyle = { color: "#f5f5f4", textDecoration: "none" };

function Detail({ label, children, highlight }: { label: string; children: ReactNode; highlight?: boolean }) {
  return (
    <div style={{ borderBottom: border, padding: "16px 24px" }}>
      <div style={highlight ? { borderLeft: `3px solid ${gold}`, paddingLeft: 12 } : undefined}>
        <div style={labelStyle}>{label}</div>
        <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontWeight: highlight ? 400 : 600 }}>{children}</div>
      </div>
    </div>
  );
}

export async function buildBookingEmail(data: ReservationData) {
  const name = `${data.lastName} ${data.firstName}`;
  const date = formatReservationDate(data.date);
  const tel = `tel:${data.phone.replace(/[^+0-9]/g, "")}`;
  const html = await render(
    <Html lang="vi">
      <Head />
      <Body style={{ margin: 0, padding: "24px 12px", backgroundColor: "#09090b", color: "#f5f5f4", fontFamily: "'Be Vietnam Pro', Arial, sans-serif", lineHeight: 1.45 }}>
        <Container style={{ maxWidth: 600, backgroundColor: "#18181b", border, borderTop: `3px solid ${gold}`, tableLayout: "fixed" }}>
          <div style={{ ...display, padding: "20px 24px", fontSize: 32 }}>The Hot</div>
          <div style={{ padding: "24px 5%", backgroundColor: "#09090b", borderTop: border, borderBottom: border }}>
            <Row>
              {[["Ngày", date], ["Giờ", data.time], ["Số khách", data.guests]].map(([label, value], index) => (
                <Column key={label} width={index ? "27%" : "46%"} style={{ verticalAlign: "top", paddingLeft: index ? 8 : 0, borderLeft: index ? border : undefined }}>
                  <div style={labelStyle}>{label}</div>
                  <div style={{ ...display, fontSize: "clamp(20px, 5vw, 32px)", color: index === 1 ? gold : "#f5f5f4" }}>{value}</div>
                </Column>
              ))}
            </Row>
          </div>
          {data.locale === "en" && <div style={{ padding: "16px 24px" }}>Khách đặt từ bản tiếng Anh</div>}
          <Detail label="Họ tên">{name}</Detail>
          <Detail label="Điện thoại"><a style={linkStyle} href={tel}>{data.phone}</a></Detail>
          {data.email && <Detail label="Email"><a style={linkStyle} href={`mailto:${data.email}`}>{data.email}</a></Detail>}
          {data.notes.trim() && <Detail label="Ghi chú" highlight>{data.notes}</Detail>}
          <div style={{ padding: "20px 24px 24px" }}>
            <a href={tel} style={{ display: "block", backgroundColor: gold, padding: 14, textAlign: "center", fontWeight: 600, color: "#09090b", textDecoration: "none" }}>Gọi khách</a>
          </div>
        </Container>
      </Body>
    </Html>,
  );
  return { subject: `Đặt bàn: ${name}, ${data.guests} khách, ${date} ${data.time}`, html, text: toPlainText(html) };
}
