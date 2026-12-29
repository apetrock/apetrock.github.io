import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

interface DemoEntry {
  id: string;
  label: string;
}

interface SuiteEntry {
  id: string;
  label: string;
  demos: DemoEntry[];
}

interface ParamOption {
  value: string;
  label: string;
}

type ParamDesc =
  | { kind: 'slider'; key: string; label: string; min: number; max: number; step: number; value: number }
  | { kind: 'toggle'; key: string; label: string; value: boolean }
  | { kind: 'select'; key: string; label: string; options: ParamOption[]; value: string }
  | { kind: 'text'; key: string; label: string; value: string; placeholder: string }
  | { kind: 'action'; key: string; label: string };

interface Citation {
  label: string;
  url: string;
}

interface AppState {
  suite: string;
  id: string;
  title: string;
  caption: string;
  citations: Citation[];
  is_animated: boolean;
  playing: boolean;
  spin: boolean;
  ssao: boolean;
  can_export_obj?: boolean;
  backend: string;
  params: ParamDesc[];
}

interface GaudiAppInstance {
  catalog_json(): string;
  select_demo(suite: string, demoId: string): string;
  state_json(): string;
  set_param(key: string, valueJson: string): boolean;
  set_playing(playing: boolean): void;
  set_spin(spin: boolean): void;
  set_ssao(enabled: boolean): void;
  set_bg(r: number, g: number, b: number): void;
  reset(): void;
  export_obj_json?(): string;
  reset_camera(): void;
  orbit(dx: number, dy: number): void;
  zoom(delta: number): void;
  resize(width: number, height: number): void;
  tick(dtSec: number): void;
  free(): void;
}

function parseCssRgb(colorStr: string): [number, number, number] {
  const m = colorStr.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (!m) return [0.04, 0.04, 0.05];
  return [
    Math.min(1, Math.max(0, Number(m[1]) / 255)),
    Math.min(1, Math.max(0, Number(m[2]) / 255)),
    Math.min(1, Math.max(0, Number(m[3]) / 255)),
  ];
}

function syncCanvasBg(app: GaudiAppInstance | null, canvas: HTMLCanvasElement | null) {
  if (!app || !canvas) return;
  const [r, g, b] = parseCssRgb(getComputedStyle(canvas).backgroundColor);
  app.set_bg(r, g, b);
}

const GaudiCode: React.FC = () => {
  const params = useParams<{ suite?: string; demo?: string; variant?: string }>();
  const suiteParam = params.suite || 'calder';
  const demoParam = params.demo || '';
  const variantParam = params.variant || '';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const appRef = useRef<GaudiAppInstance | null>(null);
  const dragRef = useRef<{ active: boolean; lx: number; ly: number }>({
    active: false,
    lx: 0,
    ly: 0,
  });
  const sliderTimersRef = useRef<Record<string, number>>({});
  const sliderDraftRef = useRef<Record<string, number>>({});

  const [catalog, setCatalog] = useState<SuiteEntry[]>([]);
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string>('');
  const [sliderDraft, setSliderDraft] = useState<Record<string, number>>({});

  const clearSliderTimers = useCallback(() => {
    Object.values(sliderTimersRef.current).forEach((id) => window.clearTimeout(id));
    sliderTimersRef.current = {};
    sliderDraftRef.current = {};
  }, []);

  const refreshState = useCallback((app: GaudiAppInstance) => {
    const next: AppState = JSON.parse(app.state_json());
    setState(next);
    setSliderDraft({});
    sliderDraftRef.current = {};
  }, []);

  const commitSlider = useCallback(
    (key: string, val: number) => {
      const t = sliderTimersRef.current[key];
      if (t !== undefined) {
        window.clearTimeout(t);
        delete sliderTimersRef.current[key];
      }
      delete sliderDraftRef.current[key];
      const app = appRef.current;
      if (!app) return;
      app.set_param(key, JSON.stringify(val));
      refreshState(app);
    },
    [refreshState]
  );

  const scheduleSlider = useCallback(
    (key: string, val: number) => {
      sliderDraftRef.current[key] = val;
      setSliderDraft((prev) => ({ ...prev, [key]: val }));
      const prevTimer = sliderTimersRef.current[key];
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }
      sliderTimersRef.current[key] = window.setTimeout(() => {
        delete sliderTimersRef.current[key];
        const latest = sliderDraftRef.current[key];
        if (latest !== undefined) {
          commitSlider(key, latest);
        }
      }, 180);
    },
    [commitSlider]
  );

  const flushSlider = useCallback(
    (key: string, fallback: number) => {
      if (sliderTimersRef.current[key] !== undefined || sliderDraftRef.current[key] !== undefined) {
        commitSlider(key, sliderDraftRef.current[key] ?? fallback);
      }
    },
    [commitSlider]
  );

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let themeObs: MutationObserver | null = null;
    let resizeObs: ResizeObserver | null = null;

    const sizeCanvas = (app: GaudiAppInstance | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        if (app) app.resize(w, h);
      }
    };

    const boot = async () => {
      try {
        const canvas = canvasRef.current;
        if (!canvas) return;
        sizeCanvas(null);

        const modUrl = `${process.env.PUBLIC_URL || ''}/wasm/gaudi_wasm.js`;
        // eslint-disable-next-line no-eval
        const mod = await import(/* webpackIgnore: true */ modUrl);
        await mod.default();
        if (cancelled) return;

        const app: GaudiAppInstance = await mod.GaudiApp.new(canvas, suiteParam, demoParam);
        if (cancelled) {
          app.free();
          return;
        }
        if (variantParam) {
          app.set_param('variant', JSON.stringify(variantParam));
        }
        appRef.current = app;
        syncCanvasBg(app, canvas);

        setCatalog(JSON.parse(app.catalog_json()));
        refreshState(app);

        themeObs = new MutationObserver(() => {
          syncCanvasBg(appRef.current, canvasRef.current);
        });
        themeObs.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme'],
        });

        if (typeof ResizeObserver !== 'undefined') {
          resizeObs = new ResizeObserver(() => sizeCanvas(appRef.current));
          resizeObs.observe(canvas);
        }

        const onWheel = (e: WheelEvent) => {
          e.preventDefault();
          appRef.current?.zoom(e.deltaY);
        };
        canvas.addEventListener('wheel', onWheel, { passive: false });

        let lastT = performance.now();
        const frame = (now: number) => {
          if (cancelled) return;
          const dt = Math.min(0.05, Math.max(0.0, (now - lastT) * 0.001));
          lastT = now;
          app.tick(dt);
          rafId = requestAnimationFrame(frame);
        };
        rafId = requestAnimationFrame(frame);

        return () => {
          canvas.removeEventListener('wheel', onWheel);
        };
      } catch (err) {
        if (!cancelled) {
          setError(String(err));
        }
      }
      return undefined;
    };

    let cleanupWheel: (() => void) | undefined;
    boot().then((fn) => {
      cleanupWheel = fn;
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearSliderTimers();
      if (cleanupWheel) cleanupWheel();
      if (themeObs) themeObs.disconnect();
      if (resizeObs) resizeObs.disconnect();
      if (appRef.current) {
        appRef.current.free();
        appRef.current = null;
      }
    };
    // Boot once on mount; route changes are handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const app = appRef.current;
    if (!app || catalog.length === 0) return;
    clearSliderTimers();
    const sObj = catalog.find((s) => s.id === suiteParam) || catalog[0];
    const dId = sObj.demos.some((d) => d.id === demoParam) ? demoParam : sObj.demos[0].id;
    app.select_demo(sObj.id, dId);
    if (variantParam) {
      app.set_param('variant', JSON.stringify(variantParam));
    }
    syncCanvasBg(app, canvasRef.current);
    refreshState(app);
  }, [suiteParam, demoParam, variantParam, catalog, refreshState, clearSliderTimers]);

  const activeSuite = catalog.find((s) => s.id === state?.suite) || catalog[0];

  const handleParam = (key: string, val: unknown) => {
    const app = appRef.current;
    if (!app) return;
    app.set_param(key, JSON.stringify(val));
    refreshState(app);
  };

  const handleExportObj = useCallback(() => {
    const app = appRef.current;
    if (!app?.export_obj_json) return;
    const raw = app.export_obj_json();
    if (!raw) return;
    const parsed = JSON.parse(raw) as { filename: string; content: string };
    const blob = new Blob([parsed.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = parsed.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  return (
    <div className="gaudi-viewer">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
        <span className="text-sm font-medium">
          <Link to="/libgaudi" className="no-underline hover:underline" style={{ color: 'var(--accent)' }}>
            libgaudi
          </Link>
          <span className="site-muted font-normal"> / </span>
          {activeSuite ? (
            <a
              href={`https://github.com/apetrock/${activeSuite.id}`}
              target="_blank"
              rel="noreferrer"
              className="gaudi-repo-link font-normal"
            >
              github.com/apetrock/{activeSuite.id} ↗
            </a>
          ) : (
            <span className="site-muted font-normal">live WebAssembly demos</span>
          )}
        </span>
        <span className="gaudi-backend">{error ? 'error' : state?.backend || 'loading…'}</span>
      </div>

      {catalog.length > 0 && (
        <>
          <nav className="gaudi-nav" aria-label="Suites">
            {catalog.map((s) => (
              <Link
                key={s.id}
                to={`/libgaudi/${s.id}/${s.demos[0].id}`}
                className={state?.suite === s.id ? 'active' : ''}
              >
                {s.label}
              </Link>
            ))}
          </nav>
          {activeSuite && (
            <nav className="gaudi-nav sub" aria-label="Demos">
              {activeSuite.demos.map((d) => (
                <Link
                  key={d.id}
                  to={`/libgaudi/${activeSuite.id}/${d.id}`}
                  className={state?.id === d.id ? 'active' : ''}
                >
                  {d.label}
                </Link>
              ))}
            </nav>
          )}
        </>
      )}

      <canvas
        ref={canvasRef}
        className="gaudi-canvas"
        onPointerDown={(e) => {
          dragRef.current = { active: true, lx: e.clientX, ly: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active || !appRef.current) return;
          appRef.current.orbit(e.clientX - dragRef.current.lx, e.clientY - dragRef.current.ly);
          dragRef.current.lx = e.clientX;
          dragRef.current.ly = e.clientY;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onDoubleClick={() => appRef.current?.reset_camera()}
      />

      {state && (
        <>
          <div className="gaudi-bar">
            {state.is_animated && (
              <button
                type="button"
                onClick={() => {
                  const next = !state.playing;
                  appRef.current?.set_playing(next);
                  setState({ ...state, playing: next });
                }}
              >
                {state.playing ? 'pause' : 'play'}
              </button>
            )}
            <label>
              <input
                type="checkbox"
                checked={state.spin}
                onChange={(e) => {
                  appRef.current?.set_spin(e.target.checked);
                  setState({ ...state, spin: e.target.checked });
                }}
              />
              spin
            </label>
            <label>
              <input
                type="checkbox"
                checked={state.ssao}
                onChange={(e) => {
                  appRef.current?.set_ssao(e.target.checked);
                  setState({ ...state, ssao: e.target.checked });
                }}
              />
              ssao
            </label>
            <button
              type="button"
              onClick={() => {
                if (!appRef.current) return;
                appRef.current.reset();
                refreshState(appRef.current);
              }}
            >
              reset
            </button>
            {state.can_export_obj && (
              <button type="button" onClick={handleExportObj}>
                export .obj
              </button>
            )}
          </div>

          {state.params.length > 0 && (
            <div className="gaudi-params">
              {state.params.map((p) => {
                if (p.kind === 'slider') {
                  const v = sliderDraft[p.key] ?? p.value;
                  const dec = p.step < 0.01 ? 3 : 2;
                  return (
                    <label key={p.key}>
                      {p.label}
                      <input
                        type="range"
                        min={p.min}
                        max={p.max}
                        step={p.step}
                        value={v}
                        onChange={(e) => {
                          scheduleSlider(p.key, Number(e.target.value));
                        }}
                        onPointerUp={(e) => {
                          flushSlider(p.key, Number(e.currentTarget.value));
                        }}
                        onKeyUp={(e) => {
                          flushSlider(p.key, Number(e.currentTarget.value));
                        }}
                        onBlur={(e) => {
                          flushSlider(p.key, Number(e.currentTarget.value));
                        }}
                      />
                      <span className="gaudi-val">{Number(v).toFixed(dec)}</span>
                    </label>
                  );
                }
                if (p.kind === 'toggle') {
                  return (
                    <label key={p.key}>
                      <input
                        type="checkbox"
                        checked={p.value}
                        onChange={(e) => handleParam(p.key, e.target.checked)}
                      />
                      {p.label}
                    </label>
                  );
                }
                if (p.kind === 'select') {
                  return (
                    <label key={p.key}>
                      {p.label}
                      <select
                        value={p.value}
                        onChange={(e) => handleParam(p.key, e.target.value)}
                      >
                        {p.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                }
                if (p.kind === 'text') {
                  return (
                    <label key={p.key}>
                      {p.label}
                      <input
                        type="text"
                        defaultValue={p.value}
                        key={`${state.suite}-${state.id}-${p.key}-${p.value}`}
                        placeholder={p.placeholder}
                        size={16}
                        onBlur={(e) => handleParam(p.key, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleParam(p.key, e.currentTarget.value);
                          }
                        }}
                      />
                    </label>
                  );
                }
                return (
                  <button key={p.key} type="button" onClick={() => handleParam(p.key, null)}>
                    {p.label}
                  </button>
                );
              })}
            </div>
          )}

          <p className="gaudi-caption">{state.caption}</p>
          {state.citations && state.citations.length > 0 && (
            <ul className="gaudi-refs">
              {state.citations.map((c) => (
                <li key={c.url + c.label}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer">
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {error && <p className="gaudi-error">{error}</p>}
    </div>
  );
};

export default GaudiCode;
