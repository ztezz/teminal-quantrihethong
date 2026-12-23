import type { Metadata } from "next";
import { Be_Vietnam_Pro, Dancing_Script } from "next/font/google";
import { Tet2027Client } from "./Tet2027Client";

const tetSans = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-tet-sans",
  display: "swap",
});

const tetScript = Dancing_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-tet-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Chúc Mừng Năm Mới 2027 · Tết Đinh Mùi",
  description:
    "Trang chào Tết Nguyên Đán Đinh Mùi 2027 với 2 giao diện Đỏ Son & Đêm Trăng Xanh, đồng hồ đếm ngược, trình phát đĩa than nhạc Xuân và hiệu ứng chuyển động.",
};

export default function Tet2027Page() {
  return (
    <div className={`${tetSans.variable} ${tetScript.variable}`}>
      <Tet2027Client />
    </div>
  );
}
