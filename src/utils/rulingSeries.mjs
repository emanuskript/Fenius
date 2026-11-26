const DEFAULT_MAX_LINES = 500;
const DEFAULT_SNAP_STEP_CM = 0.1;
const BOUNDS_TOLERANCE = 1e-9;

function parseMeasurement(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/\s*cm$/, "")
    .replace(",", ".");

  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function snapMeasurement(value, step) {
  return Number((Math.round(value / step) * step).toFixed(4));
}

function resultWithError(error) {
  return { error, lines: [] };
}

function lineResultWithError(error) {
  return { error, line: null };
}

export function buildLineSegment({
  x1,
  y1,
  x2,
  y2,
  pageWidth,
  pageHeight,
  snapStep = DEFAULT_SNAP_STEP_CM,
}) {
  const coordinates = [x1, y1, x2, y2].map(parseMeasurement);
  const width = parseMeasurement(pageWidth);
  const height = parseMeasurement(pageHeight);
  const normalizedSnapStep = parseMeasurement(snapStep);

  if (
    coordinates.some((coordinate) => coordinate === null) ||
    width === null ||
    height === null ||
    normalizedSnapStep === null ||
    normalizedSnapStep <= 0
  ) {
    return lineResultWithError("Enter valid numeric coordinates for the line.");
  }

  const [startX, startY, endX, endY] = coordinates;
  if (startX < 0 || startX > width || endX < 0 || endX > width) {
    return lineResultWithError(`Line x coordinates must stay between 0 and ${width} cm.`);
  }
  if (startY < 0 || startY > height || endY < 0 || endY > height) {
    return lineResultWithError(`Line y coordinates must stay between 0 and ${height} cm.`);
  }
  if (
    Math.abs(endX - startX) < BOUNDS_TOLERANCE &&
    Math.abs(endY - startY) < BOUNDS_TOLERANCE
  ) {
    return lineResultWithError("The line needs two different endpoints so it is visible.");
  }

  return {
    error: "",
    line: {
      x1: snapMeasurement(startX, normalizedSnapStep),
      y1: snapMeasurement(startY, normalizedSnapStep),
      x2: snapMeasurement(endX, normalizedSnapStep),
      y2: snapMeasurement(endY, normalizedSnapStep),
    },
  };
}

export function buildHorizontalLineSeries({
  startX,
  endX,
  count,
  startY,
  endY,
  spacing,
  tilt = 0,
  pageWidth,
  pageHeight,
  snapStep = DEFAULT_SNAP_STEP_CM,
  maxLines = DEFAULT_MAX_LINES,
}) {
  const x1 = parseMeasurement(startX);
  const x2 = parseMeasurement(endX);
  const y0 = parseMeasurement(startY);
  const width = parseMeasurement(pageWidth);
  const height = parseMeasurement(pageHeight);
  const lineCount = parseMeasurement(count);
  const normalizedSnapStep = parseMeasurement(snapStep);
  const normalizedMaxLines = parseMeasurement(maxLines);
  const normalizedTilt = parseMeasurement(tilt);

  if (
    x1 === null ||
    x2 === null ||
    y0 === null ||
    width === null ||
    height === null ||
    normalizedTilt === null ||
    normalizedSnapStep === null ||
    normalizedSnapStep <= 0
  ) {
    return resultWithError("Enter valid numeric coordinates for the line series.");
  }

  if (x1 < 0 || x1 > width || x2 < 0 || x2 > width) {
    return resultWithError(`Start x and end x must stay between 0 and ${width} cm.`);
  }

  if (Math.abs(x2 - x1) < BOUNDS_TOLERANCE) {
    return resultWithError("Start x and end x must be different so the lines are visible.");
  }

  if (y0 < 0 || y0 > height) {
    return resultWithError(`Start y must stay between 0 and ${height} cm.`);
  }

  if (lineCount === null || !Number.isInteger(lineCount) || lineCount < 1) {
    return resultWithError("Enter a whole number of lines greater than zero.");
  }

  const safeMaxLines = Number.isInteger(normalizedMaxLines) && normalizedMaxLines > 0
    ? normalizedMaxLines
    : DEFAULT_MAX_LINES;
  if (lineCount > safeMaxLines) {
    return resultWithError(`A series can contain at most ${safeMaxLines} lines.`);
  }

  const hasSpacing = spacing !== null && spacing !== undefined && String(spacing).trim() !== "";
  const parsedSpacing = hasSpacing ? parseMeasurement(spacing) : null;
  let step;

  if (hasSpacing) {
    if (parsedSpacing === null || parsedSpacing <= 0) {
      return resultWithError("Spacing must be a positive number, such as 0.8 cm.");
    }
    step = parsedSpacing;
  } else if (lineCount === 1) {
    step = 0;
  } else {
    const y1 = parseMeasurement(endY);
    if (y1 === null || y1 < 0 || y1 > height) {
      return resultWithError(`End y must stay between 0 and ${height} cm when spacing is empty.`);
    }
    step = (y1 - y0) / (lineCount - 1);
    if (Math.abs(step) < BOUNDS_TOLERANCE) {
      return resultWithError("Start y and end y must be different when adding multiple lines.");
    }
  }

  const lines = Array.from({ length: lineCount }, (_, index) => {
    const leftY = snapMeasurement(y0 + index * step, normalizedSnapStep);
    const rightY = snapMeasurement(leftY + normalizedTilt, normalizedSnapStep);
    return {
      x1: snapMeasurement(x1, normalizedSnapStep),
      y1: leftY,
      x2: snapMeasurement(x2, normalizedSnapStep),
      y2: rightY,
    };
  });

  const firstOutsidePage = lines.findIndex(
    (line) =>
      line.y1 < -BOUNDS_TOLERANCE ||
      line.y1 > height + BOUNDS_TOLERANCE ||
      line.y2 < -BOUNDS_TOLERANCE ||
      line.y2 > height + BOUNDS_TOLERANCE
  );
  if (firstOutsidePage !== -1) {
    const line = lines[firstOutsidePage];
    const outsideY = line.y1 < 0 || line.y1 > height ? line.y1 : line.y2;
    return resultWithError(
      `Line ${firstOutsidePage + 1} would reach ${outsideY} cm, outside the ${height} cm page. Reduce the line count, spacing, or tilt.`
    );
  }

  return { error: "", lines };
}
