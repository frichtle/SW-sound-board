import type { PadIconId } from '../data/sounds';

interface PadIconProps {
  id: PadIconId;
  className?: string;
}

/**
 * Custom 1977 retro-sci-fi vector schematic glyphs for each sound pad.
 */
export function PadIcon({ id, className = 'w-9 h-9' }: PadIconProps) {
  switch (id) {
    case 'saber-ignite':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M12 31L18 25" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M10 33L13 30" stroke="currentColor" strokeWidth="4.5" strokeLinecap="square" />
          <path d="M18 25L33 10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M26 7V11M35 16H31M30 8L28 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
        </svg>
      );

    case 'saber-swing':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M8 30C12 18 22 10 34 10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 32C17 22 24 16 34 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 3" opacity="0.7" />
          <path d="M9 32L15 26" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'saber-clash':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M9 31L29 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M31 31L11 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 32L13 27M32 32L27 27" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 7V12M20 28V33M7 20H12M28 20H33" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'saber-off':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M11 30L20 21" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 21L26 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 3" opacity="0.7" />
          <path d="M29 11L24 16M24 11V16H29" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'vader-breath':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Classic dark helmet dome & angular respirator grill */}
          <path
            d="M20 6C13.5 6 10 10.5 10 17L7 29L14 32H26L33 29L30 17C30 10.5 26.5 6 20 6Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M13 18L17.5 19.5L14 21.5L13 18Z" fill="currentColor" />
          <path d="M27 18L22.5 19.5L26 21.5L27 18Z" fill="currentColor" />
          <path d="M16.5 27L20 23.5L23.5 27H16.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M20 23.5V27" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );

    case 'chewbacca-roar':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Bandolier strap + roaring sound waves */}
          <path d="M9 32L27 8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="13" y="21" width="5" height="4" rx="0.8" transform="rotate(-53 13 21)" fill="currentColor" />
          <rect x="18.5" y="14" width="5" height="4" rx="0.8" transform="rotate(-53 18.5 14)" fill="currentColor" />
          <path d="M25 22C28 24 28 28 25 30" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M29 18C34 22 34 30 29 34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </svg>
      );

    case 'blaster-pew':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M6 21H20L22 18H12L10 21" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M10 21L8 30H13L15 21" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 19.5H35" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M27 14L31 16M27 25L31 23" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
        </svg>
      );

    case 'turbolaser':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="14" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18 17H28M18 23H28" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M31 17H36M31 23H36" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
          <path d="M12 14V26" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );

    case 'xwing-flyby':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Classic S-foil X-Wing silhouette */}
          <path d="M8 10L32 30M32 10L8 30" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="20" r="3.5" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="14.5" cy="15.5" r="1.7" fill="currentColor" />
          <circle cx="25.5" cy="15.5" r="1.7" fill="currentColor" />
          <circle cx="14.5" cy="24.5" r="1.7" fill="currentColor" />
          <circle cx="25.5" cy="24.5" r="1.7" fill="currentColor" />
        </svg>
      );

    case 'tie-fighter':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Classic hexagonal TIE solar wings + central cockpit pod */}
          <path d="M9 8L7 20L9 32" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M31 8L33 20L31 32" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 20H14.5M25.5 20H32" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="20" cy="20" r="5.5" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="20" cy="20" r="2" fill="currentColor" />
        </svg>
      );

    case 'hyperdrive-jump':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Radial starlines stretching into hyperspace */}
          <circle cx="20" cy="20" r="2.2" fill="currentColor" />
          <path
            d="M20 6V13M20 27V34M6 20H13M27 20H34M10 10L15 15M25 25L30 30M30 10L25 15M15 25L10 30"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'hyperdrive-fail':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M20 8L33 30H7L20 8Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M20 16V22" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20" cy="26" r="1.5" fill="currentColor" />
        </svg>
      );

    case 'r2d2-happy':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Astromech dome + eye lens + happy beep arcs */}
          <path d="M10 24C10 15.5 14.5 11 20 11C25.5 11 30 15.5 30 24" stroke="currentColor" strokeWidth="2.2" />
          <path d="M8 24H32V30H8V24Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="20" cy="17.5" r="2.6" fill="currentColor" />
          <path d="M14 27H17M23 27H26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M29 9C31 10 32.5 12 33 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'r2d2-scream':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M11 26C11 18.5 15 14.5 20 14.5C25 14.5 29 18.5 29 26" stroke="currentColor" strokeWidth="2.2" />
          <path d="M9 26H31V31H9V26Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="20" cy="20.5" r="2.4" fill="currentColor" />
          {/* Startled electric lightning zigzags above dome */}
          <path d="M13 11L11 7M20 10V6M27 11L29 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'c3po-chatter':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Protocol droid sculpted head & glowing circular optics */}
          <path
            d="M12 18C12 11.5 15.5 8 20 8C24.5 8 28 11.5 28 18V24C28 29 24.5 32 20 32C15.5 32 12 29 12 24V18Z"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <circle cx="16.5" cy="18.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="23.5" cy="18.5" r="2.2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16.5 25.5H23.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 8V13" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );

    case 'thermal-detonator':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Classic spherical thermal detonator / seismic charge ring */}
          <circle cx="20" cy="20" r="10.5" stroke="currentColor" strokeWidth="2.2" />
          <path d="M9.5 20H30.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="20" cy="15" r="2.2" fill="currentColor" />
          <path d="M6 12L9 14M34 12L31 14M6 28L9 26M34 28L31 26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
        </svg>
      );

    case 'imperial-siren':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M13 28H27L25 18C25 15 22.8 13 20 13C17.2 13 15 15 15 18L13 28Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M10 31H30" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 7V10M10 12L12.5 14M30 12L27.5 14M7 20H10.5M33 20H29.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'imperial-march':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Iconic armored space station sphere with equatorial trench & dish */}
          <circle cx="20" cy="20" r="12" stroke="currentColor" strokeWidth="2.2" />
          <path d="M8.5 21H31.5" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="15.5" cy="14.5" r="3.6" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="15.5" cy="14.5" r="1.2" fill="currentColor" />
        </svg>
      );

    case 'cantina-band':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M16 28V12L30 9V25" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 17L30 14" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="13" cy="28" r="3.2" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="27" cy="25" r="3.2" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      );

    case 'family-guy-sw':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M8 12C8 10.3 9.3 9 11 9H29C30.7 9 32 10.3 32 12V23C32 24.7 30.7 26 29 26H18L11 31V26C9.3 26 8 24.7 8 23V12Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="17.5" r="1.6" fill="currentColor" />
          <circle cx="20" cy="17.5" r="1.6" fill="currentColor" />
          <circle cx="24.5" cy="17.5" r="1.6" fill="currentColor" />
        </svg>
      );

    case 'battle-droid':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Iconic elongated B1 Battle Droid head & neck */}
          <path
            d="M15 11C15 8.8 17.2 7.5 20 7.5C22.8 7.5 25 8.8 25 11L23.5 25C23.2 27 21.8 28 20 28C18.2 28 16.8 27 16.5 25L15 11Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="17.8" cy="14" r="1.4" fill="currentColor" />
          <circle cx="22.2" cy="14" r="1.4" fill="currentColor" />
          <path d="M18 28V33M22 28V33M14 33H26" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'venator-cruiser':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Iconic Venator wedge hull silhouette with twin bridge towers */}
          <path
            d="M20 7L32 28L25 31L20 29L15 31L8 28L20 7Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M20 11V28" stroke="currentColor" strokeWidth="1.6" opacity="0.7" />
          <path d="M16 25V22M24 25V22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'custom-sound':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="9" width="28" height="22" rx="3" stroke="currentColor" strokeWidth="2.1" />
          <path
            d="M10 20H14L17 13L21 27L24 17L26.5 20H30"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
