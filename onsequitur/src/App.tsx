import React, { useState, useEffect, ChangeEvent } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';

import ThreeRayMarch, { default_transfer } from './three_ray_march';
import { BezierSpiralDoc } from './BezierSpiralDoc';
import OffscreenTextInput from './offscreen_text_input';
import SocialIcon from './SocialIcon';
import GaudiCode from './GaudiCode';
import GaudiLanding from './GaudiLanding';

type Theme = 'dark' | 'light';

interface TextInputProps {
  onInputChange: (value: string) => void;
  initialText: string;
}

const CollapsibleTextInput: React.FC<TextInputProps> = ({ onInputChange, initialText }) => {
  const [inputValue, setInputValue] = useState<string>(initialText);
  const [isMinimized, setIsMinimized] = useState<boolean>(true);

  const handleInputChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(event.target.value);
    onInputChange(event.target.value);
  };

  return (
    <div className="flex items-start gap-2 mt-2">
      <button
        type="button"
        className="site-btn"
        onClick={() => setIsMinimized(!isMinimized)}
        aria-label={isMinimized ? 'Expand GLSL editor' : 'Collapse GLSL editor'}
      >
        {isMinimized ? '▶' : '▼'}
      </button>
      {isMinimized ? (
        <span className="site-prose text-xs self-center">
          &lt;--- if you really want to modify the glsl...
        </span>
      ) : (
        <textarea
          id="onsequitur-glsl"
          name="onsequitur-glsl"
          aria-label="Header GLSL transfer function"
          className="w-full h-48 text-sm font-mono p-2 rounded border outline-none bg-transparent site-prose site-rule"
          value={inputValue}
          onChange={handleInputChange}
        />
      )}
    </div>
  );
};

interface NavProps {
  theme: Theme;
  onToggleTheme: () => void;
}

const Navigation: React.FC<NavProps> = ({ theme, onToggleTheme }) => {
  const { pathname } = useLocation();

  const navItems = [
    { path: '/', label: 'about', active: pathname === '/' },
    {
      path: '/libgaudi',
      label: 'libgaudi',
      active:
        pathname.startsWith('/libgaudi') ||
        pathname === '/code' ||
        pathname.startsWith('/code/libgaudi'),
    },
    {
      path: '/bezier-spiral',
      label: 'bezier spiral',
      active:
        pathname === '/bezier-spiral' ||
        pathname === '/spiral' ||
        pathname === '/code/bezier-spiral',
    },
  ];

  return (
    <header className="max-w-4xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b site-rule">
      <div className="flex items-center gap-4">
        <nav className="flex items-center gap-4" aria-label="Primary">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`site-nav-link ${item.active ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <button
        type="button"
        className="site-btn"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      >
        {theme === 'dark' ? 'light' : 'dark'}
      </button>
    </header>
  );
};

const AboutView: React.FC = () => (
  <div className="max-w-2xl mx-auto site-prose text-left leading-relaxed">
    <p className="mb-4">
      This is the online portfolio for John Delaney. Eventually I'll blog about Darboux Cyclides,
      least-squares quadrics, and knotted surfaces — for now, there's a raymarched shader above and
      live Rust/WebGPU demos under{' '}
      <Link to="/libgaudi" className="underline" style={{ color: 'var(--accent)' }}>
        libgaudi
      </Link>
      .
    </p>
    <p className="site-muted text-sm">email: &quot;a dot pet dot rock at gmail dot com&quot;</p>
  </div>
);

const MainContent: React.FC = () => {
  const [data, setData] = useState('');
  const [canvas1, setCanvas1] = useState<HTMLCanvasElement | null>(null);
  const [uniqueKey, setUniqueKey] = useState('');
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = window.localStorage.getItem('onsequitur-theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('onsequitur-theme', theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <div className="site-shell flex flex-col">
      <div className="flex justify-center items-center h-48 px-4">
        <div className="w-full h-full flex justify-center items-center">
          <ThreeRayMarch
            className="w-full h-full"
            inputText={data}
            inputCanvas1={canvas1}
            uniqueKey={uniqueKey}
          />
        </div>
      </div>
      <div className="max-w-4xl w-full mx-auto px-6 my-2">
        <OffscreenTextInput
          onCanvas={setCanvas1}
          onText={setUniqueKey}
          initialText="OnSequitur"
        />
        <CollapsibleTextInput onInputChange={setData} initialText={default_transfer()} />
      </div>

      <div className="w-full">
        <Navigation theme={theme} onToggleTheme={toggleTheme} />
      </div>

      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-8">
        <Routes>
          <Route path="/" element={<AboutView />} />
          <Route path="/libgaudi" element={<GaudiLanding />} />
          <Route path="/libgaudi/:suite" element={<GaudiCode />} />
          <Route path="/libgaudi/:suite/:demo" element={<GaudiCode />} />
          <Route path="/libgaudi/:suite/:demo/:variant" element={<GaudiCode />} />
          <Route
            path="/bezier-spiral"
            element={
              <div className="site-prose">
                <BezierSpiralDoc />
              </div>
            }
          />
          <Route
            path="/spiral"
            element={
              <div className="site-prose">
                <BezierSpiralDoc />
              </div>
            }
          />
          <Route path="/code" element={<GaudiLanding />} />
          <Route path="/code/libgaudi" element={<GaudiLanding />} />
          <Route path="/code/libgaudi/:suite" element={<GaudiCode />} />
          <Route path="/code/libgaudi/:suite/:demo" element={<GaudiCode />} />
          <Route path="/code/libgaudi/:suite/:demo/:variant" element={<GaudiCode />} />
          <Route
            path="/code/bezier-spiral"
            element={
              <div className="site-prose">
                <BezierSpiralDoc />
              </div>
            }
          />
          <Route
            path="*"
            element={
              <div className="text-center py-12 site-muted">
                <p className="mb-3">Page not found.</p>
                <Link to="/" className="site-nav-link">
                  back to about
                </Link>
              </div>
            }
          />
        </Routes>
      </main>

      <footer className="max-w-4xl w-full mx-auto px-6 mt-8 pb-8 pt-4 border-t site-rule flex items-center gap-1">
        <SocialIcon url="https://github.com/apetrock/libgaudi" icon="github.svg" />
        <SocialIcon url="https://genart.social/@Onsequitur" icon="masto.svg" />
        <SocialIcon url="https://www.linkedin.com/in/john-delaney-9295073/" icon="linkedin.svg" />
      </footer>
    </div>
  );
};

function App() {
  return (
    <Router>
      <MainContent />
    </Router>
  );
}

export default App;
