import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import {
  buildCssFilter,
  buildEditedFilename,
  clampCropRect,
  computeFitDimensions,
  DEFAULT_ADJUSTMENTS,
  formatBytes,
  parentDirFromPath,
} from "./client/image-editor";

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
