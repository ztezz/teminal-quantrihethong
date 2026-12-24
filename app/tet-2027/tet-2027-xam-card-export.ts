import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import type { Tet2027XamStick } from "./tet-2027-xam-data";
import type {
  DailyFortuneInsight,
  DailyXamRecord,
  DailyZodiacInsight,
} from "./tet-2027-xam-daily";

export interface ExportXamCardOptions {
  stick: Tet2027XamStick;
  theme: Tet2027Theme;
  record?: DailyXamRecord | null;
  dailyInsight?: DailyFortuneInsight | null;
  zodiacInsight?: DailyZodiacInsight | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function downloadXamCardPng(options: ExportXamCardOptions): boolean {
  if (typeof document === "undefined") return false;
  const { stick, theme, record, dailyInsight, zodiacInsight } = options;

  const W = 1080;
  const H = 1560;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const isBlue = theme === "blue";

  // 1. Rich Imperial Background Gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (isBlue) {
    bg.addColorStop(0, "#0b1a3d");
    bg.addColorStop(0.5, "#10285a");
    bg.addColorStop(1, "#07122b");
  } else {
    bg.addColorStop(0, "#5c0910");
    bg.addColorStop(0.5, "#7f1118");
    bg.addColorStop(1, "#3b0509");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient gold radial glow
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.28, 40, W * 0.5, H * 0.34, 620);
  glow.addColorStop(0, isBlue ? "rgba(253, 224, 71, 0.22)" : "rgba(251, 191, 36, 0.24)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Ornate Double Golden Frame
  ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 34);
  ctx.stroke();

  ctx.strokeStyle = "rgba(253, 224, 71, 0.32)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 58, 58, W - 116, H - 116, 24);
  ctx.stroke();

  // Corner gold accents
  const corners = [
    [82, 82],
    [W - 82, 82],
    [82, H - 82],
    [W - 82, H - 82],
  ] as const;
  ctx.fillStyle = "#fde047";
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Header
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(254, 240, 138, 0.88)";
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    record ? "XIN XĂM HÔM NAY · ĐINH MÙI 2027" : "XIN XĂM ĐẦU NĂM · ĐINH MÙI 2027",
    W / 2,
    126,
  );

  if (record) {
    ctx.fillStyle = "rgba(255, 247, 224, 0.85)";
    ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
    const dateLine = `${record.solarLabel}${record.lunarLabel ? `  ·  ÂL ${record.lunarLabel}` : ""}`;
    ctx.fillText(dateLine, W / 2, 168);
  }

  // 4. Fortune Stick Hero Badge
  const heroY = 205;
  const heroH = 232;
  drawRoundedRect(ctx, 96, heroY, W - 192, heroH, 26);
  const heroBg = ctx.createLinearGradient(96, heroY, W - 96, heroY + heroH);
  heroBg.addColorStop(0, "rgba(251, 191, 36, 0.2)");
  heroBg.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  ctx.fillStyle = heroBg;
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.56)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#fde047";
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`QUẺ SỐ ${stick.code}`, W / 2, heroY + 56);

  ctx.fillStyle = "#fffbeb";
  ctx.font = '800 50px Georgia, "Times New Roman", serif';
  ctx.fillText(stick.title, W / 2, heroY + 126);

  // Rank pill
  const rankW = 290;
  const rankH = 48;
  drawRoundedRect(ctx, W / 2 - rankW / 2, heroY + 154, rankW, rankH, 24);
  ctx.fillStyle =
    stick.rank === "THƯỢNG THƯỢNG"
      ? "rgba(234, 179, 8, 0.36)"
      : "rgba(253, 224, 71, 0.2)";
  ctx.fill();
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fef08a";
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(stick.rank, W / 2, heroY + 186);

  // Vermilion Temple Seal if Keo confirmed
  if (record?.keoResult === "ung") {
    ctx.save();
    ctx.translate(W - 178, heroY + 64);
    ctx.rotate(-0.14);
    drawRoundedRect(ctx, -64, -36, 128, 72, 10);
    ctx.fillStyle = "rgba(185, 28, 28, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#fef2f2";
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("ĐÃ ỨNG", 0, -4);
    ctx.fillText("KEO", 0, 22);
    ctx.restore();
  }

  // 5. Four-line Poem Box
  let cursorY = heroY + heroH + 34;
  const poemH = 248;
  drawRoundedRect(ctx, 96, cursorY, W - 192, poemH, 24);
  ctx.fillStyle = "rgba(0, 0, 0, 0.26)";
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#fef3c7";
  ctx.font = 'italic 600 32px Georgia, "Times New Roman", serif';
  stick.poem.forEach((line, idx) => {
    ctx.fillText(line, W / 2, cursorY + 58 + idx * 48);
  });

  cursorY += poemH + 30;

  // 6. Daily Energy Dashboard OR Summary
  if (dailyInsight) {
    const dashH = 264;
    drawRoundedRect(ctx, 96, cursorY, W - 192, dashH, 24);
    ctx.fillStyle = "rgba(251, 191, 36, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.42)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(253, 224, 71, 0.85)";
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("VẬN KHÍ HÔM NAY", 132, cursorY + 46);

    ctx.fillStyle = "#fef08a";
    ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(dailyInsight.moodLabel, 132, cursorY + 86);

    ctx.textAlign = "right";
    ctx.fillStyle = "#fde047";
    ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${dailyInsight.overallScore}`, W - 186, cursorY + 84);
    ctx.fillStyle = "rgba(254, 243, 199, 0.72)";
    ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("/100", W - 130, cursorY + 84);

    // 4 bars (2x2)
    const metrics = [
      { label: "Công việc", val: dailyInsight.workScore },
      { label: "Tài lộc", val: dailyInsight.wealthScore },
      { label: "Tình cảm", val: dailyInsight.loveScore },
      { label: "Sức khỏe", val: dailyInsight.healthScore },
    ];
    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 132 + col * 424;
      const by = cursorY + 128 + row * 64;
      const bw = 392;

      ctx.textAlign = "left";
      ctx.fillStyle = "#fff7ed";
      ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(m.label, bx, by);

      ctx.textAlign = "right";
      ctx.fillStyle = "#fde68a";
      ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${m.val}%`, bx + bw, by);

      drawRoundedRect(ctx, bx, by + 12, bw, 14, 7);
      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.fill();

      drawRoundedRect(ctx, bx, by + 12, Math.max(20, (bw * m.val) / 100), 14, 7);
      const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      barGrad.addColorStop(0, "#f59e0b");
      barGrad.addColorStop(1, "#fde047");
      ctx.fillStyle = barGrad;
      ctx.fill();
    });

    cursorY += dashH + 26;
  }

  // 7. Key Guidance & Zodiac Card
  const guideH = zodiacInsight ? 280 : 210;
  drawRoundedRect(ctx, 96, cursorY, W - 192, guideH, 24);
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  let textY = cursorY + 46;
  const maxTextW = W - 264;

  if (dailyInsight) {
    ctx.fillStyle = "#fde047";
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`⏰ Giờ hoàng đạo: ${dailyInsight.goldenHours}`, 132, textY);
    textY += 42;

    ctx.fillStyle = "#fffbeb";
    ctx.font = '600 23px "Segoe UI", system-ui, sans-serif';
    const doLines = wrapTextLines(ctx, `✨ Nên làm: ${dailyInsight.doToday}`, maxTextW, 2);
    for (const line of doLines) {
      ctx.fillText(line, 132, textY);
      textY += 34;
    }
    textY += 8;
  } else {
    ctx.fillStyle = "#fffbeb";
    ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
    const sumLines = wrapTextLines(ctx, stick.summary, maxTextW, 3);
    for (const line of sumLines) {
      ctx.fillText(line, 132, textY);
      textY += 36;
    }
    textY += 10;
  }

  if (zodiacInsight) {
    ctx.fillStyle = "#fcd34d";
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `${zodiacInsight.userZodiac.emoji} Tuổi ${zodiacInsight.userZodiac.canChi} (Mệnh ${zodiacInsight.userZodiac.element}) · ${zodiacInsight.relationLabel}`,
      132,
      textY,
    );
    textY += 36;
    ctx.fillStyle = "rgba(255, 247, 224, 0.9)";
    ctx.font = '500 21px "Segoe UI", system-ui, sans-serif';
    const zLines = wrapTextLines(ctx, zodiacInsight.advice, maxTextW, 2);
    for (const line of zLines) {
      ctx.fillText(line, 132, textY);
      textY += 30;
    }
  }

  cursorY += guideH + 26;

  // 8. Lucky Strip
  const luckyNum = zodiacInsight ? zodiacInsight.luckyNumbers : stick.luckyNumbers;
  const luckyCol = zodiacInsight ? zodiacInsight.luckyColor : stick.luckyColor;
  const luckyDir = zodiacInsight ? zodiacInsight.luckyDirection : stick.luckyDirection;

  ctx.textAlign = "center";
  ctx.fillStyle = "#fef08a";
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `Số may mắn: ${luckyNum}   ·   Hướng tốt: ${luckyDir}`,
    W / 2,
    Math.min(cursorY + 26, H - 142),
  );
  ctx.fillStyle = "rgba(254, 243, 199, 0.85)";
  ctx.font = '600 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `Màu hợp: ${luckyCol}`,
    W / 2,
    Math.min(cursorY + 60, H - 106),
  );

  // Footer watermark
  ctx.fillStyle = "rgba(253, 224, 71, 0.62)";
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("Tết Đinh Mùi 2027 · Vạn Sự Như Ý · An Khang Thịnh Vượng", W / 2, H - 68);

  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  const datePart = record ? record.dateKey : "2027";
  link.download = `xin-xam-${datePart}-que-${stick.code}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
