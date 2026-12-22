import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, RotateCcw, SplinePointerIcon, Trash2, Undo2 } from "lucide-react";
import {
  createInitialSpirals,
  type SpiralSegment,
  type Vec10,
  useBezierSpiralData,
  useBezierSpiralTool,
} from "./useBezierSpiral";

export const BezierSpiralDrawer: React.FC = () => {
  const [data, setData] = useState<SpiralSegment[]>(() =>
    createInitialSpirals()
  );
  const [toolEnabled, setToolEnabled] = useState<boolean>(false);
  const nextIdRef = useRef<number>(100);
  const svgRef = useRef<SVGSVGElement>(null);

  const addSegment = useCallback((datum: Vec10, chainId: number) => {
    const id = nextIdRef.current++;
    setData((prev) => [...prev, { id, chainId, datum }]);
  }, []);

  const {
    drawToolMarks,
    handleToolMouseDown,
    handleToolMouseMove,
    cancelDrawing,
    undoPoint,
    stepHint,
    hasInProgress,
  } = useBezierSpiralTool(addSegment, svgRef, toolEnabled);

  const {
    renderData,
    handleMouseMove,
    handleMouseUp,
    resetEditing,
    selectIndex,
    selectedIndex,
  } = useBezierSpiralData(data, setData, svgRef, !toolEnabled, 0);

  const switchToDraw = useCallback(() => {
    resetEditing();
    setToolEnabled(true);
  }, [resetEditing]);

  const switchToEdit = useCallback(() => {
    cancelDrawing();
    setToolEnabled(false);
  }, [cancelDrawing]);

  const handleUndo = useCallback(() => {
    if (toolEnabled && hasInProgress) {
      undoPoint();
      return;
    }
    setData((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      if (selectedIndex !== null && selectedIndex >= next.length) {
        selectIndex(next.length > 0 ? next.length - 1 : null);
      }
      return next;
    });
  }, [toolEnabled, hasInProgress, undoPoint, selectedIndex, selectIndex]);

  const handleClear = useCallback(() => {
    setData([]);
    resetEditing();
    cancelDrawing();
    setToolEnabled(true);
  }, [resetEditing, cancelDrawing]);

  const handleReset = useCallback(() => {
    setData(createInitialSpirals());
    cancelDrawing();
    setToolEnabled(false);
    selectIndex(0);
  }, [cancelDrawing, selectIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (toolEnabled) {
        cancelDrawing();
      } else {
        resetEditing();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toolEnabled, cancelDrawing, resetEditing]);

  const activeBtnStyle = (active: boolean): React.CSSProperties =>
    active
      ? {
          backgroundColor: "var(--accent)",
          borderColor: "var(--accent)",
          color: "#ffffff",
        }
      : {};

  const hint = toolEnabled
    ? stepHint
    : selectedIndex !== null
      ? "Drag hollow ring (center), accent dots (endpoints), or solid dots (tangents). Right-click/Esc clears selection."
      : "Click a spiral to select and edit, or switch to Draw to add segments.";

  return (
    <div className="w-full">
      <div className="relative w-full">
        <div
          style={{
            position: "absolute",
            top: "10px",
            left: "10px",
            zIndex: 10,
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <button
            title="Draw spiral (Pencil)"
            aria-label="Draw spiral"
            type="button"
            className="site-btn flex items-center justify-center"
            style={{ width: 34, height: 34, padding: 0, ...activeBtnStyle(toolEnabled) }}
            onClick={switchToDraw}
          >
            <Pencil size={16} />
          </button>
          <button
            title="Edit control points"
            aria-label="Edit control points"
            type="button"
            className="site-btn flex items-center justify-center"
            style={{ width: 34, height: 34, padding: 0, ...activeBtnStyle(!toolEnabled) }}
            onClick={switchToEdit}
          >
            <SplinePointerIcon size={16} />
          </button>
          <button
            title="Undo"
            aria-label="Undo"
            type="button"
            className="site-btn flex items-center justify-center"
            style={{ width: 34, height: 34, padding: 0 }}
            onClick={handleUndo}
            disabled={!hasInProgress && data.length === 0}
          >
            <Undo2 size={15} />
          </button>
          <button
            title="Clear canvas"
            aria-label="Clear canvas"
            type="button"
            className="site-btn flex items-center justify-center"
            style={{ width: 34, height: 34, padding: 0 }}
            onClick={handleClear}
          >
            <Trash2 size={15} />
          </button>
          <button
            title="Reset starter spiral"
            aria-label="Reset starter spiral"
            type="button"
            className="site-btn flex items-center justify-center"
            style={{ width: 34, height: 34, padding: 0 }}
            onClick={handleReset}
          >
            <RotateCcw size={15} />
          </button>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 760 360"
          role="application"
          aria-label="Bezier Spiral Editor"
          className="w-full block rounded"
          style={{
            height: 360,
            backgroundColor: "var(--canvas-bg)",
            border: "1px solid var(--rule)",
            cursor: toolEnabled ? "crosshair" : "default",
            userSelect: "none",
          }}
          onMouseDown={toolEnabled ? handleToolMouseDown : resetEditing}
          onMouseMove={toolEnabled ? handleToolMouseMove : handleMouseMove}
          onMouseUp={toolEnabled ? undefined : handleMouseUp}
          onMouseLeave={toolEnabled ? undefined : handleMouseUp}
          onContextMenu={(e) => {
            e.preventDefault();
            if (toolEnabled) {
              cancelDrawing();
            } else {
              resetEditing();
            }
          }}
        >
          {drawToolMarks()}
          {renderData()}
        </svg>
      </div>
      <p className="site-muted text-xs mt-2">{hint}</p>
    </div>
  );
};

export default BezierSpiralDrawer;
