import Lin2D, { type Vec2 } from "./Lin2D";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Vec4 = [number, number, number, number];

export type Vec10 = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number
];

export interface SpiralSegment {
  id: number;
  chainId: number;
  datum: Vec10;
}

const TS = 4.0; // Tangent Scale
const iTS = 1.0 / TS;
const MIN_RADIUS = 2.0;
const MIN_CLICK_DIST = 4.0;

const clientToSvg = (
  svg: SVGSVGElement,
  clientX: number,
  clientY: number
): Vec2 => {
  const ctm = svg.getScreenCTM();
  if (ctm) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const svgP = pt.matrixTransform(ctm.inverse());
    return [svgP.x, svgP.y];
  }
  const rect = svg.getBoundingClientRect();
  return [clientX - rect.left, clientY - rect.top];
};

const getBezierSpiralControlPoints = (data: Vec10): Vec2[] => {
  const cen = data.slice(0, 2) as Vec2;
  const rs = data.slice(2, 6) as Vec4;
  const ts = data.slice(6, 10) as Vec4;
  const points = rs.map((e: number, i: number) =>
    Lin2D.add(cen, Lin2D.polarToCartesian(e, ts[i]))
  );
  const tan0 = Lin2D.sMult(iTS, Lin2D.getBezierSpiralTan(rs, ts, 0.0));
  const tan1 = Lin2D.sMult(iTS, Lin2D.getBezierSpiralTan(rs, ts, 1.0));
  const tp0 = Lin2D.add(points[0], tan0);
  const tp1 = Lin2D.minus(points[3], tan1);
  return [cen, points[0], points[3], tp0, tp1];
};

const getBezierSpiralDatum = (
  pcen: Vec2,
  t0: number,
  t3: number,
  r0: number,
  r3: number,
  tan0: Vec2,
  tan1: Vec2
): Vec10 => {
  let r1 = r0;
  let r2 = r3;
  let t1 = t0;
  let t2 = t3;
  if (Lin2D.dist(tan0, [0, 0]) > 1e-6) {
    [r1, t1] = Lin2D.calcBezierControlFromTangent(
      [r0, t0],
      Lin2D.sMult(TS, tan0)
    );
  }
  if (Lin2D.dist(tan1, [0, 0]) > 1e-6) {
    [r2, t2] = Lin2D.calcBezierControlFromTangent(
      [r3, t3],
      Lin2D.sMult(TS, tan1)
    );
  }
  return [...pcen, r0, r1, r2, r3, t0, t1, t2, t3] as Vec10;
};

export const createInitialSpirals = (): SpiralSegment[] => {
  const cen1: Vec2 = [285, 180];
  const cen2: Vec2 = [505, 180];
  const rInner = 46;
  const rJoin = 110;
  const sweep = 1.25 * Math.PI;

  const t3_1 = 0;
  const t0_1 = -sweep;
  const t0_2 = Math.PI;
  const t3_2 = Math.PI - sweep;

  const naturalTan = (r: number, a: number, dr: number, da: number): Vec2 => [
    (dr * Math.cos(a) - r * da * Math.sin(a)) / TS,
    (dr * Math.sin(a) + r * da * Math.cos(a)) / TS,
  ];

  // Shared vertical tangent at the inflection join [395, 180] (exact C1, zero shoulder)
  const joinTan: Vec2 = [0, (rJoin * sweep) / TS];
  const tan0_1 = naturalTan(rInner, t0_1, rJoin - rInner, sweep);
  const tan1_1: Vec2 = [-joinTan[0], -joinTan[1]];
  const tan0_2: Vec2 = [joinTan[0], joinTan[1]];
  const tan1_2Fwd = naturalTan(rInner, t3_2, rInner - rJoin, -sweep);
  const tan1_2: Vec2 = [-tan1_2Fwd[0], -tan1_2Fwd[1]];

  return [
    {
      id: 1,
      chainId: 1,
      datum: getBezierSpiralDatum(cen1, t0_1, t3_1, rInner, rJoin, tan0_1, tan1_1),
    },
    {
      id: 2,
      chainId: 1,
      datum: getBezierSpiralDatum(cen2, t0_2, t3_2, rJoin, rInner, tan0_2, tan1_2),
    },
  ];
};

const moveBezierSpiral = (
  datum: Vec10,
  pointId: number,
  newPnt: Vec2
): Vec10 => {
  const cen = datum.slice(0, 2) as Vec2;
  const rs = datum.slice(2, 6) as Vec4;
  const ts = datum.slice(6, 10) as Vec4;
  const dps = rs.map((e: number, i: number) =>
    Lin2D.polarToCartesian(e, ts[i])
  );
  const ps = dps.map((dp) => Lin2D.add(cen, dp));

  if (pointId === 3) {
    const tan = Lin2D.sMult(TS, Lin2D.minus(newPnt, ps[0]));
    const [r, o] = Lin2D.calcBezierControlFromTangent([rs[0], ts[0]], tan);
    const nrs: Vec4 = [...rs];
    const nts: Vec4 = [...ts];
    nrs[1] = r;
    nts[1] = o;
    return [...cen, ...nrs, ...nts] as Vec10;
  }
  if (pointId === 4) {
    const tan = Lin2D.sMult(TS, Lin2D.minus(newPnt, ps[3]));
    const [r, o] = Lin2D.calcBezierControlFromTangent([rs[3], ts[3]], tan);
    const nrs: Vec4 = [...rs];
    const nts: Vec4 = [...ts];
    nrs[2] = r;
    nts[2] = o;
    return [...cen, ...nrs, ...nts] as Vec10;
  }

  let ncen = cen;
  let np0 = ps[0];
  let np3 = ps[3];
  if (pointId === 0) {
    ncen = newPnt;
  } else if (pointId === 1) {
    np0 = newPnt;
  } else if (pointId === 2) {
    np3 = newPnt;
  }

  const ndp0 = Lin2D.minus(np0, ncen);
  const ndp3 = Lin2D.minus(np3, ncen);
  const nr0 = Lin2D.mag(ndp0);
  const nr3 = Lin2D.mag(ndp3);
  if (nr0 < MIN_RADIUS || nr3 < MIN_RADIUS) {
    return datum;
  }

  const dt0 = Lin2D.signedAngle(ndp0, dps[0]);
  const dt3 = Lin2D.signedAngle(ndp3, dps[3]);
  if (Number.isNaN(dt0) || Number.isNaN(dt3)) {
    return datum;
  }

  const tan0 = Lin2D.getBezierSpiralTan(rs, ts, 0.0);
  const tan1 = Lin2D.getBezierSpiralTan(rs, ts, 1.0);
  const nt0 = ts[0] - dt0;
  const nt3 = ts[3] - dt3;

  const [r1, o1] = Lin2D.calcBezierControlFromTangent([nr0, nt0], tan0);
  const [r2, o2] = Lin2D.calcBezierControlFromTangent(
    [nr3, nt3],
    Lin2D.sMult(-1.0, tan1)
  );
  return [...ncen, nr0, r1, r2, nr3, nt0, o1, o2, nt3] as Vec10;
};

export interface BezierSpiralProps extends React.SVGProps<SVGPolylineElement> {
  datum: Vec10;
}

export const BezierSpiral: React.FC<BezierSpiralProps> = ({
  datum,
  points, // remove any incoming points to avoid duplicate assignment
  ...props
}) => {
  const N = 128;
  const s = Array.from({ length: N }, (_, i) => i / (N - 1));
  const pcen = datum.slice(0, 2) as Vec2;
  const rs = datum.slice(2, 6) as Vec4;
  const ts = datum.slice(6, 10) as Vec4;
  const pts = Lin2D.getBezierSpiralPoints(pcen, rs, ts, s);
  const polyPoints = pts.map((pt) => pt.join(",")).join(" ");

  return <polyline points={polyPoints} {...props} />;
};

export interface PointProps extends React.SVGProps<SVGCircleElement> {
  datum: Vec2;
  r?: number;
  fill?: string;
}
export const Point: React.FC<PointProps> = ({
  datum,
  r = 3,
  fill = "var(--accent)",
  ...props
}) => {
  return (
    <circle
      cx={datum[0]}
      cy={datum[1]}
      r={r}
      fill={fill}
      stroke="none"
      {...props}
    />
  );
};

export interface TangentProps extends React.SVGProps<SVGLineElement> {
  datum: [Vec2, Vec2];
  stroke?: string;
  strokeWidth?: number;
}
export const Tangent: React.FC<TangentProps> = ({
  datum,
  stroke = "var(--muted)",
  strokeWidth = 1,
  ...props
}) => {
  const [p0, p1] = datum;
  return (
    <line
      x1={p0[0]}
      y1={p0[1]}
      x2={p1[0]}
      y2={p1[1]}
      stroke={stroke}
      strokeWidth={strokeWidth}
      {...props}
    />
  );
};

export const useBezierSpiralTool = (
  addSegment: (datum: Vec10, chainId: number) => void,
  svgRef: React.RefObject<SVGSVGElement>,
  toolEnabled: boolean
) => {
  const [dTheta, setDTheta] = useState(0);
  const [points, setPoints] = useState<Vec2[]>([]);
  const [cpoint, setCPoint] = useState<Vec2>([0, 0]);
  const hasInitThetaRef = useRef(false);
  const lastAngleVecRef = useRef<Vec2 | null>(null);
  const chainIdRef = useRef(10);

  const cancelDrawing = useCallback(() => {
    setPoints([]);
    setDTheta(0);
    hasInitThetaRef.current = false;
    lastAngleVecRef.current = null;
    chainIdRef.current += 1;
  }, []);

  const undoPoint = useCallback((): boolean => {
    if (points.length === 0) return false;
    const next = points.slice(0, -1);
    setPoints(next);
    if (next.length <= 3) {
      setDTheta(0);
      hasInitThetaRef.current = false;
      lastAngleVecRef.current = null;
    }
    return true;
  }, [points]);

  useEffect(() => {
    if (!toolEnabled) {
      cancelDrawing();
    }
  }, [toolEnabled, cancelDrawing]);

  const handleToolMouseDown = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => {
      if (!toolEnabled || event.button !== 0 || !svgRef.current) return;
      event.preventDefault();
      const curPoint = clientToSvg(svgRef.current, event.clientX, event.clientY);

      if (points.length === 2) {
        if (Lin2D.dist(curPoint, points[0]) < MIN_CLICK_DIST) return;
        setDTheta(0);
        hasInitThetaRef.current = false;
        lastAngleVecRef.current = null;
        setPoints([...points, curPoint]);
        setCPoint(curPoint);
        return;
      }

      if (points.length === 3) {
        const [p0, , cen] = points;
        if (Lin2D.dist(curPoint, cen) < MIN_CLICK_DIST) return;
        const dp1 = Lin2D.minus(curPoint, cen);
        let finalDTheta = dTheta;
        if (!hasInitThetaRef.current) {
          finalDTheta = Lin2D.signedAngle(Lin2D.minus(p0, cen), dp1);
          hasInitThetaRef.current = true;
        } else if (lastAngleVecRef.current) {
          finalDTheta = dTheta + Lin2D.signedAngle(lastAngleVecRef.current, dp1);
        }
        lastAngleVecRef.current = dp1;
        setDTheta(finalDTheta);
        setPoints([...points, curPoint]);
        setCPoint(curPoint);
        return;
      }

      if (points.length === 4) {
        const [p0, p1, cen, p3] = points;
        const p2 = curPoint;
        const tan0 = Lin2D.minus(p1, p0);
        const tan1 = Lin2D.minus(p2, p3);
        const t0 = Lin2D.calcAngle(cen, p0);
        const t3 = t0 + dTheta;
        const r0 = Lin2D.dist(p0, cen);
        const r3 = Lin2D.dist(p3, cen);
        const datum = getBezierSpiralDatum(cen, t0, t3, r0, r3, tan0, tan1);
        addSegment(datum, chainIdRef.current);

        const rs = datum.slice(2, 6) as Vec4;
        const ts = datum.slice(6, 10) as Vec4;
        const np1 = Lin2D.add(cen, Lin2D.getBezierSpiralPoint(rs, ts, 1.0));
        const ntan1 = Lin2D.sMult(iTS, Lin2D.getBezierSpiralTan(rs, ts, 1.0));
        setPoints([np1, Lin2D.add(np1, ntan1)]);
        setDTheta(0);
        hasInitThetaRef.current = false;
        lastAngleVecRef.current = null;
        setCPoint(curPoint);
        return;
      }

      setPoints([...points, curPoint]);
      setCPoint(curPoint);
    },
    [toolEnabled, svgRef, points, dTheta, addSegment]
  );

  const handleToolMouseMove = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => {
      if (!toolEnabled || !svgRef.current) return;
      const currentPoint = clientToSvg(
        svgRef.current,
        event.clientX,
        event.clientY
      );

      if (points.length === 3) {
        const [p0, , cen] = points;
        const dp1 = Lin2D.minus(currentPoint, cen);
        if (Lin2D.mag(dp1) >= MIN_CLICK_DIST) {
          if (!hasInitThetaRef.current) {
            setDTheta(Lin2D.signedAngle(Lin2D.minus(p0, cen), dp1));
            hasInitThetaRef.current = true;
          } else if (lastAngleVecRef.current) {
            const step = Lin2D.signedAngle(lastAngleVecRef.current, dp1);
            setDTheta((prev) => prev + step);
          }
          lastAngleVecRef.current = dp1;
        }
      }
      setCPoint(currentPoint);
    },
    [toolEnabled, svgRef, points]
  );

  const stepHint = useMemo(() => {
    if (points.length === 0) return "Click to place start point (p₀).";
    if (points.length === 1) return "Click to set start tangent handle.";
    if (points.length === 2) return "Click to place polar center.";
    if (points.length === 3)
      return "Move around center to wind angle, then click end point (p₃).";
    return "Click to set end tangent handle and finish segment (Esc to break chain).";
  }, [points.length]);

  const drawToolMarks = useCallback(() => {
    if (!toolEnabled) return null;
    if (points.length === 1) {
      return (
        <g pointerEvents="none">
          <Tangent datum={[points[0], cpoint]} stroke="var(--muted)" />
          <Point datum={points[0]} r={5} fill="var(--accent)" />
          <circle
            cx={cpoint[0]}
            cy={cpoint[1]}
            r={3.5}
            fill="var(--canvas-bg)"
            stroke="var(--fg)"
            strokeWidth={1.5}
          />
        </g>
      );
    }
    if (points.length === 2) {
      return (
        <g pointerEvents="none">
          <Tangent
            datum={[cpoint, points[0]]}
            stroke="var(--muted)"
            strokeDasharray="4 4"
          />
          <Tangent datum={[points[0], points[1]]} stroke="var(--muted)" />
          <Point datum={points[0]} r={5} fill="var(--accent)" />
          <circle
            cx={points[1][0]}
            cy={points[1][1]}
            r={3.5}
            fill="var(--canvas-bg)"
            stroke="var(--fg)"
            strokeWidth={1.5}
          />
          <circle
            cx={cpoint[0]}
            cy={cpoint[1]}
            r={5}
            fill="var(--canvas-bg)"
            stroke="var(--accent)"
            strokeWidth={2}
          />
        </g>
      );
    }
    if (points.length >= 3) {
      const [p0, p1, cen] = points;
      const p3 = points.length === 4 ? points[3] : cpoint;
      const p2 = cpoint;
      const r0 = Lin2D.dist(p0, cen);
      const r1 = Lin2D.dist(p3, cen);
      const tan0 = Lin2D.minus(p1, p0);
      const tan1 = Lin2D.minus(p2, p3);
      const t0 = Lin2D.calcAngle(cen, p0);
      const t1 = t0 + dTheta;
      const datum = getBezierSpiralDatum(cen, t0, t1, r0, r1, tan0, tan1);

      return (
        <g pointerEvents="none">
          <Tangent
            datum={[p0, cen]}
            stroke="var(--muted)"
            strokeDasharray="4 4"
          />
          <Tangent
            datum={[p3, cen]}
            stroke="var(--muted)"
            strokeDasharray="4 4"
          />
          <Tangent datum={[p0, p1]} stroke="var(--muted)" />
          <Tangent datum={[p2, p3]} stroke="var(--muted)" />
          {r1 >= MIN_RADIUS && (
            <BezierSpiral
              datum={datum}
              stroke="var(--muted)"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="none"
            />
          )}
          <circle
            cx={cen[0]}
            cy={cen[1]}
            r={5.5}
            fill="var(--canvas-bg)"
            stroke="var(--fg)"
            strokeWidth={2}
          />
          <Point datum={p0} r={5} fill="var(--accent)" />
          <Point datum={p3} r={5} fill="var(--accent)" />
          <circle
            cx={p1[0]}
            cy={p1[1]}
            r={3.5}
            fill="var(--canvas-bg)"
            stroke="var(--fg)"
            strokeWidth={1.5}
          />
          {points.length === 4 && (
            <circle
              cx={p2[0]}
              cy={p2[1]}
              r={3.5}
              fill="var(--canvas-bg)"
              stroke="var(--fg)"
              strokeWidth={1.5}
            />
          )}
        </g>
      );
    }

    return null;
  }, [toolEnabled, points, cpoint, dTheta]);

  return {
    drawToolMarks,
    handleToolMouseDown,
    handleToolMouseMove,
    cancelDrawing,
    undoPoint,
    stepHint,
    hasInProgress: points.length > 0,
  };
};

export const useBezierSpiralData = (
  data: SpiralSegment[],
  setData: React.Dispatch<React.SetStateAction<SpiralSegment[]>>,
  svgRef: React.RefObject<SVGSVGElement>,
  enabled: boolean,
  initialSelectedIndex: number | null = null
) => {
  const [datumIndex, setDatumIndex] = useState<number | null>(
    initialSelectedIndex
  );
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  const selectedSegment =
    datumIndex !== null && datumIndex >= 0 && datumIndex < data.length
      ? data[datumIndex]
      : null;

  const controlPoints = useMemo<Vec2[]>(() => {
    if (!selectedSegment) return [];
    return getBezierSpiralControlPoints(selectedSegment.datum);
  }, [selectedSegment]);

  const resetEditing = useCallback(() => {
    setDatumIndex(null);
    setDraggingIndex(null);
  }, []);

  const selectIndex = useCallback((index: number | null) => {
    setDatumIndex(index);
    setDraggingIndex(null);
  }, []);

  const handleSpiralMouseDown = useCallback(
    (index: number) => (event: React.MouseEvent<SVGPolylineElement>) => {
      if (!enabled) return;
      event.preventDefault();
      event.stopPropagation();
      setDatumIndex(index);
      setDraggingIndex(null);
    },
    [enabled]
  );

  const handleCptMouseDown = useCallback(
    (index: number) => (event: React.MouseEvent<SVGCircleElement>) => {
      if (!enabled) return;
      event.preventDefault();
      event.stopPropagation();
      setDraggingIndex(index);
    },
    [enabled]
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => {
      if (!enabled || datumIndex === null || draggingIndex === null) return;
      const svg = svgRef.current || event.currentTarget;
      const target = clientToSvg(svg, event.clientX, event.clientY);

      setData((prev) => {
        if (datumIndex < 0 || datumIndex >= prev.length) return prev;
        const seg = prev[datumIndex];
        const nextDatum = moveBezierSpiral(seg.datum, draggingIndex, target);
        if (nextDatum === seg.datum) return prev;

        const next = [...prev];
        next[datumIndex] = { ...seg, datum: nextDatum };

        const [, np0, np3, ntp0, ntp1] = getBezierSpiralControlPoints(nextDatum);

        if (
          (draggingIndex === 1 || draggingIndex === 3) &&
          datumIndex > 0 &&
          prev[datumIndex - 1].chainId === seg.chainId
        ) {
          let prevDatum = prev[datumIndex - 1].datum;
          if (draggingIndex === 1) {
            prevDatum = moveBezierSpiral(prevDatum, 2, np0);
          } else {
            const np2 = Lin2D.minus(np0, Lin2D.minus(ntp0, np0));
            prevDatum = moveBezierSpiral(prevDatum, 4, np2);
          }
          next[datumIndex - 1] = { ...prev[datumIndex - 1], datum: prevDatum };
        }

        if (
          (draggingIndex === 2 || draggingIndex === 4) &&
          datumIndex < prev.length - 1 &&
          prev[datumIndex + 1].chainId === seg.chainId
        ) {
          let nextSegDatum = prev[datumIndex + 1].datum;
          if (draggingIndex === 2) {
            nextSegDatum = moveBezierSpiral(nextSegDatum, 1, np3);
          } else {
            const np1 = Lin2D.minus(np3, Lin2D.minus(ntp1, np3));
            nextSegDatum = moveBezierSpiral(nextSegDatum, 3, np1);
          }
          next[datumIndex + 1] = {
            ...prev[datumIndex + 1],
            datum: nextSegDatum,
          };
        }

        return next;
      });
    },
    [enabled, datumIndex, draggingIndex, svgRef, setData]
  );

  const handleMouseUp = useCallback(() => {
    setDraggingIndex(null);
  }, []);

  const renderData = useCallback(
    () => (
      <>
        {data.map((seg, index) => {
          const isSelected = enabled && datumIndex === index;
          return (
            <g key={seg.id}>
              <BezierSpiral
                datum={seg.datum}
                stroke="transparent"
                strokeWidth={14}
                fill="none"
                role={enabled ? "button" : undefined}
                aria-label={enabled ? `Select spiral ${index + 1}` : undefined}
                pointerEvents={enabled ? "stroke" : "none"}
                style={{ cursor: enabled ? "pointer" : "default" }}
                onMouseDown={handleSpiralMouseDown(index)}
              />
              <BezierSpiral
                datum={seg.datum}
                stroke={isSelected ? "var(--accent)" : "var(--fg)"}
                strokeOpacity={isSelected ? 1 : 0.7}
                strokeWidth={isSelected ? 3 : 2.25}
                strokeLinecap="round"
                fill="none"
                pointerEvents="none"
              />
            </g>
          );
        })}
        {enabled && controlPoints.length === 5 && (
          <g>
            <Tangent
              datum={[controlPoints[0], controlPoints[1]]}
              stroke="var(--muted)"
              strokeDasharray="4 4"
              pointerEvents="none"
            />
            <Tangent
              datum={[controlPoints[0], controlPoints[2]]}
              stroke="var(--muted)"
              strokeDasharray="4 4"
              pointerEvents="none"
            />
            <Tangent
              datum={[controlPoints[1], controlPoints[3]]}
              stroke="var(--muted)"
              pointerEvents="none"
            />
            <Tangent
              datum={[controlPoints[2], controlPoints[4]]}
              stroke="var(--muted)"
              pointerEvents="none"
            />
            {controlPoints.map(([x, y], index) => {
              const cursor = draggingIndex === index ? "grabbing" : "grab";
              const label = [
                "Spiral center",
                "Start endpoint",
                "End endpoint",
                "Start tangent",
                "End tangent",
              ][index];
              if (index === 0) {
                return (
                  <circle
                    key={index}
                    cx={x}
                    cy={y}
                    r={5.5}
                    fill="var(--canvas-bg)"
                    stroke="var(--fg)"
                    strokeWidth={2}
                    role="button"
                    aria-label={label}
                    style={{ cursor }}
                    onMouseDown={handleCptMouseDown(index)}
                  />
                );
              }
              if (index === 1 || index === 2) {
                return (
                  <circle
                    key={index}
                    cx={x}
                    cy={y}
                    r={5.5}
                    fill="var(--accent)"
                    stroke="var(--canvas-bg)"
                    strokeWidth={1.5}
                    role="button"
                    aria-label={label}
                    style={{ cursor }}
                    onMouseDown={handleCptMouseDown(index)}
                  />
                );
              }
              return (
                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r={4.5}
                  fill="var(--fg)"
                  stroke="var(--canvas-bg)"
                  strokeWidth={1.5}
                  role="button"
                  aria-label={label}
                  style={{ cursor }}
                  onMouseDown={handleCptMouseDown(index)}
                />
              );
            })}
          </g>
        )}
      </>
    ),
    [
      data,
      enabled,
      datumIndex,
      controlPoints,
      draggingIndex,
      handleSpiralMouseDown,
      handleCptMouseDown,
    ]
  );

  return {
    renderData,
    handleMouseMove,
    handleMouseUp,
    resetEditing,
    selectIndex,
    selectedIndex: datumIndex,
  };
};
