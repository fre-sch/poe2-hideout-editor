/**
 * The colours a layer's doodads are drawn in: how a new one is generated, and
 * the lighter shade the outline takes. see t63.
 *
 * Generated in OKLCh at one lightness, so hue is the only thing that differs
 * and no layer reads as more important than another. sRGB cannot state that.
 * See (Oklab)[https://bottosson.github.io/posts/oklab/].
 *
 * Answers are `#rrggbb`, which is what Konva and `<input type="color">` both
 * speak, so a document holds one spelling of a colour.
 */

// Lightness against the viewport's black background: dark enough that the
// outline and selection colours stay louder, light enough to see at a zoom
// showing a whole hideout. The chroma is what a hue asks for, see `atHue`.
const LIGHTNESS = 0.72;
const CHROMA = 0.15;

// The golden angle spreads every prefix of the sequence, not only the finished
// set, so adding a layer never renumbers the colours before it.
const FIRST_HUE = 200;
const GOLDEN_ANGLE = 137.508;

/**
 * Hues left out of the sequence: a layer near `COLOR_SELECTED` in
 * `viewport/doodads.js` reads as selected doodads. see t104.
 */
const SELECTION_HUE = 110;
const SELECTION_HUE_MARGIN = 35;

/** How far a colour is mixed toward white to become an outline. */
const OUTLINE_MIX = 0.45;

/** Steps of chroma given up by a hue that cannot be shown, see `atHue`. */
const CHROMA_STEP = 0.005;

/**
 * A colour none of `taken` carries, from the hue sequence.
 *
 * A taken hue is stepped past rather than nudged, so every colour in a document
 * is a member of the one evenly spread set.
 *
 * Bounded by the number taken -- that many steps cannot all collide -- and the
 * last candidate answers if they somehow do. A repeated colour is worth less
 * than a working editor.
 */
export function generate(taken = []) {
  const used = new Set(taken);
  let color = null;
  for (const hue of layerHues(used.size + 1)) {
    color = atHue(hue);
    if (!used.has(color)) return color;
  }
  return color;
}

/** The first `count` hues of the sequence that stay clear of the selection. */
function* layerHues(count) {
  let hue = FIRST_HUE;
  for (let found = 0; found < count; hue += GOLDEN_ANGLE) {
    if (isNearSelection(hue)) continue;
    found++;
    yield hue;
  }
}

function isNearSelection(hue) {
  const apart = Math.abs((hue % 360) - SELECTION_HUE);
  return Math.min(apart, 360 - apart) < SELECTION_HUE_MARGIN;
}

/**
 * The colour a doodad is outlined in: its own, mixed toward white.
 *
 * Derived rather than fixed. At the zoom where a hideout fits on screen the
 * outline is most of what is seen, so a fixed one would take back what the
 * fill says. Mixing toward white keeps the hue and stays the lighter of the
 * two, which an outline on black has to be.
 */
export function outline(color) {
  const [red, green, blue] = readHex(color);
  return toHex([mixToWhite(red), mixToWhite(green), mixToWhite(blue)]);
}

function mixToWhite(channel) {
  return channel + (1 - channel) * OUTLINE_MIX;
}

/** A colour mixed toward black, `mix` being how far. */
export function shade(color, mix) {
  return toHex(readHex(color).map((channel) => channel * (1 - mix)));
}

/**
 * A colour `times` as far from another as it is. Brighter over a dark
 * background, and darker over a light one.
 */
export function apart(color, background, times) {
  const from = readHex(background);
  return toHex(
    readHex(color).map(
      (channel, at) => from[at] + (channel - from[at]) * times,
    ),
  );
}

/** Whether dark text reads better on a colour than light text. */
export function isBright(color) {
  const [red, green, blue] = readHex(color);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.5;
}

/**
 * The colour of a hue at the shared lightness, at as much chroma as sRGB can
 * show it at.
 *
 * The sRGB gamut is lopsided, so one chroma does not serve every hue. Chroma is
 * what gives: lightness is what the colours are kept equal in, and a hue
 * changed to fit would be a different colour rather than a duller one.
 */
function atHue(hue) {
  for (let chroma = CHROMA; chroma > 0; chroma -= CHROMA_STEP) {
    const rgb = toLinearRgb(LIGHTNESS, chroma, hue);
    if (rgb.every(shows)) return toHex(rgb.map(gammaEncode));
  }
  return toHex(toLinearRgb(LIGHTNESS, 0, hue).map(gammaEncode));
}

/** Whether a linear channel is a colour sRGB has, rather than one it clips. */
function shows(channel) {
  return channel >= 0 && channel <= 1;
}

/**
 * OKLCh to linear sRGB by the published matrices: polar to Oklab, Oklab to cone
 * responses, those to linear sRGB. The constants are the colour space's own.
 */
function toLinearRgb(lightness, chroma, hue) {
  const radians = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);

  const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

/** The sRGB transfer function: linear light to the numbers a file holds. */
function gammaEncode(channel) {
  if (channel <= 0.0031308) return 12.92 * channel;
  return 1.055 * channel ** (1 / 2.4) - 0.055;
}

function toHex(channels) {
  const digits = channels.map((channel) =>
    Math.round(clamp(channel) * 255)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${digits.join("")}`;
}

/**
 * `#rrggbb` as three channels of 0 to 1. Anything else is refused: a colour
 * comes from `generate` or from a colour input, so a third form is a bug rather
 * than a colour to guess at.
 */
function readHex(color) {
  const digits = /^#([0-9a-f]{6})$/i.exec(color);
  if (!digits) throw new Error(`Not a '#rrggbb' colour: '${color}'`);

  return [0, 2, 4].map((at) => parseInt(digits[1].slice(at, at + 2), 16) / 255);
}

function clamp(channel) {
  return Math.min(Math.max(channel, 0), 1);
}
