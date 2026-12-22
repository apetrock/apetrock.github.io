import React, { useRef, useEffect, useCallback, useState } from 'react';

const OffscreenTextInput = ({ onCanvas, onText, initialText = '' }) => {
    const [value, setValue] = useState(initialText);
    const canvasRef = useRef(null);
    const currentText = useRef(initialText);

    const fillText = useCallback((canvas, text) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.font = "340px ccaps";
      ctx.fillStyle = "white";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);
      onCanvas(canvas);
      onText(text);
    }, [onCanvas, onText]);

    useEffect(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 2048;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      canvasRef.current = canvas;
      currentText.current = initialText;
      setValue(initialText);
    }, [initialText]);

    useEffect(() => {
      let cancelled = false;
      const font = new FontFace('ccaps', `url(${process.env.PUBLIC_URL}/ccaps.ttf)`);
      font.load().then((loadedFont) => {
        if (cancelled) return;
        document.fonts.add(loadedFont);
        fillText(canvasRef.current, currentText.current);
      }).catch((error) => {
        console.error('Failed to load font', error);
      });
      return () => {
        cancelled = true;
      };
    }, [fillText]);

    const handleChange = (e) => {
      const next = e.target.value;
      setValue(next);
      currentText.current = next;
      fillText(canvasRef.current, next);
    };

    return (
      <div className="flex flex-wrap items-center gap-2 w-full">
        <input
          id="onsequitur-text"
          name="onsequitur-text"
          aria-label="Header text"
          type="text"
          value={value}
          onChange={handleChange}
          className="text-sm font-mono border site-rule rounded outline-none bg-transparent site-prose text-left px-2 py-1"
        />
        <span className="site-prose text-xs">&lt;--- try typing some text!</span>
      </div>
    );
};

export default OffscreenTextInput;