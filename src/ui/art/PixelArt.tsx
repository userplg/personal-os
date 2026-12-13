import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import styled, { css, useTheme } from 'styled-components';
import { FLOWER, hillPath, MASCOT, PINE, spriteRuns } from './sprites';

interface SpriteProps {
  rows: readonly string[];
  x?: number;
  y?: number;
  scale?: number;
}

/** One sprite inside an SVG, in pixel units. */
function Sprite({ rows, x = 0, y = 0, scale = 1 }: SpriteProps) {
  const { art } = useTheme();
  const runs = useMemo(() => spriteRuns(rows), [rows]);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {runs.map((run) => (
        <rect
          key={`${run.x}-${run.y}`}
          x={run.x}
          y={run.y}
          width={run.width}
          height={1}
          fill={art[run.colour]}
        />
      ))}
    </g>
  );
}

function spriteSvg(rows: readonly string[], size: number, label?: string) {
  const width = rows[0]!.length;
  const height = rows.length;
  return (
    <PixelSvg
      viewBox={`0 0 ${width} ${height}`}
      width={(size * width) / height}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <Sprite rows={rows} />
    </PixelSvg>
  );
}

/** The mascot on its own, `size` pixels tall. */
export function Mascot({ size = 48, label }: { size?: number; label?: string }) {
  return spriteSvg(MASCOT, size, label);
}

/** A single pine tree, `size` pixels tall. */
export function Pine({ size = 48 }: { size?: number }) {
  return spriteSvg(PINE, size);
}

/** The scene is VIEW_HEIGHT art pixels tall; its width follows the banner's shape. */
const VIEW_HEIGHT = 48;
const GROUND = 42;
const MIN_VIEW_WIDTH = 120;
/** One tile of star positions, repeated across wide scenes. */
const STAR_TILE = 160;
const STARS: [number, number][] = [
  [10, 6],
  [30, 13],
  [49, 4],
  [72, 10],
  [95, 3],
  [112, 12],
  [137, 5],
  [152, 14],
  [63, 18],
];
/** [distance from the edge, scale]: a cluster on each side. */
const EDGE_PINES: [offset: number, scale: number][] = [
  [2, 1.5],
  [19, 1.05],
  [31, 0.75],
];

/** Width of an element in CSS pixels, live. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

interface SceneProps {
  /** Height of the banner in CSS pixels. Wider banners show more landscape, not bigger pixels. */
  height?: number;
  /** Text laid over the sky. */
  children?: ReactNode;
  className?: string;
}

/**
 * A small pixel landscape: sky, hills, pines and the mascot. Daytime in the
 * light theme, night (with stars) in the dark one.
 */
export function Scene({ height = 132, children, className }: SceneProps) {
  const { art } = useTheme();
  const [ref, frameWidth] = useWidth();
  const viewWidth = Math.max(
    MIN_VIEW_WIDTH,
    Math.round(frameWidth > 0 ? (frameWidth / height) * VIEW_HEIGHT : 160),
  );

  const layout = useMemo(() => {
    const pines: [x: number, scale: number][] = [
      ...EDGE_PINES.map(([offset, scale]): [number, number] => [offset, scale]),
      ...EDGE_PINES.map(([offset, scale]): [number, number] => [
        viewWidth - offset - 13 * scale,
        scale,
      ]),
    ];
    if (viewWidth > 260) pines.push([viewWidth * 0.28, 1.15], [viewWidth * 0.7, 0.9]);
    const stars: [number, number][] = [];
    for (let tile = 0; tile * STAR_TILE < viewWidth; tile += 1) {
      for (const [x, y] of STARS) {
        if (tile * STAR_TILE + x < viewWidth) stars.push([tile * STAR_TILE + x, y]);
      }
    }
    return {
      pines,
      stars,
      centre: Math.round(viewWidth / 2),
      farHill: hillPath(viewWidth, GROUND, 11, 0.6),
      nearHill: hillPath(viewWidth, GROUND + 2, 6, 2.4),
    };
  }, [viewWidth]);

  return (
    <SceneFrame ref={ref} $height={height} $sky={art.sky} className={className}>
      <SceneSvg
        viewBox={`0 0 ${viewWidth} ${VIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        {art.star !== 'transparent' &&
          layout.stars.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={art.star} />
          ))}
        <path d={layout.farHill} fill={art.hillFar} />
        <path d={layout.nearHill} fill={art.hillNear} />
        <rect x={0} y={GROUND} width={viewWidth} height={VIEW_HEIGHT - GROUND} fill={art.ground} />
        {layout.pines.map(([x, scale]) => (
          <Sprite
            key={`${x}-${scale}`}
            rows={PINE}
            x={Math.round(x)}
            y={GROUND + 1 - PINE.length * scale}
            scale={scale}
          />
        ))}
        <Sprite rows={FLOWER} x={layout.centre - 30} y={GROUND - 4} scale={0.8} />
        <Sprite rows={FLOWER} x={layout.centre + 22} y={GROUND - 4} scale={0.8} />
        <Sprite rows={MASCOT} x={layout.centre - 6} y={GROUND + 1 - MASCOT.length} />
      </SceneSvg>
      {children && <SceneText>{children}</SceneText>}
    </SceneFrame>
  );
}

const PixelSvg = styled.svg`
  display: block;
  flex-shrink: 0;
  shape-rendering: crispEdges;
`;

const SceneFrame = styled.div<{ $height: number; $sky: string }>`
  ${({ theme, $height, $sky }) => css`
    position: relative;
    overflow: hidden;
    height: ${$height}px;
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${$sky};
    box-shadow: ${theme.shadows.card};
  `}
`;

const SceneSvg = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  shape-rendering: crispEdges;
`;

const SceneText = styled.div`
  ${({ theme }) => css`
    position: relative;
    padding: ${theme.space[4]} ${theme.space[5]};
    font-family: ${theme.font.display};
    font-size: ${theme.font.subheadline};
    font-weight: 700;
    text-align: center;
    color: ${theme.mode === 'light' ? theme.colors.text : theme.colors.textSecondary};
  `}
`;
