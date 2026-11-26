import assert from "node:assert/strict";
import { buildHorizontalLineSeries } from "../src/utils/rulingSeries.mjs";

const validSeries = buildHorizontalLineSeries({
  startX: 0,
  endX: 15,
  count: 24,
  startY: 1,
  endY: null,
  spacing: 0.8,
  pageWidth: 15,
  pageHeight: 20,
});

assert.equal(validSeries.error, "");
assert.equal(validSeries.lines.length, 24);
assert.deepEqual(validSeries.lines[0], { x1: 0, y1: 1, x2: 15, y2: 1 });
assert.deepEqual(validSeries.lines.at(-1), { x1: 0, y1: 19.4, x2: 15, y2: 19.4 });

const localizedSpacing = buildHorizontalLineSeries({
  startX: "0",
  endX: "15",
  count: "24",
  startY: "1",
  endY: "",
  spacing: "0,8 cm",
  pageWidth: 15,
  pageHeight: 20,
});

assert.equal(localizedSpacing.error, "");
assert.equal(localizedSpacing.lines.length, 24);
assert.equal(localizedSpacing.lines.at(-1).y1, 19.4);

const zeroWidthSeries = buildHorizontalLineSeries({
  startX: 0,
  endX: 0,
  count: 24,
  startY: 0,
  endY: null,
  spacing: 0.8,
  pageWidth: 15,
  pageHeight: 20,
});

assert.match(zeroWidthSeries.error, /must be different/);
assert.deepEqual(zeroWidthSeries.lines, []);

const outsidePageSeries = buildHorizontalLineSeries({
  startX: 0,
  endX: 15,
  count: 26,
  startY: 1,
  endY: null,
  spacing: 0.8,
  pageWidth: 15,
  pageHeight: 20,
});

assert.match(outsidePageSeries.error, /outside the 20 cm page/);
assert.deepEqual(outsidePageSeries.lines, []);

const rangedSeries = buildHorizontalLineSeries({
  startX: 1,
  endX: 14,
  count: 3,
  startY: 2,
  endY: 4,
  spacing: "",
  pageWidth: 15,
  pageHeight: 20,
});

assert.equal(rangedSeries.error, "");
assert.deepEqual(rangedSeries.lines.map((line) => line.y1), [2, 3, 4]);

const duplicateSeries = buildHorizontalLineSeries({
  startX: 0,
  endX: 15,
  count: 2,
  startY: 0,
  endY: 0,
  spacing: "",
  pageWidth: 15,
  pageHeight: 20,
});

assert.match(duplicateSeries.error, /must be different/);
assert.deepEqual(duplicateSeries.lines, []);

console.log("Ruling series tests passed.");
