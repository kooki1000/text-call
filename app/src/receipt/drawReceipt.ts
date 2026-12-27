/** Draws a receipt as a picture to share or save, in the light theme whatever the phone uses. */

import { APP_NAME } from "../../../shared/app";
import { closingLine, type Receipt } from "../../../shared/receipt";
import { letters, sharedRows, whoAndWhen } from "../../../shared/receiptRows";

const WIDTH = 390;
const MARGIN = 20;
const ROW = 52;
/** In a group, where each person has a row of the table. */
const LOW_ROW = 44;
/** Room for the last column of numbers: a person's, or "Taken back" in a group. */
const COLUMN = 80;
const WIDE_COLUMN = 96;
const SCALE = 3;

const INK = "#101319";
const QUIET = "#5C6370";
const LINE = "#E3E5E9";

const font = (size: number, weight = 400) => `${weight} ${size}px "Inter Variable", Inter, system-ui, sans-serif`;

/** Cuts a single line of text to a width. */
function fit(context: CanvasRenderingContext2D, text: string, width: number) {
  if (context.measureText(text).width <= width) return text;
  const kept = [...text];
  while (kept.length && context.measureText(`${kept.join("")}…`).width > width) kept.pop();
  return `${kept.join("")}…`;
}

/** Breaks text into lines no wider than the page, splitting a word only if it must. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const last = lines.at(-1)!;
    const joined = last ? `${last} ${word}` : word;
    if (context.measureText(joined).width <= width) lines[lines.length - 1] = joined;
    else if (last) lines.push(fit(context, word, width));
    else lines[lines.length - 1] = fit(context, word, width);
  }
  return lines;
}

export async function drawReceipt(receipt: Receipt) {
  // Canvas text doesn't wait for the web font by itself.
  await Promise.all([400, 500, 600].map((weight) => document.fonts.load(font(17, weight))));

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const inner = WIDTH - MARGIN * 2;

  context.font = font(40, 600);
  const headline = wrap(context, closingLine(receipt), inner);
  context.font = font(17);
  const subtitle = wrap(context, whoAndWhen(receipt), inner);

  const { corner, columns, rows } = letters(receipt);
  const group = receipt.people.length > 2;
  const rowHeight = group ? LOW_ROW : ROW;
  const column = group ? WIDE_COLUMN : COLUMN;

  const height = 112 + headline.length * 44 + subtitle.length * 23 + 3 * ROW + rows.length * rowHeight + 140;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  context.scale(SCALE, SCALE);
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, WIDTH, height);
  context.textBaseline = "middle";

  const write = (text: string, x: number, y: number, size: number, weight = 400, color = INK) => {
    context.font = font(size, weight);
    context.fillStyle = color;
    context.fillText(text, x, y);
  };
  const rule = (y: number) => {
    context.fillStyle = LINE;
    context.fillRect(MARGIN, y, inner, 1);
  };

  let y = 40;
  write("Call receipt", MARGIN, y, 17, 600);
  y += 52;
  for (const line of headline) {
    write(line, MARGIN, y, 40, 600);
    y += 44;
  }
  y += 4;
  for (const line of subtitle) {
    write(line, MARGIN, y, 17, 400, QUIET);
    y += 23;
  }
  y += 16;

  const right = WIDTH - MARGIN;
  for (const [label, value] of sharedRows(receipt)) {
    rule(y);
    write(label, MARGIN, y + ROW / 2, 17, 400, QUIET);
    context.textAlign = "right";
    write(value, right, y + ROW / 2, 17, 500);
    context.textAlign = "left";
    y += ROW;
  }

  y += 28;
  // One table row, across the middle of `y`.
  const writeRow = (label: string, values: string[], size: number, weight: number, color: string) => {
    context.font = font(size);
    const start = fit(context, label, inner - column - COLUMN);
    context.textAlign = "left";
    write(start, MARGIN, y, size, 400, QUIET);
    context.textAlign = "right";
    values.forEach((value, index) => write(value, index ? right : right - column, y, size, weight, color));
  };
  context.font = font(13);
  writeRow(
    corner,
    columns.map((name, index) => fit(context, name, (index ? column : COLUMN) - 8)),
    13,
    400,
    QUIET,
  );
  y += 16;
  for (const { label, values } of rows) {
    rule(y);
    y += rowHeight / 2;
    writeRow(label, values, 17, 500, INK);
    y += rowHeight / 2;
  }

  context.textAlign = "left";
  write(APP_NAME, MARGIN, y + 40, 13, 600, QUIET);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The receipt image couldn't be made");
  return {
    url: canvas.toDataURL("image/png"),
    file: new File([blob], "call-receipt.png", { type: "image/png" }),
  };
}
