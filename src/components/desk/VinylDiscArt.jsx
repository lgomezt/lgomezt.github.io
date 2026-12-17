import React from 'react'

/**
 * Frameless 12-inch picture-disc wall vinyl ("The Blaze - DREAMER") projected
 * onto the exact 2D vanishing-point plane of the diagonal studio plaster wall,
 * spinning smoothly beneath a non-rotating anisotropic specular highlight.
 */
export default function VinylDiscArt({
  spinning = true,
  lightAngleDeg = -135,
  lightIntensity = 1,
  onClick,
}) {
  const sheenAngle = lightAngleDeg + 90
  const isScreenshot =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('screenshot') === '1'

  return (
    <div
      onClick={onClick}
      className="relative w-full h-full select-none cursor-pointer"
      style={{
        // Exact 3D wall-plane projective foreshortening matching the wall's +6.4° vanishing slope
        transform: 'skewY(6.4deg) skewX(-2.2deg) scaleX(0.915)',
      }}
    >
      {/* Physical 2mm vinyl outer edge standing slightly proud of the plaster wall */}
      <div
        aria-hidden="true"
        className="absolute inset-[0.6%] rounded-full pointer-events-none"
        style={{
          background: '#161310',
          transform: 'translate(2px, 1.5px)',
        }}
      />

      {/* Spinning Nano Banana 3 pressed picture-disc vinyl LP */}
      <div
        className="relative w-full h-full rounded-full will-change-transform"
        style={{
          animation:
            spinning && !isScreenshot
              ? 'deskVinylSpin 10.5s linear infinite'
              : 'none',
          transform: isScreenshot ? 'rotate(-6deg)' : undefined,
        }}
      >
        <img
          src="/desk/vinyl-dreamer-clean.webp"
          alt="The Blaze - DREAMER spinning vinyl record"
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      </div>

      {/* Non-rotating anisotropic specular reflection locked to the red lamp angle */}
      <div
        aria-hidden="true"
        className="absolute inset-[1.2%] rounded-full pointer-events-none transition-opacity duration-200"
        style={{
          background: `conic-gradient(
            from ${sheenAngle}deg at 50% 50%,
            transparent 0deg,
            rgba(255, 245, 222, ${0.22 * lightIntensity}) 20deg,
            rgba(255, 253, 244, ${0.36 * lightIntensity}) 31deg,
            rgba(255, 245, 222, ${0.18 * lightIntensity}) 43deg,
            transparent 66deg,
            transparent 180deg,
            rgba(255, 242, 214, ${0.14 * lightIntensity}) 202deg,
            rgba(255, 251, 238, ${0.24 * lightIntensity}) 212deg,
            transparent 236deg,
            transparent 360deg
          )`,
          mixBlendMode: 'screen',
        }}
      />

      {/* Subtle brass wall-mount spindle pin inside the center LP hole */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
      >
        <div
          className="w-[2.4%] h-[2.4%] rounded-full"
          style={{
            background:
              'radial-gradient(circle at 35% 35%, #E7C98B 0%, #8C6730 68%, #2E2112 100%)',
            boxShadow: '0 1px 2px rgba(0,0,0,0.65)',
          }}
        />
      </div>
    </div>
  )
}
