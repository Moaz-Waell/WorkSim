import { Line } from "@react-three/drei/core/Line";
import {
  createRoot,
  extend,
  useFrame,
  type RootState,
} from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  WebGLRenderer,
  type Object3D,
  type Texture,
} from "three";

import { en } from "@/content/strings/en";
import {
  LEGS,
  LIFT,
  SHEET,
  stationLabel,
  STATIONS,
  TABLE,
  wayLines,
  type Point,
} from "@/design/illustrations/sprint-machine";

import { CARD, cardAt, posterFrame, toScene } from "./card-path";
import { HEADROOM } from "./scene-progress";
import { createFrameMonitor, startDpr } from "./frame-monitor";
import { artwork, traceGlyph, write } from "./label-texture";
import { readSceneColors, type SceneColors } from "./token-colors";

extend({
  BoxGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
});

/** Pixels of the sheet, like the strokes of the poster. */
const STROKE = 1.5;
/** Lines and labels lie this far above a surface, so that they do not flicker. */
const ABOVE = 0.015;
/** The front edge of the table, where the dimension "one sprint" is. */
const EDGE = TABLE.depth + 1;
const FLOOR = -0.4;

type Segment = [number, number, number];

/** Pairs of points for `<Line segments>`. */
const toSegments = (lines: readonly Point[][]): Segment[] =>
  lines.flatMap((line) =>
    line
      .slice(1)
      .flatMap((point, index): Segment[] => [
        toScene(line[index]!),
        toScene(point),
      ]),
  );

function boxEdges(w: number, h: number, d: number): Segment[] {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const signs = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ] as const;
  return signs.flatMap(([a, b]): Segment[] => [
    [-x, a * y, b * z],
    [x, a * y, b * z],
    [a * x, -y, b * z],
    [a * x, y, b * z],
    [a * x, b * y, -z],
    [a * x, b * y, z],
  ]);
}

interface BoxProps {
  /** The corner at the back and the size, in the axes of the table. */
  at: Point;
  size: readonly [width: number, depth: number, height: number];
  top?: "surface" | "surface-raised";
  colors: SceneColors;
}

/** Flat fills without light, so that each side has exactly the colour of its token. */
function Box({
  at: [x, y, z = 0],
  size: [w, d, h],
  top = "surface-raised",
  colors,
}: BoxProps) {
  const edges = useMemo(() => boxEdges(w, h, d), [w, h, d]);
  const sides = [
    colors.canvas,
    colors.canvas,
    colors[top],
    colors[top],
    colors["surface-sunken"],
    colors["surface-sunken"],
  ];
  return (
    <group position={[x + w / 2, z + h / 2, y + d / 2]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        {sides.map((color, side) => (
          <meshBasicMaterial
            key={side}
            attach={`material-${side}`}
            color={color}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        ))}
      </mesh>
      <Line segments points={edges} color={colors.ink} lineWidth={STROKE} />
    </group>
  );
}

interface FlatProps {
  /** The corner at the back, and the size, of artwork that lies on a surface. */
  at: Point;
  size: readonly [width: number, depth: number];
  map: Texture;
  colors: SceneColors;
}

/** Takes the shape from the artwork, and the colour from the material alone. */
const inkOnly: MeshBasicMaterial["onBeforeCompile"] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    "diffuseColor.a *= texture2D(map, vMapUv).a;",
  );
};

function Flat({ at: [x, y, z = 0], size: [w, d], map, colors }: FlatProps) {
  return (
    <mesh
      position={[x + w / 2, z + ABOVE, y + d / 2]}
      rotation-x={-Math.PI / 2}
    >
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial
        map={map}
        onBeforeCompile={inkOnly}
        color={colors.ink}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

const GLYPH = 1.3;
/** A little larger than the table: "In Progress" ends right at its edge. */
const NAMES = { width: TABLE.width + 1, depth: TABLE.depth + 1 };

/** The labels, glyphs and the ticket key. Nothing is loaded: the fonts are on the page. */
function drawArtwork(poster: SVGSVGElement) {
  const family = getComputedStyle(poster.querySelector("text")!).fontFamily;
  const glyphs = STATIONS.map(({ column }) => {
    const glyph = poster.querySelector<SVGSVGElement>(
      `[data-station="${column}"] svg`,
    )!;
    return artwork(GLYPH, GLYPH, (pen) => traceGlyph(pen, glyph, GLYPH));
  });
  const names = artwork(NAMES.width, NAMES.depth, (pen) => {
    for (const station of STATIONS) {
      const { at, lines } = stationLabel(station);
      lines.forEach((line, index) =>
        write(pen, line, {
          x: at[0],
          y: at[1] + index * 0.5,
          size: 0.46,
          family,
        }),
      );
    }
  });
  const sprint = artwork(6, 1, (pen) =>
    write(pen, en["illustration.oneSprint"], {
      x: 0,
      y: 0.75,
      size: 0.46,
      family,
    }),
  );
  const key = [...poster.querySelectorAll("text")].at(-2)!.textContent;
  const card = artwork(CARD.width, CARD.depth, (pen) => {
    write(pen, key, { x: 0.3, y: 0.75, size: 0.56, family });
    pen.lineWidth = 0.07;
    pen.stroke(new Path2D("M0.3 1.2h2.2M0.3 1.6h1.4"));
  });
  return { glyphs, names, sprint, card };
}

type Artwork = ReturnType<typeof drawArtwork>;

const disposeArtwork = ({ glyphs, names, sprint, card }: Artwork) =>
  [...glyphs, names, sprint, card].forEach((texture) => texture.dispose());

/** The dimension line to the next plinth. Its solid part grows as the card moves on. */
function Way({ from, colors }: { from: number; colors: SceneColors }) {
  const { dashed, solid, start, marks } = useMemo(() => {
    const lines = wayLines(from);
    const [a, b] = lines.way.map(([x, y]) => toScene([x, y, ABOVE])) as [
      Segment,
      Segment,
    ];
    return {
      dashed: [a, b],
      start: a,
      solid: [[0, 0, 0], b.map((value, axis) => value - a[axis]!)] as Segment[],
      marks: toSegments(
        lines.marks.map((mark) => mark.map(([x, y]): Point => [x, y, ABOVE])),
      ),
    };
  }, [from]);
  return (
    <>
      <Line
        points={dashed}
        color={colors.ink}
        lineWidth={STROKE}
        dashed
        dashSize={0.154}
        gapSize={0.154}
      />
      <group name={`way-${from}`} position={start}>
        <Line points={solid} color={colors.ink} lineWidth={STROKE} />
      </group>
      <Line segments points={marks} color={colors.ink} lineWidth={STROKE} />
    </>
  );
}

const DIMENSION = toSegments([
  [
    [0, EDGE, FLOOR],
    [TABLE.width, EDGE, FLOOR],
  ],
  ...[0, TABLE.width].map((x): Point[] => [
    [x, EDGE - 0.6, FLOOR],
    [x, EDGE + 0.3, FLOOR],
  ]),
]);
const GUIDES = toSegments(
  (
    [
      [-1, 1],
      [1, 1],
      [1, -1],
    ] as const
  ).map(([x, y]): Point[] => [
    [x, y, -LIFT],
    [x, y, 0],
  ]),
);

interface SceneProps {
  art: Artwork;
  colors: SceneColors;
  onFrame: () => void;
  onReady: () => void;
}

function Scene({ art, colors, onFrame, onReady }: SceneProps) {
  useFrame(onFrame);
  const ready = useRef(onReady);
  useEffect(() => ready.current(), []);
  return (
    <>
      {LEGS.map(([x, y]) => (
        <Box
          key={`${x} ${y}`}
          at={[x, y, -3]}
          size={[0.6, 0.6, 2.6]}
          colors={colors}
        />
      ))}
      <Box
        at={[0, 0, FLOOR]}
        size={[TABLE.width, TABLE.depth, -FLOOR]}
        top="surface"
        colors={colors}
      />
      {STATIONS.slice(1).map(({ column }, index) => (
        <Way key={column} from={index} colors={colors} />
      ))}
      <Flat
        at={[0, 0, 0]}
        size={[NAMES.width, NAMES.depth]}
        map={art.names}
        colors={colors}
      />
      {STATIONS.map(({ column, x, y, h }, index) => (
        <group key={column}>
          <Box at={[x - 1, y - 1]} size={[2, 2, h]} colors={colors} />
          <Flat
            at={[x - GLYPH / 2, y - GLYPH / 2, h]}
            size={[GLYPH, GLYPH]}
            map={art.glyphs[index]!}
            colors={colors}
          />
        </group>
      ))}
      <Line segments points={DIMENSION} color={colors.ink} lineWidth={STROKE} />
      <Flat
        at={[0.2, EDGE, FLOOR]}
        size={[6, 1]}
        map={art.sprint}
        colors={colors}
      />
      <group name="card">
        <group name="guides">
          <Line
            segments
            points={GUIDES}
            color={colors.ink}
            lineWidth={STROKE}
            dashed
            dashSize={0.115}
            gapSize={0.154}
          />
        </group>
        <Box
          at={[-CARD.width / 2, -CARD.depth / 2]}
          size={[CARD.width, CARD.depth, CARD.height]}
          colors={colors}
        />
        <Flat
          at={[-CARD.width / 2, -CARD.depth / 2, CARD.height]}
          size={[CARD.width, CARD.depth]}
          map={art.card}
          colors={colors}
        />
        <mesh
          position={toScene([
            2.55 - CARD.width / 2,
            1.75 - CARD.depth / 2,
            CARD.height + 2 * ABOVE,
          ])}
          rotation-x={-Math.PI / 2}
        >
          <circleGeometry args={[0.2, 24]} />
          <meshBasicMaterial color={colors.signal} />
        </mesh>
      </group>
    </>
  );
}

/** Puts the card and the lines where `place` says. Moves objects only, renders nothing. */
function pose(scene: Object3D, place: number): void {
  const card = scene.getObjectByName("card");
  if (!card) return;
  cardAt(place, card.position);
  // Straight down to the plinth, so only over one.
  card.getObjectByName("guides")!.visible =
    Math.abs(place - Math.round(place)) < 0.01;
  for (let from = 0; from < STATIONS.length - 1; from += 1) {
    const way = scene.getObjectByName(`way-${from}`)!;
    const share = Math.min(Math.max(place - from, 0), 1);
    way.visible = share > 0;
    way.scale.setScalar(Math.max(share, 0.001));
  }
}

export interface MountedScene {
  /** Draws with the next frame. */
  move(place: number): void;
  /** Draws at once, for a change that must not show an older picture. */
  show(place: number): void;
  /** Reads the colours again, after the theme has changed. */
  recolor(): void;
  dispose(): void;
}

interface MountOptions {
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  poster: SVGSVGElement;
}

/**
 * Builds 3D-01 (§2.8.3) on a canvas that has its context already, and resolves when the
 * objects are there. The size never changes: like the poster, the picture is scaled as a
 * whole, so a move to the other slot neither clears nor stretches it.
 */
export default async function mountScene({
  canvas,
  context,
  poster,
}: MountOptions): Promise<MountedScene> {
  await document.fonts.ready;
  const art = drawArtwork(poster);
  const root = createRoot(canvas);
  const { left, right, top, bottom, near, far } = posterFrame();
  const camera = new OrthographicCamera(left, right, top, bottom, near, far);
  camera.position.set(30, 30, 30);
  camera.lookAt(0, 0, 0);

  await root.configure({
    // As a function, so that React Three Fiber owns it and releases it.
    gl: () =>
      new WebGLRenderer({ canvas, context, antialias: true, alpha: true }),
    camera: Object.assign(camera, { manual: true as const }),
    size: {
      width: SHEET.width,
      height: SHEET.height + HEADROOM,
      top: 0,
      left: 0,
    },
    dpr: startDpr(window.devicePixelRatio),
    frameloop: "demand",
    // No tone mapping: a token has to arrive on the screen as it is.
    flat: true,
  });

  let state: RootState;
  let place = 0;
  let moved = 0;
  const draw = () => {
    pose(state.scene, place);
    state.gl.render(state.scene, state.camera);
  };
  const monitor = createFrameMonitor(
    startDpr(window.devicePixelRatio),
    (dpr) => {
      state.setDpr(dpr);
      draw();
    },
  );

  const element = (onReady: () => void) => (
    <Scene
      art={art}
      colors={readSceneColors()}
      onFrame={() => {
        pose(state.scene, place);
      }}
      onReady={onReady}
    />
  );
  await new Promise<void>((resolve) => {
    state = root.render(element(resolve)).getState();
  });

  /** The times between animation frames count only while the card is on its way. */
  let watching = 0;
  const watch = (now: number) => {
    if (now - moved > 100) {
      watching = 0;
      monitor.rest();
      return;
    }
    monitor.frame(now);
    watching = requestAnimationFrame(watch);
  };

  return {
    move(next) {
      if (next === place) return;
      place = next;
      moved = performance.now();
      if (!watching) watching = requestAnimationFrame(watch);
      state.invalidate();
    },
    show(next) {
      place = next;
      draw();
    },
    recolor() {
      root.render(element(() => {}));
    },
    dispose() {
      cancelAnimationFrame(watching);
      root.unmount();
      disposeArtwork(art);
    },
  };
}
