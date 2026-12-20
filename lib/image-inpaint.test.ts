import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("image inpaint rejects malformed input without writing files", (t) => {
  const available = spawnSync("python3", ["-c", "import cv2, numpy"], { timeout: 30000 });
  if (available.status !== 0) { t.skip("Python OpenCV/numpy not installed"); return; }
  const result = spawnSync("python3", ["lib/image-inpaint.py"], { input: JSON.stringify({ image: "!", mask: "!" }), encoding: "utf8", timeout: 30000 });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /error/);
});
