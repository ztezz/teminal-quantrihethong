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

const DEFAULT_TITLE = "Chúc Mừng Năm Mới 2027 · Tết Đinh Mùi";
const DEFAULT_DESCRIPTION =
  "Trang chào Tết Nguyên Đán Đinh Mùi 2027 với 2 giao diện Đỏ Son & Đêm Trăng Xanh, đồng hồ đếm ngược, trình phát đĩa than nhạc Xuân và hiệu ứng chuyển động.";

type Tet2027PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function readSingleParam(
  value: string | string[] | undefined,
  maxLen: number,
): string {
  const first = Array.isArray(value) ? value[0] : value;
  if (!first) return "";
  return first.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export async function generateMetadata({
  searchParams,
}: Tet2027PageProps): Promise<Metadata> {
  const resolved = searchParams ? await searchParams : undefined;
  const to = readSingleParam(resolved?.to, 60);
  const msg = readSingleParam(resolved?.msg, 220);

  if (!to && !msg) {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
    };
  }

  return {
    title: to
      ? `Chúc Mừng Năm Mới 2027 gửi ${to} · Tết Đinh Mùi`
      : DEFAULT_TITLE,
    description:
      msg ||
      (to
        ? `Thiệp chúc Tết Đinh Mùi 2027 gửi ${to} — An Khang Thịnh Vượng, Vạn Sự Như Ý!`
        : DEFAULT_DESCRIPTION),
  };
}

export default function Tet2027Page() {
  return (
    <div className={`${tetSans.variable} ${tetScript.variable}`}>
      <Tet2027Client />
    </div>
  );
}
