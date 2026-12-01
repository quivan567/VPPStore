const SNOWFLAKES = [
  { left: 5, size: 13, duration: 24, delay: 0, sway: 26, flutter: 7 },
  { left: 19, size: 10, duration: 30, delay: 2.8, sway: -20, flutter: 9 },
  { left: 35, size: 16, duration: 23, delay: 1.4, sway: 34, flutter: 8 },
  { left: 49, size: 11, duration: 29, delay: 5.2, sway: -28, flutter: 7.5 },
  { left: 63, size: 14, duration: 25, delay: 0.6, sway: 23, flutter: 9.5 },
  { left: 79, size: 12, duration: 32, delay: 3.6, sway: -34, flutter: 8.5 },
  { left: 94, size: 15, duration: 27, delay: 6.5, sway: -24, flutter: 7 },
  { left: 13, size: 9, duration: 31, delay: 1.9, sway: -23, flutter: 9.5 },
  { left: 28, size: 14, duration: 26, delay: 4.3, sway: -37, flutter: 8 },
  { left: 43, size: 12, duration: 28, delay: 7.6, sway: 30, flutter: 7 },
  { left: 57, size: 10, duration: 33, delay: 3.3, sway: -25, flutter: 10 },
  { left: 72, size: 17, duration: 28, delay: 8.3, sway: 36, flutter: 8.5 },
  { left: 86, size: 11, duration: 29, delay: 5.7, sway: 28, flutter: 7.5 },
]

export default function WinterSnow() {
  return (
    <div className="winter-snow" aria-hidden="true">
      {SNOWFLAKES.map(({ left, size, duration, delay, sway, flutter }) => (
        <span
          key={left}
          className="winter-snow-track"
          style={{
            left: `${left}%`,
            fontSize: `${size}px`,
            '--snow-fall-duration': `${duration}s`,
            '--snow-start-delay': `${delay}s`,
            '--snow-sway': `${sway}px`,
            '--snow-flutter-duration': `${flutter}s`,
          }}
        >
          <span className="winter-snow-flake">❄︎</span>
        </span>
      ))}
    </div>
  )
}
