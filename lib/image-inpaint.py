import sys, json, base64, os
os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = "4000000"
import cv2
import numpy as np

try:
    request = json.load(sys.stdin)
    def decode(value):
        return np.frombuffer(base64.b64decode(value, validate=True), dtype=np.uint8)
    image = cv2.imdecode(decode(request['image']), cv2.IMREAD_COLOR)
    mask = cv2.imdecode(decode(request['mask']), cv2.IMREAD_GRAYSCALE)
    if image is None or mask is None or image.shape[:2] != mask.shape or image.shape[0] * image.shape[1] > 4000000:
        raise ValueError('Ảnh hoặc vùng chọn không hợp lệ.')
    mask = np.where(mask > 20, 255, 0).astype(np.uint8)
    if not np.any(mask) or np.all(mask):
        raise ValueError('Hãy tô vùng cần xóa, không chọn toàn bộ ảnh.')
    result = cv2.inpaint(image, mask, 3, cv2.INPAINT_TELEA)
    ok, data = cv2.imencode('.png', result)
    if not ok: raise ValueError('Không thể xuất ảnh.')
    print(json.dumps({'image': base64.b64encode(data).decode('ascii')}))
except Exception as exc:
    print(json.dumps({'error': str(exc)}, ensure_ascii=False), file=sys.stderr)
    sys.exit(1)
