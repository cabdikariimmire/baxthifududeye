import React, { useRef, useState, useEffect, useCallback } from 'react';

/**
 * A4ScaleWrapper — Responsive container that scales A4 document pages
 * to fit the available width while preserving exact A4 proportions.
 *
 * The logical A4 page is 210mm wide (≈793.7px at 96 DPI).
 * This wrapper measures its parent container and applies CSS transform: scale()
 * so the page shrinks gracefully on smaller screens without changing
 * the internal document dimensions.
 */
const A4_WIDTH_PX = 793.7; // 210mm at 96 DPI
const A4_HEIGHT_PX = 1122.5; // 297mm at 96 DPI

const A4ScaleWrapper = ({ children, className = '', pageCount = 1 }) => {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  const recalcScale = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const style = window.getComputedStyle(containerRef.current);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const availableWidth = Math.max(0, rect.width - padX);
    const newScale = Math.min(1, availableWidth / A4_WIDTH_PX);
    setScale(newScale);
  }, []);

  useEffect(() => {
    recalcScale();

    const ro = new ResizeObserver(() => {
      recalcScale();
    });

    if (containerRef.current) {
      ro.observe(containerRef.current);
    }

    return () => ro.disconnect();
  }, [recalcScale]);

  // Total unscaled height of the pages plus inter-page gaps
  const unscaledHeight = A4_HEIGHT_PX * pageCount + (pageCount > 1 ? (pageCount - 1) * 32 : 0);
  // Calculate scaled height to pull following layout up and eliminate dead space
  const scaledHeight = unscaledHeight * scale;
  const heightDifference = scaledHeight - unscaledHeight;

  return (
    <div
      ref={containerRef}
      className={`a4-workspace ${className}`}
    >
      <div
        className="a4-scale-container"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          width: `${A4_WIDTH_PX}px`,
          minHeight: `${A4_HEIGHT_PX}px`,
          marginBottom: scale < 1 ? `${heightDifference}px` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default A4ScaleWrapper;
