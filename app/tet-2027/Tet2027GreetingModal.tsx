"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  Link2,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import type { Tet2027Theme } from "./Tet2027SceneBackdrop";
import styles from "./tet-2027.module.css";

export interface PersonalizedTetGreeting {
  to: string;
  msg: string;
  from: string;
}

export const DEFAULT_PERSONAL_WISH =
  "Chúc năm mới Đinh Mùi 2027 An Khang Thịnh Vượng, Vạn Sự Như Ý, sức khỏe dồi dào và ngập tràn may mắn!";

const MAX_TO_LEN = 60;
const MAX_MSG_LEN = 220;
const MAX_FROM_LEN = 50;

const WISH_TEMPLATES: ReadonlyArray<{ label: string; text: string }> = [
  {
    label: "An Khang · Như Ý",
    text: "Chúc năm mới Đinh Mùi 2027 An Khang Thịnh Vượng, Vạn Sự Như Ý, bình an và hạnh phúc trọn vẹn!",
  },
  {
    label: "Tài Lộc · Công Danh",
    text: "Chúc năm mới công việc hanh thông, sự nghiệp bứt phá, tài lộc dồi dào và gặt hái thật nhiều thành công rực rỡ!",
  },
  {
    label: "Gia Đình · Sum Vầy",
    text: "Chúc cả gia đình năm mới mạnh khỏe, sum vầy ấm áp, ngập tràn tiếng cười và luôn bình an bên nhau!",
  },
  {
    label: "Ngắn Gọn · May Mắn",
    text: "Chúc Xuân Đinh Mùi 2027 thật nhiều sức khỏe, niềm vui mới và mọi dự định đều thuận buồm xuôi gió!",
  },
];

function sanitizeField(raw: string | null | undefined, maxLen: number): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

function encodeBase64UrlUtf8(text: string): string {
  try {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
  } catch {
    return "";
  }
}

function decodeBase64UrlUtf8(encoded: string): string {
  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + "=".repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

export function parsePersonalizedGreeting(search: string): PersonalizedTetGreeting | null {
  try {
    const params = new URLSearchParams(search);
    const to = sanitizeField(params.get("to"), MAX_TO_LEN);

    let msg = "";
    const presetRaw = params.get("p");
    const presetIdx = presetRaw ? Number.parseInt(presetRaw, 10) : NaN;
    if (
      Number.isInteger(presetIdx) &&
      presetIdx >= 1 &&
      presetIdx <= WISH_TEMPLATES.length
    ) {
      msg = WISH_TEMPLATES[presetIdx - 1].text;
    } else if (params.get("c")) {
      msg = sanitizeField(decodeBase64UrlUtf8(params.get("c") ?? ""), MAX_MSG_LEN);
    } else {
      msg = sanitizeField(params.get("m") ?? params.get("msg"), MAX_MSG_LEN);
    }

    const from = sanitizeField(params.get("f") ?? params.get("from"), MAX_FROM_LEN);
    if (!to && !msg) return null;
    return { to, msg, from };
  } catch {
    return null;
  }
}

export function buildPersonalizedGreetingSearch(options: {
  to: string;
  msg?: string;
  from?: string;
  theme?: Tet2027Theme | null;
}): string {
  const params = new URLSearchParams();
  const cleanTo = sanitizeField(options.to, MAX_TO_LEN);
  const cleanMsg = sanitizeField(options.msg, MAX_MSG_LEN);
  const cleanFrom = sanitizeField(options.from, MAX_FROM_LEN);

  if (cleanTo) params.set("to", cleanTo);

  if (cleanMsg && cleanMsg !== DEFAULT_PERSONAL_WISH) {
    const presetIndex = WISH_TEMPLATES.findIndex((tpl) => tpl.text === cleanMsg);
    if (presetIndex >= 0) {
      params.set("p", String(presetIndex + 1));
    } else {
      const compact = encodeBase64UrlUtf8(cleanMsg);
      const rawEncodedLen = encodeURIComponent(cleanMsg).length;
      if (compact && compact.length < rawEncodedLen) {
        params.set("c", compact);
      } else {
        params.set("m", cleanMsg);
      }
    }
  }

  if (cleanFrom) params.set("f", cleanFrom);
  if (options.theme === "blue") {
    params.set("theme", "blue");
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

export interface Tet2027GreetingModalProps {
  open: boolean;
  theme: Tet2027Theme;
  activeGreeting: PersonalizedTetGreeting | null;
  onClose: () => void;
  onApplyGreeting: (greeting: PersonalizedTetGreeting | null, targetTheme: Tet2027Theme) => void;
  onCelebrate?: (rockets: number) => void;
}

export function Tet2027GreetingModal(props: Tet2027GreetingModalProps) {
  if (!props.open) return null;
  return <Tet2027GreetingModalContent {...props} />;
}

function Tet2027GreetingModalContent({
  theme,
  activeGreeting,
  onClose,
  onApplyGreeting,
  onCelebrate,
}: Tet2027GreetingModalProps) {
  const [toName, setToName] = useState(() => activeGreeting?.to ?? "");
  const [wishMsg, setWishMsg] = useState(() => activeGreeting?.msg ?? "");
  const [fromName, setFromName] = useState(() => activeGreeting?.from ?? "");
  const [linkTheme, setLinkTheme] = useState<Tet2027Theme>(() => theme);
  const [copied, setCopied] = useState(false);

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copyTimerRef = useRef<number | null>(null);
  const toInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      toInputRef.current?.focus();
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const cleanTo = sanitizeField(toName, MAX_TO_LEN);
  const cleanMsg = sanitizeField(wishMsg, MAX_MSG_LEN);
  const cleanFrom = sanitizeField(fromName, MAX_FROM_LEN);
  const hasRecipient = cleanTo.length > 0;

  const shareUrl = useMemo(() => {
    if (!hasRecipient) return "";
    const search = buildPersonalizedGreetingSearch({
      to: cleanTo,
      msg: cleanMsg,
      from: cleanFrom,
      theme: linkTheme,
    });
    if (typeof window === "undefined") {
      return `/tet-2027${search}`;
    }
    return `${window.location.origin}/tet-2027${search}`;
  }, [hasRecipient, cleanTo, cleanMsg, cleanFrom, linkTheme]);

  const previewWish = cleanMsg || DEFAULT_PERSONAL_WISH;

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const tempInput = document.createElement("textarea");
        tempInput.value = shareUrl;
        tempInput.style.position = "fixed";
        tempInput.style.opacity = "0";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        success = true;
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      onCelebrate?.(2);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !navigator.share) return;
    try {
      await navigator.share({
        title: `Chúc Mừng Năm Mới 2027 gửi ${cleanTo}`,
        text: `🧧 Thiệp chúc Tết Đinh Mùi 2027 gửi ${cleanTo}: ${previewWish}`,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handlePreviewNow = () => {
    if (!hasRecipient) {
      toInputRef.current?.focus();
      return;
    }
    onApplyGreeting(
      {
        to: cleanTo,
        msg: cleanMsg,
        from: cleanFrom,
      },
      linkTheme,
    );
    onCelebrate?.(4);
    onClose();
  };

  const handleClearActive = () => {
    setToName("");
    setWishMsg("");
    setFromName("");
    onApplyGreeting(null, theme);
    onClose();
  };

  return (
    <div
      className={styles.xamBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tet-greeting-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`${styles.xamDialog} ${styles.greetingDialog} ${
          theme === "blue" ? styles.xamDialogBlue : styles.xamDialogRed
        }`}
      >
        <div className={styles.xamHeader}>
          <div className={styles.xamTitleGroup}>
            <span className={styles.xamTitleIcon} aria-hidden="true">
              <Send className="h-4 w-4" />
            </span>
            <div>
              <h2 id="tet-greeting-title" className={styles.xamTitle}>
                Tạo Lời Chúc Tết Cá Nhân Hóa
              </h2>
              <p className={styles.xamSubtitle}>
                Nhập tên người nhận & lời chúc để tạo link thiệp riêng gửi tặng đầu xuân Đinh Mùi 2027
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={styles.xamCloseBtn}
            aria-label="Đóng hộp thoại tạo lời chúc riêng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={styles.greetingForm}>
          {/* Recipient Name */}
          <div className={styles.greetingField}>
            <label htmlFor="tet-greeting-to" className={styles.greetingLabel}>
              Tên người nhận <span className={styles.greetingRequired}>*</span>
            </label>
            <input
              ref={toInputRef}
              id="tet-greeting-to"
              type="text"
              value={toName}
              maxLength={MAX_TO_LEN}
              onChange={(event) => {
                setToName(event.target.value);
                setCopied(false);
              }}
              placeholder="VD: Anh Minh, Chị Lan, Gia đình bác Tư..."
              className={styles.greetingInput}
            />
          </div>

          {/* Wish Message + Quick Templates */}
          <div className={styles.greetingField}>
            <div className={styles.greetingLabelRow}>
              <label htmlFor="tet-greeting-msg" className={styles.greetingLabel}>
                Lời chúc Tết (tùy chọn)
              </label>
              <span className={styles.greetingCounter}>
                {wishMsg.length}/{MAX_MSG_LEN}
              </span>
            </div>
            <textarea
              id="tet-greeting-msg"
              rows={3}
              value={wishMsg}
              maxLength={MAX_MSG_LEN}
              onChange={(event) => {
                setWishMsg(event.target.value);
                setCopied(false);
              }}
              placeholder="Để trống sẽ tự động hiện lời chúc Đinh Mùi 2027 mặc định..."
              className={styles.greetingTextarea}
            />
            <div className={styles.greetingQuickRow} aria-label="Gợi ý câu chúc nhanh">
              {WISH_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setWishMsg(tpl.text);
                    setCopied(false);
                  }}
                  className={styles.greetingQuickChip}
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{tpl.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Sender + Link Theme */}
          <div className={styles.greetingTwoCol}>
            <div className={styles.greetingField}>
              <label htmlFor="tet-greeting-from" className={styles.greetingLabel}>
                Người gửi (tùy chọn)
              </label>
              <input
                id="tet-greeting-from"
                type="text"
                value={fromName}
                maxLength={MAX_FROM_LEN}
                onChange={(event) => {
                  setFromName(event.target.value);
                  setCopied(false);
                }}
                placeholder="VD: Thái, Team IT..."
                className={styles.greetingInput}
              />
            </div>

            <div className={styles.greetingField}>
              <span className={styles.greetingLabel}>Giao diện khi mở link</span>
              <div className={styles.greetingThemeToggle} role="group" aria-label="Chọn giao diện link">
                <button
                  type="button"
                  onClick={() => {
                    setLinkTheme("red");
                    setCopied(false);
                  }}
                  aria-pressed={linkTheme === "red"}
                  className={`${styles.greetingThemeBtn} ${
                    linkTheme === "red" ? styles.greetingThemeBtnActive : ""
                  }`}
                >
                  <span className={`${styles.themeSwatch} ${styles.swatchRed}`} aria-hidden="true" />
                  <span>Mẫu Đỏ</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLinkTheme("blue");
                    setCopied(false);
                  }}
                  aria-pressed={linkTheme === "blue"}
                  className={`${styles.greetingThemeBtn} ${
                    linkTheme === "blue" ? styles.greetingThemeBtnActive : ""
                  }`}
                >
                  <span className={`${styles.themeSwatch} ${styles.swatchBlue}`} aria-hidden="true" />
                  <span>Mẫu Xanh</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Greeting Preview */}
          <div className={styles.greetingPreviewBox}>
            <span className={styles.greetingPreviewTag}>Xem trước câu chào dưới tiêu đề</span>
            <p className={styles.greetingPreviewHeadline}>
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Kính chúc{" "}
                <strong className={styles.greetingPreviewName}>
                  {cleanTo || "Tên Người Nhận"}
                </strong>
              </span>
            </p>
            <p className={styles.greetingPreviewMsg}>{previewWish}</p>
            {cleanFrom && (
              <p className={styles.greetingPreviewFrom}>— Từ {cleanFrom}</p>
            )}
          </div>

          {/* Generated Link Output */}
          <div className={styles.greetingLinkBox}>
            <div className={styles.greetingLinkHeader}>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Link chúc Tết cá nhân hóa</span>
            </div>
            <div className={styles.greetingLinkRow}>
              <input
                type="text"
                readOnly
                value={
                  shareUrl ||
                  "Nhập tên người nhận để xuất link dạng /tet-2027?to=TenNguoiNhan"
                }
                aria-label="Đường dẫn lời chúc Tết cá nhân hóa"
                onFocus={(event) => {
                  if (shareUrl) event.currentTarget.select();
                }}
                className={styles.greetingLinkInput}
              />
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                disabled={!hasRecipient}
                className={styles.xamPrimaryBtn}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Sao chép link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className={styles.greetingFooterActions}>
            <button
              type="button"
              onClick={handlePreviewNow}
              disabled={!hasRecipient}
              className={styles.xamSecondaryBtn}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>Xem thử ngay trên trang</span>
            </button>

            {canNativeShare && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                disabled={!hasRecipient}
                className={styles.xamSecondaryBtn}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>Chia sẻ nhanh</span>
              </button>
            )}

            {activeGreeting && (
              <button
                type="button"
                onClick={handleClearActive}
                className={styles.greetingClearBtn}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xóa lời chúc đang mở</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
