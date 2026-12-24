import React from 'react';

interface EarbudsArtProps {
  connected: boolean;
  oneButton?: boolean;
  brandLabel?: string;
  variant?: 'case' | 'hero';
  className?: string;
}

export const EarbudsArt: React.FC<EarbudsArtProps> = ({
  connected,
  oneButton = false,
  brandLabel = 'realme',
  variant = 'case',
  className = '',
}) => {
  const ledColor = connected ? '#22C55E' : '#9CA3AF';
  const label = (brandLabel || '').toLowerCase().slice(0, 8);

  if (oneButton) {
    return (
      <svg
        viewBox="0 0 180 120"
        className={`earbuds-art ${connected ? 'is-on' : 'off'} ${className}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <ellipse cx="90" cy="108" rx="48" ry="6" fill="rgba(0,0,0,0.09)" />
        <path
          d="M42 74 C36 30, 144 30, 138 74"
          stroke="var(--text)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeOpacity="0.88"
        />
        <rect x="34" y="64" width="14" height="28" rx="7" fill="var(--text)" fillOpacity="0.92" />
        <rect x="132" y="64" width="14" height="28" rx="7" fill="var(--text)" fillOpacity="0.92" />
        <circle cx="90" cy="36" r="4" fill={ledColor} />
        <circle cx="62" cy="84" r="9" fill="var(--text)" fillOpacity="0.95" />
        <circle cx="62" cy="84" r="3" fill="var(--accent)" />
        <circle cx="118" cy="84" r="9" fill="var(--text)" fillOpacity="0.95" />
        <circle cx="118" cy="84" r="3" fill="var(--accent)" />
      </svg>
    );
  }

  /* Screen 3 dramatic hero variant: floating white chrome-stem earbuds rising above open case */
  if (variant === 'hero') {
    return (
      <svg
        viewBox="0 0 280 230"
        className={`earbuds-art hero ${connected ? 'is-on' : 'off'} ${className}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="rmHeroGlow" cx="50%" cy="54%" r="48%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.34" />
            <stop offset="65%" stopColor="var(--accent)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rmHeroShell" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#F5F6F8" />
            <stop offset="100%" stopColor="#E1E5EB" />
          </linearGradient>
          <linearGradient id="rmHeroStem" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#D8DCE4" />
            <stop offset="72%" stopColor="#8E96A4" />
            <stop offset="100%" stopColor="#E9ECF1" />
          </linearGradient>
          <linearGradient id="rmHeroLid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8F9FB" />
            <stop offset="100%" stopColor="#E1E4EB" />
          </linearGradient>
          <linearGradient id="rmHeroCavity" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E7E9EF" />
            <stop offset="100%" stopColor="#CFD4DE" />
          </linearGradient>
          <filter id="rmHeroDrop" x="-20%" y="-20%" width="140%" height="145%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#141414" floodOpacity="0.12" />
          </filter>
        </defs>

        <circle cx="140" cy="126" r="102" fill="url(#rmHeroGlow)" />
        <ellipse cx="140" cy="218" rx="82" ry="8" fill="rgba(0,0,0,0.08)" />

        {/* Open glossy white charging case base */}
        <g filter="url(#rmHeroDrop)">
          <path
            d="M64 148 C64 98, 216 98, 216 148 L210 162 L70 162 Z"
            fill="url(#rmHeroLid)"
            stroke="rgba(0,0,0,0.06)"
            strokeWidth="1.2"
          />
          <path
            d="M72 154 C72 108, 208 108, 208 154 C208 164, 178 172, 140 172 C102 172, 72 164, 72 154 Z"
            fill="url(#rmHeroCavity)"
          />
          {/* Hinge bar */}
          <rect x="122" y="153" width="36" height="4" rx="2" fill="#BFC5D1" />

          <path
            d="M62 158 C62 152, 218 152, 218 158 L213 190 C208 214, 180 220, 140 220 C100 220, 72 214, 67 190 Z"
            fill="url(#rmHeroShell)"
            stroke="rgba(0,0,0,0.06)"
            strokeWidth="1.2"
          />
          <path d="M68 158 C100 166, 180 166, 212 158" stroke="rgba(0,0,0,0.08)" strokeWidth="2" fill="none" />
          <circle cx="140" cy="176" r="3" fill={ledColor} />
          {connected && <circle cx="140" cy="176" r="6.5" fill={ledColor} fillOpacity="0.24" />}
          <text
            x="140"
            y="198"
            textAnchor="middle"
            fontSize="14"
            fontWeight="600"
            letterSpacing="0.5"
            fill="#8D93A0"
            style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            {label}
          </text>
        </g>

        {/* Left large floating white earbud with metallic stem */}
        <g className="eb-float-a" filter="url(#rmHeroDrop)">
          <g transform="translate(68, 52) rotate(-3 40 40)">
            {/* Silicone tip */}
            <ellipse cx="14" cy="30" rx="13" ry="11" fill="#F2F4F7" stroke="rgba(0,0,0,0.08)" strokeWidth="1" />
            <ellipse cx="9" cy="30" rx="6" ry="8" fill="#1C2026" />
            {/* Earbud head */}
            <path
              d="M16 14 C28 6, 48 10, 52 24 C55 37, 45 48, 30 47 C18 46, 11 36, 12 24 C12 20, 14 16, 16 14 Z"
              fill="url(#rmHeroShell)"
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="1"
            />
            <ellipse cx="34" cy="24" rx="5" ry="3.5" fill="#1E2026" />
            {/* Metallic chrome stem */}
            <rect x="33" y="34" width="16" height="62" rx="7" fill="url(#rmHeroStem)" stroke="rgba(0,0,0,0.08)" strokeWidth="0.8" />
            <rect x="36" y="42" width="3" height="44" rx="1.5" fill="rgba(255,255,255,0.8)" />
          </g>
        </g>

        {/* Right floating angled white earbud */}
        <g className="eb-float-b" filter="url(#rmHeroDrop)">
          <g transform="translate(154, 18) rotate(8 42 42)">
            {/* Ear tip */}
            <ellipse cx="22" cy="34" rx="15" ry="12" fill="#F2F4F7" stroke="rgba(0,0,0,0.08)" strokeWidth="1" />
            <ellipse cx="18" cy="36" rx="5.5" ry="4" fill="#1E2026" />
            {/* Earbud body */}
            <path
              d="M20 14 C34 4, 58 8, 63 26 C67 42, 54 54, 36 52 C22 50, 14 38, 16 24 C16 20, 18 16, 20 14 Z"
              fill="url(#rmHeroShell)"
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="1"
            />
            <ellipse cx="44" cy="24" rx="5.5" ry="3.5" fill="#1E2026" />
            <circle cx="52" cy="33" r="2.2" fill="#1E2026" />
            {/* Glossy white stem */}
            <rect x="38" y="44" width="15" height="52" rx="7.5" fill="url(#rmHeroShell)" stroke="rgba(0,0,0,0.08)" strokeWidth="0.9" />
            <text
              x="45.5"
              y="84"
              textAnchor="middle"
              fontSize="7"
              fontWeight="700"
              fill="#7A808E"
            >
              R
            </text>
          </g>
        </g>
      </svg>
    );
  }

  /* Screen 2 default variant: glossy white open case with yellow interior cavity */
  return (
    <svg
      viewBox="0 0 210 156"
      className={`earbuds-art ${connected ? 'is-on' : 'off'} ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rmCaseOuter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--art-case-top)" />
          <stop offset="72%" stopColor="var(--art-case-top)" />
          <stop offset="100%" stopColor="var(--art-case-bot)" />
        </linearGradient>
        <linearGradient id="rmLidOuter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5F6F8" />
          <stop offset="100%" stopColor="#E1E4E9" />
        </linearGradient>
        <linearGradient id="rmCavityYellow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE17D" />
          <stop offset="55%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="#E5AB00" />
        </linearGradient>
        <linearGradient id="rmCavityShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F7C938" />
          <stop offset="100%" stopColor="#D79E00" />
        </linearGradient>
        <linearGradient id="rmBudGloss" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F0F2F5" />
          <stop offset="100%" stopColor="#CFD4DC" />
        </linearGradient>
        <linearGradient id="rmSpec" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id="rmSoftShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.12" />
        </filter>
      </defs>

      <ellipse cx="105" cy="144" rx="58" ry="6.5" fill="rgba(0,0,0,0.09)" />

      <g filter="url(#rmSoftShadow)">
        <path
          d="M36 68 C36 22, 174 22, 174 68 L170 81 L40 81 Z"
          fill="url(#rmLidOuter)"
          stroke="var(--art-stroke)"
          strokeWidth="1.2"
        />
        <path
          d="M42 74 C42 29, 168 29, 168 74 C168 83, 140 89, 105 89 C70 89, 42 83, 42 74 Z"
          fill="url(#rmCavityYellow)"
        />
        <path
          d="M52 72 C52 38, 158 38, 158 72 C158 79, 134 84, 105 84 C76 84, 52 79, 52 72 Z"
          fill="url(#rmCavityShade)"
          fillOpacity="0.55"
        />
        <path d="M90 80 H120" stroke="#B98700" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />

        <g className="eb-float-a">
          <ellipse cx="64" cy="70" rx="8.5" ry="7" fill="#FDE047" stroke="#E0B100" strokeWidth="0.6" />
          <ellipse cx="65" cy="68" rx="4.2" ry="5" fill="#1F242D" />
          <path
            d="M66 57 C74 52, 86 55, 89 65 C91 72, 86 80, 77 81 C68 82, 60 76, 61 67 C61 62, 63 59, 66 57 Z"
            fill="url(#rmBudGloss)"
            stroke="rgba(0,0,0,0.08)"
            strokeWidth="0.8"
          />
          <ellipse cx="77" cy="64" rx="3.2" ry="2.2" fill="#1E2024" />
          <rect x="75" y="75" width="7.5" height="10" rx="3.5" fill="#DDE1E7" />
        </g>

        <g className="eb-float-b">
          <ellipse cx="146" cy="70" rx="8.5" ry="7" fill="#FDE047" stroke="#E0B100" strokeWidth="0.6" />
          <ellipse cx="145" cy="68" rx="4.2" ry="5" fill="#1F242D" />
          <path
            d="M144 57 C136 52, 124 55, 121 65 C119 72, 124 80, 133 81 C142 82, 150 76, 149 67 C149 62, 147 59, 144 57 Z"
            fill="url(#rmBudGloss)"
            stroke="rgba(0,0,0,0.08)"
            strokeWidth="0.8"
          />
          <ellipse cx="133" cy="64" rx="3.2" ry="2.2" fill="#1E2024" />
          <rect x="127.5" y="75" width="7.5" height="10" rx="3.5" fill="#DDE1E7" />
        </g>

        <path
          d="M35 80 C35 76, 175 76, 175 80 L172 103 C168 131, 144 142, 105 142 C66 142, 42 131, 38 103 Z"
          fill="url(#rmCaseOuter)"
          stroke="var(--art-stroke)"
          strokeWidth="1.1"
        />
        <path
          d="M40 80 C65 86, 145 86, 170 80"
          stroke="rgba(0,0,0,0.08)"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M48 92 C72 99, 138 99, 162 92"
          stroke="url(#rmSpec)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="105" cy="95" r="2.6" fill={ledColor} />
        {connected && <circle cx="105" cy="95" r="5.5" fill={ledColor} fillOpacity="0.22" />}

        <text
          x="105"
          y="117"
          textAnchor="middle"
          fontSize="12"
          fontWeight="600"
          letterSpacing="0.4"
          fill="currentColor"
          fillOpacity="0.34"
          style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          {label}
        </text>
      </g>
    </svg>
  );
};
