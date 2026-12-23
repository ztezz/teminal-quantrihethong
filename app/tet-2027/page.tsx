import type { Metadata } from "next";
import { Tet2027Client } from "./Tet2027Client";

export const metadata: Metadata = {
  title: "Đếm Ngược Tết 2027 · Chúc Mừng Năm Mới Đinh Mùi",
  description:
    "Trang đếm ngược tới Tết Nguyên Đán Đinh Mùi 2027 kèm đồng hồ ngày giờ Việt Nam, trình phát nhạc Xuân và pháo hoa Chúc Mừng Năm Mới.",
};

export default function Tet2027Page() {
  return <Tet2027Client />;
}
