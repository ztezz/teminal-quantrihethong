import sys
import json
import base64
import os

os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = "4000000"
import cv2
import numpy as np

MAX_PIXELS = 4_000_000


def parse_int(value, default, minimum, maximum):
    if value is None:
        return default
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError("Tham số xử lý không hợp lệ.")
    parsed = int(round(value))
    if parsed < minimum or parsed > maximum:
        raise ValueError(f"Tham số phải nằm trong khoảng {minimum}..{maximum}.")
    return parsed


def decode_bytes(value):
    if not isinstance(value, str) or not value:
        raise ValueError("Dữ liệu ảnh hoặc vùng chọn trống.")
    return np.frombuffer(base64.b64decode(value, validate=True), dtype=np.uint8)


try:
    request = json.load(sys.stdin)
    if not isinstance(request, dict):
        raise ValueError("Yêu cầu không hợp lệ.")

    method_name = request.get("method", "telea")
    if method_name not in ("telea", "ns"):
        raise ValueError("Thuật toán phải là 'telea' hoặc 'ns'.")
    radius = parse_int(request.get("radius"), 5, 1, 30)
    dilate_px = parse_int(request.get("dilate"), 2, 0, 12)

    image = cv2.imdecode(decode_bytes(request.get("image")), cv2.IMREAD_UNCHANGED)
    mask_raw = cv2.imdecode(decode_bytes(request.get("mask")), cv2.IMREAD_UNCHANGED)
    if image is None or mask_raw is None:
        raise ValueError("Không thể giải mã ảnh hoặc vùng chọn.")

    height, width = image.shape[:2]
    if width <= 0 or height <= 0 or width * height > MAX_PIXELS:
        raise ValueError("Ảnh vượt quá giới hạn 4 triệu điểm ảnh.")
    if mask_raw.shape[:2] != (height, width):
        raise ValueError("Kích thước vùng chọn không khớp với ảnh.")

    # Extract binary mask from alpha channel (if RGBA) or intensity
    if mask_raw.ndim == 3 and mask_raw.shape[2] == 4:
        mask_gray = mask_raw[:, :, 3]
    elif mask_raw.ndim == 3:
        mask_gray = cv2.cvtColor(mask_raw, cv2.COLOR_BGR2GRAY)
    else:
        mask_gray = mask_raw

    mask = np.where(mask_gray > 20, 255, 0).astype(np.uint8)
    if not np.any(mask) or np.all(mask):
        raise ValueError("Hãy tô vùng cần xóa, không chọn toàn bộ ảnh.")

    if dilate_px > 0:
        kernel_size = dilate_px * 2 + 1
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kernel_size, kernel_size))
        mask = cv2.dilate(mask, kernel, iterations=1)
        if np.all(mask):
            raise ValueError("Vùng chọn quá lớn sau khi mở rộng viền.")

    has_alpha = image.ndim == 3 and image.shape[2] == 4
    if has_alpha:
        bgr = image[:, :, :3]
        alpha = image[:, :, 3]
    elif image.ndim == 2:
        bgr = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
        alpha = None
    elif image.ndim == 3 and image.shape[2] == 3:
        bgr = image
        alpha = None
    else:
        raise ValueError("Định dạng kênh màu ảnh không được hỗ trợ.")

    flag = cv2.INPAINT_NS if method_name == "ns" else cv2.INPAINT_TELEA
    inpainted_bgr = cv2.inpaint(bgr, mask, radius, flag)

    if has_alpha and alpha is not None:
        result = cv2.merge((inpainted_bgr[:, :, 0], inpainted_bgr[:, :, 1], inpainted_bgr[:, :, 2], alpha))
    else:
        result = inpainted_bgr

    ok, data = cv2.imencode(".png", result)
    if not ok:
        raise ValueError("Không thể xuất ảnh kết quả.")

    print(
        json.dumps(
            {
                "image": base64.b64encode(data).decode("ascii"),
                "width": int(width),
                "height": int(height),
                "hasAlpha": bool(has_alpha),
                "method": method_name,
                "radius": radius,
                "dilate": dilate_px,
            }
        )
    )
except Exception as exc:
    print(json.dumps({"error": str(exc)}, ensure_ascii=False), file=sys.stderr)
    sys.exit(1)
