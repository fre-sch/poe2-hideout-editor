/**
 * The doodads' outlines, under their gizmos.
 *
 * One shape draws all of them, reading each gizmo node where it stands. So a
 * gesture carries the outlines along by itself, and what measures or hit tests
 * a node -- the selection box, the band, a click -- only ever meets the gizmo.
 * see t93.
 */

import Konva from "konva";

import * as doodads from "./doodads.js";
import * as colors from "../hideout/colors.js";
import * as variation from "../hideout/variation.js";

const FILL_OPACITY = 0.65;
/** A roof fade part lies over what it hides, so it is fainter. */
const ROOF_FADE_FILL_OPACITY = 0.3;

/**
 * Shades of the gizmo's own colour. Translucent fills over each other add up to
 * the colour they are drawn in, so a stack in the gizmo's would drown it.
 */
const FILL_SHADE = 0.65;
const STROKE_SHADE = 0.3;

export class Outlines extends Konva.Shape {
  /** `parent` holds the layer groups, whose order and visibility are followed. */
  constructor(parent) {
    super({ listening: false });
    this.groups = parent;
    this.footprints = null;
    this.roofFades = true;
    this.paths = new Map();
    this.shades = new Map();
  }

  show({ footprints, enabled, roofFades }) {
    this.footprints = footprints;
    this.roofFades = roofFades;
    this.visible(enabled && footprints !== null);
    this.getLayer()?.batchDraw();
  }

  _sceneFunc(context) {
    const canvas = context._context;
    // One screen pixel at any zoom, as the gizmo's own stroke.
    const pixel = 1 / this.getStage().scaleX();
    const nodes = drawingOrder(shownNodes(this.groups));
    for (const piece of pieces(nodes, this.footprints, this.roofFades)) {
      this.drawPiece(canvas, piece, pixel);
    }
  }

  drawPiece(canvas, { node, data, opacity }, pixel) {
    const path = this.pathOf(data);
    canvas.save();
    canvas.translate(node.x(), node.y());
    canvas.rotate((doodads.turnOf(node) * Math.PI) / 180);
    // The doodad's own x is stage y. see specifications/game-facts.
    if (variation.mirrored(node.doodad.fv)) canvas.scale(1, -1);

    canvas.globalAlpha *= opacity;
    canvas.fillStyle = this.shadesOf(node.fill()).fill;
    canvas.fill(path);
    canvas.globalAlpha /= opacity;
    canvas.strokeStyle = node.highlighted
      ? node.stroke()
      : this.shadesOf(node.fill()).stroke;
    canvas.lineWidth = node.strokeWidth() * pixel;
    canvas.stroke(path);
    canvas.restore();
  }

  shadesOf(color) {
    let shades = this.shades.get(color);
    if (!shades) {
      shades = {
        fill: colors.shade(color, FILL_SHADE),
        stroke: colors.shade(color, STROKE_SHADE),
      };
      this.shades.set(color, shades);
    }
    return shades;
  }

  pathOf(data) {
    let path = this.paths.get(data);
    if (!path) {
      path = new Path2D(data);
      this.paths.set(data, path);
    }
    return path;
  }
}

/** The gizmo nodes of the visible layers, in layer order. */
function shownNodes(parent) {
  return parent
    .getChildren((child) => child instanceof Konva.Group && child.visible())
    .flatMap((group) => group.getChildren());
}

/** Selected over the rest and highlighted over all, whatever their layers. */
export function drawingOrder(nodes) {
  const rank = (node) => (node.highlighted ? 2 : node.selected ? 1 : 0);
  return nodes.toSorted((left, right) => rank(left) - rank(right));
}

/** Every path to draw, bottom first. */
export function* pieces(nodes, footprints, roofFades) {
  for (const node of nodes) {
    const footprint = footprints.of(node.doodad);
    if (footprint?.outline) {
      yield { node, data: footprint.outline, opacity: FILL_OPACITY };
    }
    if (roofFades && footprint?.roofFade) {
      yield { node, data: footprint.roofFade, opacity: ROOF_FADE_FILL_OPACITY };
    }
  }
}
