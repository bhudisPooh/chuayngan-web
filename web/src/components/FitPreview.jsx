import { useEffect, useRef, useState } from 'react'

// Shows a fixed-size drawing (a sign) scaled down to fit the width it is given.
export default function FitPreview({ width, height, children }) {
  const box = useRef(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = box.current
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])
  return (
    <div ref={box} className="w-full" style={{ maxWidth: width }}>
      <div className="origin-top-left shadow-[0_20px_50px_rgba(42,32,36,.18)]" style={{ width, height, zoom: scale }}>{children}</div>
    </div>
  )
}
