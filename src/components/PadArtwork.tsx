import { useState } from 'react';
import { PAD_PHOTO_MAP } from '../data/padMedia';
import type { SoundPadItem } from '../data/sounds';
import { PadIcon } from './PadIcon';

interface PadArtworkProps {
  sound: SoundPadItem;
  isActive: boolean;
}

/**
 * Full-color illustrated 1977 collector-card portraits for iconic character & droid pads,
 * plus fallback artwork if any photo asset fails to load.
 */
function CharacterPortrait({ sound }: { sound: SoundPadItem }) {
  switch (sound.id) {
    case 'vader-breath':
    case 'imperial-march': {
      const isMarch = sound.id === 'imperial-march';
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id={`vader-bg-${sound.id}`} cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor={isMarch ? '#7F1D1D' : '#991B1B'} stopOpacity="0.85" />
              <stop offset="55%" stopColor="#1B1016" />
              <stop offset="100%" stopColor="#080A0F" />
            </radialGradient>
            <linearGradient id={`vader-shell-${sound.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B4252" />
              <stop offset="35%" stopColor="#12161E" />
              <stop offset="100%" stopColor="#05070B" />
            </linearGradient>
            <linearGradient id={`vader-gloss-${sound.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#94A3B8" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.22" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill={`url(#vader-bg-${sound.id})`} />
          {/* Background Death Star wall grid */}
          <g stroke="#EF4444" strokeOpacity="0.14" strokeWidth="1">
            <line x1="0" y1="36" x2="320" y2="36" />
            <line x1="0" y1="72" x2="320" y2="72" />
            <line x1="0" y1="108" x2="320" y2="108" />
            <rect x="28" y="42" width="16" height="58" rx="8" fill="#EF4444" fillOpacity="0.12" />
            <rect x="276" y="42" width="16" height="58" rx="8" fill="#EF4444" fillOpacity="0.12" />
          </g>
          {isMarch && (
            <g opacity="0.32">
              <circle cx="255" cy="52" r="34" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1="221" y1="53" x2="289" y2="53" stroke="#0F172A" strokeWidth="2.5" />
              <circle cx="242" cy="40" r="9" fill="#0F172A" stroke="#64748B" strokeWidth="1.2" />
            </g>
          )}
          {/* Helmet Dome & Flared Skirt */}
          <path
            d="M160 18 C118 18 98 48 96 86 L72 152 L114 166 L160 170 L206 166 L248 152 L224 86 C222 48 202 18 160 18 Z"
            fill={`url(#vader-shell-${sound.id})`}
            stroke="#475569"
            strokeWidth="1.8"
          />
          {/* Specular Dome Ridge */}
          <path d="M160 19 L160 92" stroke="#64748B" strokeWidth="3" strokeOpacity="0.45" />
          <path
            d="M112 46 C122 30 142 24 156 24 C144 36 132 54 126 78 Z"
            fill={`url(#vader-gloss-${sound.id})`}
          />
          {/* Brow & Menacing Lenses */}
          <path d="M104 88 Q160 72 216 88 L208 98 Q160 86 112 98 Z" fill="#090C12" stroke="#334155" strokeWidth="1.2" />
          <path d="M116 95 L150 100 L144 114 L118 109 Z" fill="#0A0F18" stroke="#64748B" strokeWidth="1.4" />
          <path d="M204 95 L170 100 L176 114 L202 109 Z" fill="#0A0F18" stroke="#64748B" strokeWidth="1.4" />
          {/* Crimson lens reflection */}
          <path d="M122 100 L138 102" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <path d="M198 100 L182 102" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          {/* Triangular Breathing Mask & Metallic Slats */}
          <path d="M160 106 L128 154 L192 154 Z" fill="#0C1018" stroke="#64748B" strokeWidth="2" />
          <g stroke="#CBD5E1" strokeWidth="2.4" strokeLinecap="round" opacity="0.78">
            <line x1="145" y1="130" x2="145" y2="149" />
            <line x1="152.5" y1="122" x2="152.5" y2="149" />
            <line x1="160" y1="118" x2="160" y2="149" />
            <line x1="167.5" y1="122" x2="167.5" y2="149" />
            <line x1="175" y1="130" x2="175" y2="149" />
          </g>
          {/* Chin Vents */}
          <circle cx="118" cy="144" r="6" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="202" cy="144" r="6" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
        </svg>
      );
    }

    case 'chewbacca-roar':
    case 'chewie-roar-2': {
      const roaringWide = sound.id === 'chewie-roar-2';
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id={`chewie-bg-${sound.id}`} cx="50%" cy="40%" r="75%">
              <stop offset="0%" stopColor="#92400E" stopOpacity="0.85" />
              <stop offset="60%" stopColor="#27160C" />
              <stop offset="100%" stopColor="#090B10" />
            </radialGradient>
            <linearGradient id={`chewie-fur-${sound.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#9A5B2C" />
              <stop offset="45%" stopColor="#6B3A19" />
              <stop offset="100%" stopColor="#3B1E0C" />
            </linearGradient>
            <linearGradient id={`bandolier-${sound.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#451A03" />
              <stop offset="100%" stopColor="#1C0D06" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill={`url(#chewie-bg-${sound.id})`} />
          {/* Cockpit amber indicator lights */}
          <g opacity="0.55">
            <rect x="20" y="28" width="12" height="5" rx="1" fill="#F59E0B" />
            <rect x="36" y="28" width="8" height="5" rx="1" fill="#38BDF8" />
            <rect x="274" y="34" width="14" height="5" rx="1" fill="#F59E0B" />
            <rect x="292" y="34" width="10" height="5" rx="1" fill="#EF4444" />
          </g>
          {/* Broad Wookiee Shoulders & Head Silhouette */}
          <path
            d="M66 180 C72 126 98 106 112 96 C106 54 124 22 160 22 C196 22 214 54 208 96 C222 106 248 126 254 180 Z"
            fill={`url(#chewie-fur-${sound.id})`}
            stroke="#B46934"
            strokeWidth="1.5"
          />
          {/* Layered Fur Strands */}
          <g stroke="#C27D44" strokeWidth="2.2" strokeLinecap="round" opacity="0.5">
            <path d="M126 36 C118 54 114 70 118 86" />
            <path d="M142 30 C138 44 136 58 138 72" />
            <path d="M178 30 C182 44 184 58 182 72" />
            <path d="M194 36 C202 54 206 70 202 86" />
            <path d="M104 118 C98 134 94 150 96 168" />
            <path d="M216 118 C222 134 226 150 224 168" />
          </g>
          {/* Expressive Eyes & Brow */}
          <ellipse cx="141" cy="70" rx="7" ry="5.5" fill="#1C1917" />
          <ellipse cx="179" cy="70" rx="7" ry="5.5" fill="#1C1917" />
          <circle cx="142.5" cy="69" r="2.2" fill="#38BDF8" />
          <circle cx="180.5" cy="69" r="2.2" fill="#38BDF8" />
          {/* Dark Nose */}
          <path d="M152 82 Q160 77 168 82 Q165 92 160 93 Q155 92 152 82 Z" fill="#171312" />
          {/* Roaring Mouth */}
          <ellipse
            cx="160"
            cy={roaringWide ? 112 : 108}
            rx={roaringWide ? 19 : 14}
            ry={roaringWide ? 15 : 10}
            fill="#2B0B0E"
            stroke="#1C0A09"
            strokeWidth="2"
          />
          <path d="M147 104 L151 110 L155 104 M165 104 L169 110 L173 104" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {/* Iconic Bandolier Strap & Silver Cartridges */}
          <path d="M104 180 L214 108 L230 120 L132 180 Z" fill={`url(#bandolier-${sound.id})`} stroke="#78350F" strokeWidth="1.5" />
          <g fill="#CBD5E1" stroke="#475569" strokeWidth="1">
            <rect x="132" y="156" width="16" height="9" rx="1.5" transform="rotate(-33 132 156)" />
            <rect x="155" y="141" width="16" height="9" rx="1.5" transform="rotate(-33 155 141)" />
            <rect x="178" y="126" width="16" height="9" rx="1.5" transform="rotate(-33 178 126)" />
          </g>
        </svg>
      );
    }

    case 'r2d2-happy':
    case 'r2d2-scream':
    case 'lego-r2d2': {
      const isScream = sound.id === 'r2d2-scream';
      const isLego = sound.id === 'lego-r2d2';
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id={`r2-bg-${sound.id}`} cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor={isScream ? '#0369A1' : '#0C4A6E'} stopOpacity="0.85" />
              <stop offset="60%" stopColor="#0C1726" />
              <stop offset="100%" stopColor="#070A10" />
            </radialGradient>
            <linearGradient id={`r2-dome-${sound.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="35%" stopColor="#F1F5F9" />
              <stop offset="70%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill={`url(#r2-bg-${sound.id})`} />
          {isScream && (
            <g stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" opacity="0.85">
              <path d="M98 44 L82 26 M160 20 L160 6 M222 44 L238 26" />
              <path d="M74 74 L56 66 M246 74 L264 66" />
            </g>
          )}
          {/* Astromech White Body */}
          <rect x="96" y="106" width="128" height="74" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.6" />
          <rect x="118" y="122" width="84" height="14" rx="2" fill="#1D4ED8" />
          <rect x="118" y="144" width="84" height="14" rx="2" fill="#1D4ED8" />
          <rect x="150" y="114" width="20" height="58" rx="3" fill="#94A3B8" />
          {/* Brushed Silver Dome */}
          <path
            d="M96 106 C96 52 124 28 160 28 C196 28 224 52 224 106 Z"
            fill={`url(#r2-dome-${sound.id})`}
            stroke="#64748B"
            strokeWidth="1.6"
          />
          {isLego && (
            <rect x="144" y="17" width="32" height="12" rx="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.4" />
          )}
          {/* Iconic Royal Blue Dome Panels */}
          <path d="M134 36 L186 36 L194 74 L126 74 Z" fill="#1D4ED8" />
          <rect x="104" y="84" width="22" height="16" rx="2" fill="#1D4ED8" />
          <rect x="132" y="84" width="16" height="16" rx="2" fill="#1D4ED8" />
          <rect x="172" y="84" width="16" height="16" rx="2" fill="#1D4ED8" />
          <rect x="194" y="84" width="22" height="16" rx="2" fill="#1D4ED8" />
          {/* Glossy Black Photoreceptor Eye Lens */}
          <circle cx="160" cy="56" r="14" fill="#090D14" stroke="#E2E8F0" strokeWidth="2.4" />
          <circle cx="155" cy="51" r="4" fill="#38BDF8" opacity="0.85" />
          {/* Red Logic Status Indicator */}
          <circle cx="160" cy="92" r="6" fill={isScream ? '#EF4444' : '#DC2626'} stroke="#F8FAFC" strokeWidth="1.5" />
        </svg>
      );
    }

    case 'c3po-chatter':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id="c3po-bg" cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#B45309" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#1E170B" />
              <stop offset="100%" stopColor="#080A0F" />
            </radialGradient>
            <linearGradient id="c3po-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="35%" stopColor="#D97706" />
              <stop offset="70%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill="url(#c3po-bg)" />
          {/* Neck & Golden Collar */}
          <rect x="142" y="136" width="36" height="44" fill="#292524" />
          <path d="M108 180 C118 156 138 152 160 152 C182 152 202 156 212 180 Z" fill="url(#c3po-gold)" stroke="#FDE68A" strokeWidth="1.4" />
          {/* Sculpted Protocol Head */}
          <path
            d="M114 78 C114 34 134 18 160 18 C186 18 206 34 206 78 L201 118 C197 140 180 152 160 152 C140 152 123 140 119 118 Z"
            fill="url(#c3po-gold)"
            stroke="#FEF3C7"
            strokeWidth="1.8"
          />
          {/* Forehead Crest */}
          <path d="M160 18 L160 52" stroke="#92400E" strokeWidth="3.5" />
          {/* Glowing Golden Circular Optics */}
          <circle cx="139" cy="84" r="14" fill="#451A03" stroke="#FEF08A" strokeWidth="2.2" />
          <circle cx="181" cy="84" r="14" fill="#451A03" stroke="#FEF08A" strokeWidth="2.2" />
          <circle cx="139" cy="84" r="9.5" fill="#FEF08A" />
          <circle cx="181" cy="84" r="9.5" fill="#FEF08A" />
          <line x1="129" y1="84" x2="149" y2="84" stroke="#92400E" strokeWidth="2" />
          <line x1="171" y1="84" x2="191" y2="84" stroke="#92400E" strokeWidth="2" />
          {/* Recessed Vocoder Mouth */}
          <rect x="144" y="122" width="32" height="10" rx="3" fill="#291506" stroke="#FDE68A" strokeWidth="1.4" />
          <line x1="152" y1="123" x2="152" y2="131" stroke="#B45309" strokeWidth="1.8" />
          <line x1="160" y1="123" x2="160" y2="131" stroke="#B45309" strokeWidth="1.8" />
          <line x1="168" y1="123" x2="168" y2="131" stroke="#B45309" strokeWidth="1.8" />
        </svg>
      );

    case 'roger-roger':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id="b1-bg" cx="50%" cy="40%" r="75%">
              <stop offset="0%" stopColor="#92400E" stopOpacity="0.65" />
              <stop offset="60%" stopColor="#1B1510" />
              <stop offset="100%" stopColor="#080A0F" />
            </radialGradient>
            <linearGradient id="b1-alloy" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E7D3B1" />
              <stop offset="55%" stopColor="#B89B72" />
              <stop offset="100%" stopColor="#6D583E" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill="url(#b1-bg)" />
          {/* Comms Antenna */}
          <line x1="204" y1="18" x2="204" y2="120" stroke="#94A3B8" strokeWidth="3" />
          <circle cx="204" cy="18" r="4" fill="#F59E0B" />
          {/* Articulated Thin Neck */}
          <rect x="150" y="114" width="20" height="66" fill="#574734" stroke="#A68B67" strokeWidth="1.4" />
          {/* Iconic Elongated B1 Battle Droid Head */}
          <path
            d="M126 52 C126 30 140 22 160 22 C180 22 194 30 194 52 L182 124 C179 136 171 142 160 142 C149 142 141 136 138 124 Z"
            fill="url(#b1-alloy)"
            stroke="#F5E7CE"
            strokeWidth="1.6"
          />
          <path d="M132 66 L188 66" stroke="#574734" strokeWidth="3" />
          <circle cx="147" cy="56" r="5" fill="#1C1917" stroke="#F59E0B" strokeWidth="1.4" />
          <circle cx="173" cy="56" r="5" fill="#1C1917" stroke="#F59E0B" strokeWidth="1.4" />
          <rect x="152" y="114" width="16" height="16" rx="2" fill="#3B2F23" />
        </svg>
      );

    case 'star-wars-siren':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id="siren-bg" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#7F1D1D" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#090B10" />
            </radialGradient>
          </defs>
          <rect width="320" height="180" fill="url(#siren-bg)" />
          {/* Radiating Alarm Rings */}
          <circle cx="160" cy="90" r="68" fill="none" stroke="#FCA5A5" strokeOpacity="0.28" strokeWidth="2" strokeDasharray="8 6" />
          <circle cx="160" cy="90" r="46" fill="none" stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="2.5" />
          {/* Armored Alert Beacon */}
          <path d="M126 132 L194 132 L184 74 C182 58 172 48 160 48 C148 48 138 58 136 74 Z" fill="#DC2626" stroke="#FEE2E2" strokeWidth="2.5" />
          <rect x="112" y="132" width="96" height="16" rx="3" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.6" />
          <ellipse cx="160" cy="86" rx="14" ry="22" fill="#FEF2F2" opacity="0.72" />
        </svg>
      );

    case 'cantina-band':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id="cantina-bg" cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#D97706" stopOpacity="0.82" />
              <stop offset="55%" stopColor="#2A1608" />
              <stop offset="100%" stopColor="#090B10" />
            </radialGradient>
            <linearGradient id="horn-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill="url(#cantina-bg)" />
          {/* Stage spotlight cones */}
          <polygon points="80,0 160,180 240,0" fill="#FDE68A" opacity="0.1" />
          {/* Retro Brass Kloo Horn & Musical Notes */}
          <path d="M108 132 L186 78 L224 106 L192 52 L176 66 L100 120 Z" fill="url(#horn-gold)" stroke="#FEF3C7" strokeWidth="1.8" strokeLinejoin="round" />
          <ellipse cx="208" cy="79" rx="14" ry="26" transform="rotate(-34 208 79)" fill="#78350F" stroke="#FDE68A" strokeWidth="2.4" />
          <g fill="#FEF08A" opacity="0.9">
            <circle cx="96" cy="64" r="7" />
            <path d="M103 64 V34 L132 28 V56" stroke="#FEF08A" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="125" cy="56" r="7" />
          </g>
        </svg>
      );

    case 'family-guy-sw':
      return (
        <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
          <defs>
            <radialGradient id="fg-bg" cx="50%" cy="40%" r="75%">
              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.7" />
              <stop offset="55%" stopColor="#13192B" />
              <stop offset="100%" stopColor="#080A0F" />
            </radialGradient>
          </defs>
          <rect width="320" height="180" fill="url(#fg-bg)" />
          {/* Retro starfield */}
          <g fill="#F8FAFC" opacity="0.6">
            <circle cx="46" cy="34" r="1.8" />
            <circle cx="90" cy="24" r="1.4" />
            <circle cx="256" cy="40" r="2" />
            <circle cx="278" cy="110" r="1.5" />
            <circle cx="58" cy="134" r="1.6" />
          </g>
          {/* Cartoon Parody Speech Bubble & Retro Glasses */}
          <path
            d="M84 34 H236 C246 34 254 42 254 52 V114 C254 124 246 132 236 132 H152 L116 156 V132 H84 C74 132 66 124 66 114 V52 C66 42 74 34 84 34 Z"
            fill="#F59E0B"
            stroke="#FEF3C7"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="136" cy="82" r="18" fill="#F8FAFC" stroke="#0F172A" strokeWidth="3.5" />
          <circle cx="184" cy="82" r="18" fill="#F8FAFC" stroke="#0F172A" strokeWidth="3.5" />
          <line x1="154" y1="82" x2="166" y2="82" stroke="#0F172A" strokeWidth="3.5" />
          <circle cx="140" cy="82" r="4.5" fill="#0F172A" />
          <circle cx="188" cy="82" r="4.5" fill="#0F172A" />
        </svg>
      );

    default:
      return (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1A2333] via-[#101622] to-[#080B10] text-amber-400">
          <PadIcon id={sound.icon} className="h-14 w-14 opacity-90" />
        </div>
      );
  }
}

export function PadArtwork({ sound, isActive }: PadArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = PAD_PHOTO_MAP[sound.id];

  return (
    <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-[#080B10]">
      {photo && !imgFailed ? (
        <img
          src={photo.src}
          alt={sound.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{
            objectPosition: photo.objectPosition,
            filter: photo.filter,
          }}
          className={`h-full w-full object-cover transition-transform duration-300 ${
            photo.scale ?? ''
          } ${isActive ? 'brightness-110' : 'brightness-90 group-hover:brightness-105'}`}
        />
      ) : (
        <div
          className={`h-full w-full transition-transform duration-300 ${
            isActive ? 'scale-105 brightness-110' : 'group-hover:scale-105'
          }`}
        >
          <CharacterPortrait sound={sound} />
        </div>
      )}

      {/* Subtle retro CRT vignette + bottom scrim so pad legend & title stay crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141A24] via-black/15 to-black/35"
      />
    </div>
  );
}
