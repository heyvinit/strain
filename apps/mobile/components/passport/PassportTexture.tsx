import Svg, { Defs, Line, Path, Pattern, Rect } from 'react-native-svg';

import type { PassportTextureKey } from '@myrace/shared';

interface Props {
  texture: PassportTextureKey;
}

// Renders the subtle SVG texture over the gradient, mirroring the data-URI
// patterns from the web build (apps/web/lib/passport-themes.ts).
export function PassportTexture({ texture }: Props) {
  if (texture === 'none') return null;

  const stroke = 'rgba(255,255,255,0.05)';

  if (texture === 'grid') {
    return (
      <Svg style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
        <Defs>
          <Pattern id="myrace-passport-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <Path d="M 24 0 L 0 0 0 24" fill="none" stroke={stroke} strokeWidth="0.5" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#myrace-passport-grid)" />
      </Svg>
    );
  }

  if (texture === 'diagonal') {
    return (
      <Svg style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
        <Defs>
          <Pattern id="myrace-passport-diagonal" width="10" height="10" patternUnits="userSpaceOnUse">
            <Line x1="-1" y1="1" x2="1" y2="-1" stroke="rgba(255,255,255,0.04)" strokeWidth="0.8" />
            <Line x1="0" y1="10" x2="10" y2="0" stroke="rgba(255,255,255,0.04)" strokeWidth="0.8" />
            <Line x1="9" y1="11" x2="11" y2="9" stroke="rgba(255,255,255,0.04)" strokeWidth="0.8" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#myrace-passport-diagonal)" />
      </Svg>
    );
  }

  // linen
  return (
    <Svg style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
      <Defs>
        <Pattern id="myrace-passport-linen" width="4" height="4" patternUnits="userSpaceOnUse">
          <Rect width="1" height="4" fill="rgba(255,255,255,0.035)" />
          <Rect x="2" width="1" height="4" fill="rgba(255,255,255,0.02)" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#myrace-passport-linen)" />
    </Svg>
  );
}
