const SNOWFLAKES = [
  { left: 5, size: 13, duration: 25, delay: -7, drift: 34 },
  { left: 19, size: 10, duration: 29, delay: -18, drift: -26 },
  { left: 35, size: 16, duration: 27, delay: -12, drift: 42 },
  { left: 49, size: 11, duration: 32, delay: -24, drift: -32 },
  { left: 63, size: 14, duration: 24, delay: -6, drift: 28 },
  { left: 79, size: 12, duration: 30, delay: -15, drift: -38 },
  { left: 94, size: 15, duration: 28, delay: -21, drift: -36 },
  { left: 13, size: 9, duration: 33, delay: -11, drift: -30 },
  { left: 28, size: 14, duration: 27, delay: -22, drift: -42 },
  { left: 43, size: 12, duration: 31, delay: -16, drift: 35 },
  { left: 57, size: 10, duration: 26, delay: -10, drift: -24 },
  { left: 72, size: 17, duration: 32, delay: -28, drift: 44 },
  { left: 86, size: 11, duration: 30, delay: -8, drift: 30 },
]

export default function WinterSnow() {
  return (
    <div className="winter-snow" aria-hidden="true">
      {SNOWFLAKES.map(({ left, size, duration, delay, drift }) => (
        <span
          key={left}
          style={{
            left: `${left}%`,
            fontSize: `${size}px`,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
            '--snow-drift': `${drift}px`,
          }}
        >
          ❄︎
        </span>
      ))}
    </div>
  )
}
