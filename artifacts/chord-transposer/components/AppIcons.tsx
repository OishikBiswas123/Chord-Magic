import React from "react";
import Svg, { Circle, Line, Path } from "react-native-svg";

type IconProps = {
  size?: number;
  color?: string;
};

export function TransposeIcon({ size = 30, color = "#fff" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Music note head */}
      <Circle cx="5.6" cy="17.2" r="2.3" fill={color} />
      {/* Note stem rising up */}
      <Path
        d="M 7.9 17.2 V 5"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Beam connecting toward sliders */}
      <Path
        d="M 7.9 5 C 10.5 5 11.5 6 11.5 8"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Slider 1 */}
      <Line
        x1="11"
        y1="8"
        x2="21.5"
        y2="8"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Circle cx="14" cy="8" r="1.7" fill={color} />
      {/* Slider 2 */}
      <Line
        x1="11"
        y1="13"
        x2="21.5"
        y2="13"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Circle cx="17.5" cy="13" r="1.7" fill={color} />
      {/* Slider 3 */}
      <Line
        x1="11"
        y1="18"
        x2="21.5"
        y2="18"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Circle cx="13.5" cy="18" r="1.7" fill={color} />
    </Svg>
  );
}

export function ScaleIcon({ size = 30, color = "#fff" }: IconProps) {
  const cx = 12;
  const cy = 16;
  const inner = 7.6;
  const outer = 9.5;
  const ticks = [180, 156, 132, 108, 84, 60, 36, 12, -12].map((deg) => {
    const r = (deg * Math.PI) / 180;
    return {
      x1: cx + inner * Math.cos(r),
      y1: cy - inner * Math.sin(r),
      x2: cx + outer * Math.cos(r),
      y2: cy - outer * Math.sin(r),
      key: deg,
    };
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Speedometer arc */}
      <Path
        d="M 4.5 16 A 7.5 7.5 0 0 1 19.5 16"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity={0.55}
      />
      {/* Tick marks */}
      {ticks.map((t) => (
        <Line
          key={t.key}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={color}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      ))}
      {/* Music note inside */}
      <Circle cx="10.4" cy="15.4" r="1.7" fill={color} />
      <Path
        d="M 12.1 15.4 V 8.5"
        stroke={color}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <Path
        d="M 12.1 8.5 C 14 8.5 15.2 9.4 15.2 11"
        stroke={color}
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function TunerIcon({ size = 30, color = "#fff" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Left prong */}
      <Path
        d="M 9 4 V 14"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Right prong */}
      <Path
        d="M 15 4 V 14"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* U-bottom of fork */}
      <Path
        d="M 9 14 Q 9 17 12 17 Q 15 17 15 14"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
      />
      {/* Fork stem */}
      <Path
        d="M 12 17 V 21"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Sound waves left (inner) */}
      <Path
        d="M 6 7.5 Q 4 9 6 10.5"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Sound waves left (outer) */}
      <Path
        d="M 4 6 Q 1.5 9 4 12"
        stroke={color}
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
      {/* Sound waves right (inner) */}
      <Path
        d="M 18 7.5 Q 20 9 18 10.5"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Sound waves right (outer) */}
      <Path
        d="M 20 6 Q 22.5 9 20 12"
        stroke={color}
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
    </Svg>
  );
}

export function HeadstockIcon({ size = 30, color = "#fff" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Headstock outline pointing up */}
      <Path
        d="M 8.5 21 L 8.5 8 Q 8.5 3.5 12 2.5 Q 15.5 3.5 15.5 8 L 15.5 21"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Nut (thicker bar at bottom of headstock) */}
      <Path
        d="M 7.4 20.7 H 16.6"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Tuning pegs left side */}
      <Circle cx="6.2" cy="9" r="1.2" stroke={color} strokeWidth="1.3" fill="none" />
      <Circle cx="6.2" cy="13" r="1.2" stroke={color} strokeWidth="1.3" fill="none" />
      <Circle cx="6.2" cy="17" r="1.2" stroke={color} strokeWidth="1.3" fill="none" />
      {/* Tuning pegs right side */}
      <Circle cx="17.8" cy="9" r="1.2" stroke={color} strokeWidth="1.3" fill="none" />
      <Circle cx="17.8" cy="13" r="1.2" stroke={color} strokeWidth="1.3" fill="none" />
      <Circle cx="17.8" cy="17" r="1.2" stroke={color} strokeWidth="1.3" fill="none" />
      {/* Strings hint at bottom */}
      <Line x1="10" y1="22.5" x2="10" y2="23.5" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
      <Line x1="12" y1="22.5" x2="12" y2="23.5" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
      <Line x1="14" y1="22.5" x2="14" y2="23.5" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
    </Svg>
  );
}
