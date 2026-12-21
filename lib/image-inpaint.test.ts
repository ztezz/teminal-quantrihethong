import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import {
  buildCssFilter,
  buildEditedFilename,
  clampCropRect,
  computeFitDimensions,
  DEFAULT_ADJUSTMENTS,
  eraseMatchingColorPixels,
  formatBytes,
  hitTestAnnotations,
  interpolateStrokePoints,
  moveAnnotation,
  parentDirFromPath,
  type AnnotationLayer,
} from "./client/image-editor";
import { inspectImageMetadata } from "./client/image-exif";
import { buildZipBytes, crc32 } from "./client/zip-store";

function findPythonWithOpenCv(): string | null {
  const candidates = process.env.PYTHON_PATH
    ? [process.env.PYTHON_PATH]
    : process.platform === "win32"
      ? ["python", "python3"]
      : ["python3", "python"];
  for (const bin of candidates) {
    const probe = spawnSync(bin, ["-c", "import cv2, numpy"], { timeout: 15000 });
    if (probe.status === 0) return bin;
  }
  return null;
}

test("image inpaint rejects malformed input without writing files", (t) => {
  const python = findPythonWithOpenCv();
  if (!python) {
    t.skip("Python OpenCV/numpy not installed");
    return;
  }
  const result = spawnSync(python, ["lib/image-inpaint.py"], {
    input: JSON.stringify({ image: "!", mask: "!" }),
    encoding: "utf8",
    timeout: 30000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /error/);
});

test("image inpaint supports telea/ns, radius/dilate, and preserves PNG alpha channel", (t) => {
  const python = findPythonWithOpenCv();
  if (!python) {
    t.skip("Python OpenCV/numpy not installed");
    return;
  }

  // Generate a 32x32 BGRA PNG with transparent corner and a small red mask dot
  const gen = spawnSync(
    python,
    [
      "-c",
      [
        "import base64, json, cv2, numpy as np",
        "img = np.zeros((32, 32, 4), dtype=np.uint8)",
        "img[:, :, :3] = (200, 120, 40)",
        "img[:, :, 3] = 255",
        "img[:8, :8, 3] = 0",
        "img[14:18, 14:18, :3] = (0, 0, 255)",
        "mask = np.zeros((32, 32, 4), dtype=np.uint8)",
        "mask[14:18, 14:18, 2] = 255",
        "mask[14:18, 14:18, 3] = 255",
        "_, img_b = cv2.imencode('.png', img)",
        "_, mask_b = cv2.imencode('.png', mask)",
        "print(json.dumps({'image': base64.b64encode(img_b).decode(), 'mask': base64.b64encode(mask_b).decode()}))",
      ].join("\n"),
    ],
    { encoding: "utf8", timeout: 15000 },
  );
  assert.equal(gen.status, 0, gen.stderr);
  const fixture = JSON.parse(gen.stdout) as { image: string; mask: string };

  for (const method of ["telea", "ns"] as const) {
    const run: SpawnSyncReturns<string> = spawnSync(python, ["lib/image-inpaint.py"], {
      input: JSON.stringify({
        image: fixture.image,
        mask: fixture.mask,
        method,
        radius: 6,
        dilate: 2,
      }),
      encoding: "utf8",
      timeout: 30000,
    });
    assert.equal(run.status, 0, run.stderr);
    const out = JSON.parse(run.stdout) as {
      image: string;
      width: number;
      height: number;
      hasAlpha: boolean;
      method: string;
      radius: number;
      dilate: number;
    };
    assert.equal(out.width, 32);
    assert.equal(out.height, 32);
    assert.equal(out.hasAlpha, true);
    assert.equal(out.method, method);
    assert.equal(out.radius, 6);
    assert.equal(out.dilate, 2);

    // Verify transparent top-left corner preserved alpha = 0
    const verify: SpawnSyncReturns<string> = spawnSync(
      python,
      [
        "-c",
        "import sys, base64, cv2, numpy as np; arr = cv2.imdecode(np.frombuffer(base64.b64decode(sys.stdin.read()), np.uint8), cv2.IMREAD_UNCHANGED); assert arr.shape == (32, 32, 4); assert int(arr[2, 2, 3]) == 0; assert int(arr[20, 20, 3]) == 255",
      ],
      { input: out.image, encoding: "utf8", timeout: 15000 },
    );
    assert.equal(verify.status, 0, verify.stderr);
  }
});

test("client image editor helpers calculate fit dimensions, crop rects, filenames, and CSS filters", () => {
  const fit = computeFitDimensions(4000, 3000, 4_000_000);
  assert.equal(fit.scaled, true);
  assert.ok(fit.width * fit.height <= 4_000_000);
  assert.ok(Math.abs(fit.width / fit.height - 4 / 3) < 0.01);

  const unchanged = computeFitDimensions(1200, 800, 4_000_000);
  assert.deepEqual(unchanged, { width: 1200, height: 800, scaled: false });

  assert.equal(buildEditedFilename("folder/my photo?.png", "image/webp"), "my-photo-edited.webp");
  assert.equal(buildEditedFilename("banner-edited.jpg", "image/jpeg"), "banner-edited.jpg");
  assert.equal(parentDirFromPath("uploads/2026/shot.png"), "uploads/2026");
  assert.equal(parentDirFromPath("shot.png"), "");
  assert.equal(formatBytes(1536), "1.5 KB");

  assert.equal(buildCssFilter(DEFAULT_ADJUSTMENTS), "none");
  assert.equal(
    buildCssFilter({ brightness: 20, contrast: -10, saturation: 15, grayscale: 50, sharpen: 0 }),
    "brightness(120%) contrast(90%) saturate(115%) grayscale(50%)",
  );

  const clamped = clampCropRect({ x: 900, y: 900, width: 300, height: 300 }, 1000, 1000, 16 / 9);
  assert.ok(clamped.x + clamped.width <= 1000);
  assert.ok(clamped.y + clamped.height <= 1000);
  assert.ok(Math.abs(clamped.width / clamped.height - 16 / 9) < 0.05);
});

test("zip-store builds valid PKZIP archive with CRC32 and deduplicated filenames", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);

  const bytes = buildZipBytes([
    { name: "photo.webp", data: new TextEncoder().encode("alpha-content") },
    { name: "photo.webp", data: new TextEncoder().encode("beta-content") },
    { name: "ảnh-đẹp.png", data: new Uint8Array([1, 2, 3, 4]) },
  ]);

  // Verify PKZIP signatures
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(bytes.length - 12, true), 3);

  // If Python is installed, verify Python's standard zipfile module validates & reads every entry
  const python = findPythonWithOpenCv();
  if (python) {
    const check: SpawnSyncReturns<string> = spawnSync(
      python,
      [
        "-c",
        [
          "import sys, io, zipfile, json",
          "data = sys.stdin.buffer.read()",
          "with zipfile.ZipFile(io.BytesIO(data), 'r') as zf:",
          "    assert zf.testzip() is None",
          "    out = {name: zf.read(name).decode('latin1') for name in zf.namelist()}",
          "print(json.dumps(out))",
        ].join("\n"),
      ],
      { input: Buffer.from(bytes), encoding: "utf8", timeout: 15000 },
    );
    assert.equal(check.status, 0, check.stderr);
    const parsed = JSON.parse(check.stdout) as Record<string, string>;
    assert.equal(parsed["photo.webp"], "alpha-content");
    assert.equal(parsed["photo-2.webp"], "beta-content");
    assert.ok("ảnh-đẹp.png" in parsed);
  }
});

test("image-exif inspects PNG text chunks and JPEG EXIF/GPS tags safely", () => {
  // Build minimal PNG with tEXt chunk ("Software\0TestCamera")
  const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const textPayload = new TextEncoder().encode("Software\0TestCamera");
  const chunk = new Uint8Array(12 + textPayload.length);
  const cv = new DataView(chunk.buffer);
  cv.setUint32(0, textPayload.length, false);
  chunk.set(new TextEncoder().encode("tEXt"), 4);
  chunk.set(textPayload, 8);
  const pngBuf = new Uint8Array(pngSig.length + chunk.length);
  pngBuf.set(pngSig, 0);
  pngBuf.set(chunk, pngSig.length);

  const pngReport = inspectImageMetadata(pngBuf.buffer);
  assert.equal(pngReport.format, "PNG");
  assert.equal(pngReport.hasMetadata, true);
  assert.equal(pngReport.hasGps, false);
  assert.equal(pngReport.entries[0]?.label, "Software");
  assert.equal(pngReport.entries[0]?.value, "TestCamera");

  // Build minimal JPEG with APP1 Exif TIFF header (II little-endian, Make='Cam', GPS pointer)
  const jpeg = new Uint8Array(128);
  const jv = new DataView(jpeg.buffer);
  jpeg[0] = 0xff;
  jpeg[1] = 0xd8;
  jpeg[2] = 0xff;
  jpeg[3] = 0xe1;
  jv.setUint16(4, 100, false); // APP1 length
  jpeg.set(new TextEncoder().encode("Exif\0\0"), 6);
  const tiff = 12;
  jpeg.set(new TextEncoder().encode("II"), tiff);
  jv.setUint16(tiff + 2, 42, true);
  jv.setUint32(tiff + 4, 8, true); // IFD0 at tiff+8
  const ifd0 = tiff + 8;
  jv.setUint16(ifd0, 2, true); // 2 entries
  // Entry 1: Make (0x010F), ASCII (2), count 4, inline "Cam\0"
  jv.setUint16(ifd0 + 2, 0x010f, true);
  jv.setUint16(ifd0 + 4, 2, true);
  jv.setUint32(ifd0 + 6, 4, true);
  jpeg.set(new TextEncoder().encode("Cam\0"), ifd0 + 10);
  // Entry 2: GPSInfoIFDPointer (0x8825), LONG (4), count 1, offset 44
  jv.setUint16(ifd0 + 14, 0x8825, true);
  jv.setUint16(ifd0 + 16, 4, true);
  jv.setUint32(ifd0 + 18, 1, true);
  jv.setUint32(ifd0 + 22, 44, true);
  // GPS IFD at tiff+44 with 1 entry (GPSLatitudeRef 'N')
  const gps = tiff + 44;
  jv.setUint16(gps, 1, true);
  jv.setUint16(gps + 2, 0x0001, true);
  jv.setUint16(gps + 4, 2, true);
  jv.setUint32(gps + 6, 2, true);
  jpeg.set(new TextEncoder().encode("N\0"), gps + 10);

  const jpegReport = inspectImageMetadata(jpeg.buffer);
  assert.equal(jpegReport.format, "JPEG");
  assert.equal(jpegReport.hasMetadata, true);
  assert.equal(jpegReport.hasGps, true);
  assert.ok(jpegReport.entries.some((e) => e.key === "Make" && e.value === "Cam"));
});

test("magic wand flood-erase, clone interpolation, and editable annotation layers work accurately", () => {
  // 4x4 white image with a black 2x2 center square
  const rgba = new Uint8ClampedArray(4 * 4 * 4);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const i = (y * 4 + x) * 4;
      const isCenter = x >= 1 && x <= 2 && y >= 1 && y <= 2;
      rgba[i] = isCenter ? 0 : 255;
      rgba[i + 1] = isCenter ? 0 : 255;
      rgba[i + 2] = isCenter ? 0 : 255;
      rgba[i + 3] = 255;
    }
  }
  const erased = eraseMatchingColorPixels(rgba, 4, 4, 0, 0, 10, true, 0);
  assert.equal(erased, 12); // 16 - 4 center black pixels
  assert.equal(rgba[3], 0); // corner erased
  assert.equal(rgba[(1 * 4 + 1) * 4 + 3], 255); // center untouched

  // Clone stroke interpolation
  const pts = interpolateStrokePoints(0, 0, 100, 0, 25);
  assert.equal(pts.length, 4);
  assert.deepEqual(pts[3], { x: 100, y: 0 });

  // Annotation layers hit-testing & moving
  const layers: AnnotationLayer[] = [
    { id: "a1", type: "arrow", x1: 10, y1: 10, x2: 110, y2: 10, color: "#ef4444", strokeWidth: 4 },
    { id: "s1", type: "step", x: 60, y: 60, stepNumber: 1, color: "#0ea5e9", radius: 18 },
  ];
  assert.equal(hitTestAnnotations(layers, 62, 62), "s1");
  assert.equal(hitTestAnnotations(layers, 50, 11), "a1");
  assert.equal(hitTestAnnotations(layers, 300, 300), null);

  const moved = moveAnnotation(layers[1], 15, -10);
  assert.equal(moved.type, "step");
  if (moved.type === "step") {
    assert.equal(moved.x, 75);
    assert.equal(moved.y, 50);
  }
});
