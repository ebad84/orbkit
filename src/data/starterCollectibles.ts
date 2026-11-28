import { CollectibleItem, StudioProfile } from '../types/collectible';
import defaultAvatarImg from '../assets/images/default_user_avatar_1795188451047.jpg';
import defaultBannerImg from '../assets/images/default_profile_banner_1795188452457.jpg';

export const DEFAULT_AVATAR_URL = defaultAvatarImg;
export const DEFAULT_BANNER_URL = defaultBannerImg;

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

// --- Built-in Starter Avatar Decorations (Animated SVG Data URIs) ---

const NOVA_SURGE_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="ns-g1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="50%" stop-color="#6366F1"/>
      <stop offset="100%" stop-color="#A855F7"/>
    </linearGradient>
    <filter id="ns-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="4" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g filter="url(#ns-glow)">
    <circle cx="120" cy="120" r="95" fill="none" stroke="url(#ns-g1)" stroke-width="7" stroke-opacity="0.9"/>
    <circle cx="120" cy="120" r="102" fill="none" stroke="#60A5FA" stroke-width="2" stroke-dasharray="28 18 10 22" stroke-linecap="round">
      <animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="8s" repeatCount="indefinite"/>
    </circle>
    <ellipse cx="120" cy="120" rx="108" ry="86" fill="none" stroke="#818CF8" stroke-width="2.5" stroke-opacity="0.7" stroke-dasharray="70 40">
      <animateTransform attributeName="transform" type="rotate" from="360 120 120" to="0 120 120" dur="11s" repeatCount="indefinite"/>
    </ellipse>
    <g>
      <animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="6s" repeatCount="indefinite"/>
      <circle cx="120" cy="18" r="4.5" fill="#E0F2FE"/>
      <circle cx="215" cy="145" r="3" fill="#C4B5FD"/>
      <circle cx="38" cy="172" r="3.5" fill="#7DD3FC"/>
    </g>
  </g>
</svg>`);

const DARK_ROSES_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <radialGradient id="dr-rose" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#D946EF"/>
      <stop offset="65%" stop-color="#7E22CE"/>
      <stop offset="100%" stop-color="#3B0764"/>
    </radialGradient>
  </defs>
  <circle cx="120" cy="120" r="94" fill="none" stroke="#3F2E4D" stroke-width="5"/>
  <circle cx="120" cy="120" r="98" fill="none" stroke="#581C87" stroke-width="2" stroke-dasharray="16 8"/>
  <g>
    <animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="28s" repeatCount="indefinite"/>
    <g transform="translate(52,50)">
      <circle r="15" fill="url(#dr-rose)" stroke="#F0ABFC" stroke-width="1"/>
      <circle r="8" fill="#581C87" stroke="#E879F9" stroke-width="1.2"/>
      <circle r="3" fill="#F5D0FE"/>
    </g>
    <g transform="translate(36,112)">
      <circle r="13" fill="url(#dr-rose)" stroke="#E879F9" stroke-width="1"/>
      <circle r="6.5" fill="#4C1D95" stroke="#D8B4FE" stroke-width="1"/>
    </g>
    <g transform="translate(60,180)">
      <circle r="16" fill="url(#dr-rose)" stroke="#F0ABFC" stroke-width="1"/>
      <circle r="8.5" fill="#581C87" stroke="#E879F9" stroke-width="1.2"/>
      <circle r="3" fill="#F5D0FE"/>
    </g>
    <g transform="translate(202,132)">
      <circle r="14" fill="url(#dr-rose)" stroke="#E879F9" stroke-width="1"/>
      <circle r="7" fill="#4C1D95" stroke="#D8B4FE" stroke-width="1"/>
    </g>
    <path d="M58 64 Q36 90 42 108 M44 128 Q42 156 58 172 M80 198 Q145 220 194 148" fill="none" stroke="#4C1D95" stroke-width="3.5" stroke-linecap="round"/>
  </g>
</svg>`);

const SAKURA_SPRING_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="sk-g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FBCFE8"/>
      <stop offset="100%" stop-color="#F472B6"/>
    </linearGradient>
  </defs>
  <circle cx="120" cy="120" r="95" fill="none" stroke="#F9A8D4" stroke-width="4" stroke-opacity="0.75"/>
  <g>
    <animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="22s" repeatCount="indefinite"/>
    <g transform="translate(120,24)">
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(0)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(72)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(144)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(216)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(288)"/>
      <circle r="3.5" fill="#FDE68A"/>
    </g>
    <g transform="translate(204,76) scale(0.85)">
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(18)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(90)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(162)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(234)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(306)"/>
      <circle r="3.5" fill="#FDE68A"/>
    </g>
    <g transform="translate(198,176) scale(0.9)">
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(10)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(82)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(154)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(226)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(298)"/>
      <circle r="3.5" fill="#FDE68A"/>
    </g>
    <g transform="translate(42,164) scale(0.85)">
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(30)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(102)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(174)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(246)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(318)"/>
      <circle r="3.5" fill="#FDE68A"/>
    </g>
    <g transform="translate(46,68) scale(0.8)">
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(0)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(72)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(144)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(216)"/>
      <ellipse rx="7" ry="12" fill="url(#sk-g)" transform="rotate(288)"/>
      <circle r="3.5" fill="#FDE68A"/>
    </g>
  </g>
</svg>`);

const ARCANE_FROST_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="af-g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#A5F3FC"/>
      <stop offset="50%" stop-color="#22D3EE"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>
    <filter id="af-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g filter="url(#af-glow)">
    <circle cx="120" cy="120" r="95" fill="none" stroke="url(#af-g)" stroke-width="8" stroke-opacity="0.85"/>
    <circle cx="120" cy="120" r="103" fill="none" stroke="#CFFAFE" stroke-width="2" stroke-dasharray="6 10">
      <animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="14s" repeatCount="indefinite"/>
    </circle>
    <circle cx="120" cy="120" r="88" fill="none" stroke="#67E8F9" stroke-width="2" stroke-dasharray="18 14">
      <animateTransform attributeName="transform" type="rotate" from="360 120 120" to="0 120 120" dur="10s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>`);

const SOLAR_ECLIPSE_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="se-g" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#EA580C"/>
      <stop offset="50%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#FEF08A"/>
    </linearGradient>
    <filter id="se-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="5" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g filter="url(#se-glow)">
    <circle cx="120" cy="120" r="96" fill="none" stroke="url(#se-g)" stroke-width="8"/>
    <circle cx="120" cy="120" r="104" fill="none" stroke="#FBBF24" stroke-width="2.5" stroke-dasharray="44 26 12 22">
      <animateTransform attributeName="transform" type="rotate" from="0 120 120" to="360 120 120" dur="9s" repeatCount="indefinite"/>
    </circle>
    <g>
      <animateTransform attributeName="transform" type="rotate" from="360 120 120" to="0 120 120" dur="7s" repeatCount="indefinite"/>
      <circle cx="188" cy="52" r="5" fill="#FEF9C3"/>
      <circle cx="48" cy="184" r="3.5" fill="#FB923C"/>
    </g>
  </g>
</svg>`);

const AMBIENT_RIPPLES_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <filter id="ar-glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="3.5" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g filter="url(#ar-glow)">
    <circle cx="120" cy="120" r="95" fill="none" stroke="#93C5FD" stroke-width="5.5" stroke-opacity="0.9"/>
    <circle cx="120" cy="120" r="95" fill="none" stroke="#60A5FA" stroke-width="2.5">
      <animate attributeName="r" values="95;114" dur="2.6s" repeatCount="indefinite"/>
      <animate attributeName="stroke-opacity" values="0.8;0" dur="2.6s" repeatCount="indefinite"/>
    </circle>
    <circle cx="120" cy="120" r="95" fill="none" stroke="#BFDBFE" stroke-width="2">
      <animate attributeName="r" values="95;114" dur="2.6s" begin="1.3s" repeatCount="indefinite"/>
      <animate attributeName="stroke-opacity" values="0.7;0" dur="2.6s" begin="1.3s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>`);

// --- Built-in Starter Profile Effects (Intro + Loop Animated SVG Data URIs) ---

const GOLDEN_RIPPLES_INTRO_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none">
  <defs>
    <radialGradient id="gr-in" cx="50%" cy="22%" r="75%">
      <stop offset="0%" stop-color="#FEF08A" stop-opacity="0.75"/>
      <stop offset="45%" stop-color="#F59E0B" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="540" fill="url(#gr-in)">
    <animate attributeName="opacity" values="0;0.95;0" dur="1.9s" fill="freeze"/>
  </rect>
  <circle cx="180" cy="120" r="20" fill="none" stroke="#FDE047" stroke-width="5">
    <animate attributeName="r" values="20;280" dur="1.8s" fill="freeze"/>
    <animate attributeName="stroke-opacity" values="0.95;0" dur="1.8s" fill="freeze"/>
  </circle>
</svg>`);

const GOLDEN_RIPPLES_LOOP_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none">
  <defs>
    <linearGradient id="gr-lp" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.28"/>
      <stop offset="45%" stop-color="#FDE047" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#D97706" stop-opacity="0.2"/>
    </linearGradient>
  </defs>
  <rect width="360" height="540" fill="url(#gr-lp)"/>
  <ellipse cx="180" cy="110" rx="120" ry="60" fill="none" stroke="#FDE047" stroke-width="2" stroke-opacity="0.55">
    <animate attributeName="rx" values="60;240" dur="4s" repeatCount="indefinite"/>
    <animate attributeName="ry" values="30;140" dur="4s" repeatCount="indefinite"/>
    <animate attributeName="stroke-opacity" values="0.65;0" dur="4s" repeatCount="indefinite"/>
  </ellipse>
  <ellipse cx="180" cy="110" rx="120" ry="60" fill="none" stroke="#F59E0B" stroke-width="2" stroke-opacity="0.45">
    <animate attributeName="rx" values="60;240" dur="4s" begin="2s" repeatCount="indefinite"/>
    <animate attributeName="ry" values="30;140" dur="4s" begin="2s" repeatCount="indefinite"/>
    <animate attributeName="stroke-opacity" values="0.55;0" dur="4s" begin="2s" repeatCount="indefinite"/>
  </ellipse>
  <circle cx="72" cy="94" r="2.2" fill="#FEF9C3"><animate attributeName="opacity" values="0.2;1;0.2" dur="2.8s" repeatCount="indefinite"/></circle>
  <circle cx="290" cy="180" r="2.6" fill="#FDE68A"><animate attributeName="opacity" values="0.1;0.9;0.1" dur="3.2s" repeatCount="indefinite"/></circle>
  <circle cx="144" cy="360" r="2" fill="#FEF9C3"><animate attributeName="opacity" values="0.2;0.85;0.2" dur="2.4s" repeatCount="indefinite"/></circle>
</svg>`);

const SAKURA_DRIFT_LOOP_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none">
  <defs>
    <linearGradient id="sd-bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F472B6" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#F472B6" stop-opacity="0.02"/>
    </linearGradient>
  </defs>
  <rect width="360" height="540" fill="url(#sd-bg)"/>
  <g fill="#FBCFE8" opacity="0.88">
    <ellipse cx="64" cy="-20" rx="7" ry="4">
      <animate attributeName="cy" values="-20;560" dur="6.5s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="64;110;76" dur="6.5s" repeatCount="indefinite"/>
    </ellipse>
    <ellipse cx="180" cy="-20" rx="8" ry="4.5" fill="#F9A8D4">
      <animate attributeName="cy" values="-20;560" dur="5.2s" begin="1.1s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="180;140;196" dur="5.2s" begin="1.1s" repeatCount="indefinite"/>
    </ellipse>
    <ellipse cx="290" cy="-20" rx="6.5" ry="3.8">
      <animate attributeName="cy" values="-20;560" dur="7.1s" begin="2.3s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="290;248;305" dur="7.1s" begin="2.3s" repeatCount="indefinite"/>
    </ellipse>
    <ellipse cx="122" cy="-20" rx="6" ry="3.5" fill="#F9A8D4">
      <animate attributeName="cy" values="-20;560" dur="6s" begin="3.4s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="122;168;112" dur="6s" begin="3.4s" repeatCount="indefinite"/>
    </ellipse>
    <ellipse cx="246" cy="-20" rx="7.5" ry="4">
      <animate attributeName="cy" values="-20;560" dur="5.8s" begin="0.5s" repeatCount="indefinite"/>
      <animate attributeName="cx" values="246;210;260" dur="5.8s" begin="0.5s" repeatCount="indefinite"/>
    </ellipse>
  </g>
</svg>`);

const MIDNIGHT_AURORA_INTRO_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none">
  <defs>
    <linearGradient id="ma-in" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.65"/>
      <stop offset="50%" stop-color="#818CF8" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#C084FC" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="360" height="540" fill="url(#ma-in)">
    <animate attributeName="opacity" values="0;0.9;0" dur="1.8s" fill="freeze"/>
  </rect>
</svg>`);

const MIDNIGHT_AURORA_LOOP_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none">
  <defs>
    <linearGradient id="ma-wave" x1="0%" y1="0%" x2="100%" y2="80%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.28"/>
      <stop offset="50%" stop-color="#6366F1" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0.06"/>
    </linearGradient>
  </defs>
  <path d="M-20 0 L380 0 L380 260 Q240 190 120 270 T-20 220 Z" fill="url(#ma-wave)">
    <animate attributeName="d" values="M-20 0 L380 0 L380 260 Q240 190 120 270 T-20 220 Z;M-20 0 L380 0 L380 220 Q220 280 100 200 T-20 260 Z;M-20 0 L380 0 L380 260 Q240 190 120 270 T-20 220 Z" dur="7s" repeatCount="indefinite"/>
  </path>
  <circle cx="52" cy="64" r="2" fill="#E0F2FE"><animate attributeName="opacity" values="0.2;1;0.2" dur="2.2s" repeatCount="indefinite"/></circle>
  <circle cx="298" cy="86" r="2.4" fill="#C4B5FD"><animate attributeName="opacity" values="0.1;0.9;0.1" dur="3.1s" repeatCount="indefinite"/></circle>
  <circle cx="220" cy="48" r="1.8" fill="#7DD3FC"><animate attributeName="opacity" values="0.3;1;0.3" dur="2.6s" repeatCount="indefinite"/></circle>
  <circle cx="312" cy="310" r="2" fill="#E0F2FE"><animate attributeName="opacity" values="0.15;0.85;0.15" dur="3.5s" repeatCount="indefinite"/></circle>
</svg>`);

const SOLAR_FLARE_LOOP_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" preserveAspectRatio="none">
  <defs>
    <radialGradient id="sf-top" cx="80%" cy="10%" r="65%">
      <stop offset="0%" stop-color="#FB923C" stop-opacity="0.38"/>
      <stop offset="60%" stop-color="#EA580C" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="540" fill="url(#sf-top)"/>
  <g fill="#FDBA74">
    <circle cx="80" cy="540" r="2.2">
      <animate attributeName="cy" values="540;-10" dur="5.5s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.9;0" dur="5.5s" repeatCount="indefinite"/>
    </circle>
    <circle cx="210" cy="540" r="3">
      <animate attributeName="cy" values="540;-10" dur="4.4s" begin="1.2s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.95;0" dur="4.4s" begin="1.2s" repeatCount="indefinite"/>
    </circle>
    <circle cx="305" cy="540" r="2">
      <animate attributeName="cy" values="540;-10" dur="6.2s" begin="2.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.8;0" dur="6.2s" begin="2.4s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>`);

// --- Built-in Starter Nameplates ---

const MYSTIC_PETALS_PLATE_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 56" preserveAspectRatio="none">
  <defs>
    <linearGradient id="mp-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1E1B2E" stop-opacity="0.15"/>
      <stop offset="55%" stop-color="#4C1D95" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0.55"/>
    </linearGradient>
  </defs>
  <rect width="320" height="56" rx="8" fill="url(#mp-bg)"/>
  <g fill="#F5D0FE" opacity="0.85">
    <ellipse cx="280" cy="14" rx="6" ry="3" transform="rotate(-18 280 14)">
      <animate attributeName="cx" values="330;140" dur="5s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.9;0" dur="5s" repeatCount="indefinite"/>
    </ellipse>
    <ellipse cx="240" cy="36" rx="5" ry="2.5" transform="rotate(14 240 36)">
      <animate attributeName="cx" values="320;120" dur="6.4s" begin="1.6s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.85;0" dur="6.4s" begin="1.6s" repeatCount="indefinite"/>
    </ellipse>
    <circle cx="296" cy="28" r="2" fill="#FFFFFF"><animate attributeName="opacity" values="0.2;1;0.2" dur="2.1s" repeatCount="indefinite"/></circle>
    <circle cx="252" cy="18" r="1.6" fill="#E9D5FF"><animate attributeName="opacity" values="0.1;0.9;0.1" dur="2.9s" repeatCount="indefinite"/></circle>
  </g>
</svg>`);

const AMBIENT_BLUE_PLATE_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 56" preserveAspectRatio="none">
  <defs>
    <linearGradient id="ab-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0F172A" stop-opacity="0.1"/>
      <stop offset="60%" stop-color="#1D4ED8" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.55"/>
    </linearGradient>
  </defs>
  <rect width="320" height="56" rx="8" fill="url(#ab-bg)"/>
  <path d="M120 44 Q190 12 260 36 T340 24" fill="none" stroke="#93C5FD" stroke-width="2" stroke-opacity="0.65">
    <animate attributeName="d" values="M120 44 Q190 12 260 36 T340 24;M120 28 Q190 48 260 18 T340 36;M120 44 Q190 12 260 36 T340 24" dur="4.2s" repeatCount="indefinite"/>
  </path>
</svg>`);

const GOLDEN_HORIZON_PLATE_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 56" preserveAspectRatio="none">
  <defs>
    <linearGradient id="gh-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1C1917" stop-opacity="0.1"/>
      <stop offset="55%" stop-color="#92400E" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0.55"/>
    </linearGradient>
  </defs>
  <rect width="320" height="56" rx="8" fill="url(#gh-bg)"/>
  <circle cx="288" cy="28" r="18" fill="none" stroke="#FDE68A" stroke-width="1.5" stroke-opacity="0.65">
    <animate attributeName="r" values="8;34" dur="3.4s" repeatCount="indefinite"/>
    <animate attributeName="stroke-opacity" values="0.7;0" dur="3.4s" repeatCount="indefinite"/>
  </circle>
</svg>`);

export const STARTER_COLLECTIBLES: CollectibleItem[] = [
  {
    id: 'starter:decoration:nova-surge',
    type: 'decoration',
    name: 'Nova Surge',
    assetUrl: NOVA_SURGE_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'nova-surge',
    accentColor: '#6366F1',
  },
  {
    id: 'starter:decoration:arcane-frost',
    type: 'decoration',
    name: 'Arcane Frost',
    assetUrl: ARCANE_FROST_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'arcane-frost',
    accentColor: '#22D3EE',
  },
  {
    id: 'starter:decoration:dark-roses',
    type: 'decoration',
    name: 'Dark Roses',
    assetUrl: DARK_ROSES_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'dark-roses',
    accentColor: '#A855F7',
  },
  {
    id: 'starter:decoration:sakura-spring',
    type: 'decoration',
    name: 'Sakura Spring',
    assetUrl: SAKURA_SPRING_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'sakura-spring',
    accentColor: '#F472B6',
  },
  {
    id: 'starter:decoration:solar-eclipse',
    type: 'decoration',
    name: 'Solar Eclipse',
    assetUrl: SOLAR_ECLIPSE_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'solar-eclipse',
    accentColor: '#F59E0B',
  },
  {
    id: 'starter:decoration:ambient-ripples',
    type: 'decoration',
    name: 'Ambient Ripples',
    assetUrl: AMBIENT_RIPPLES_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'ambient-ripples',
    accentColor: '#60A5FA',
  },
  // Profile Effects
  {
    id: 'starter:effect:midnight-aurora',
    type: 'effect',
    name: 'Midnight Aurora',
    assetUrl: MIDNIGHT_AURORA_LOOP_SVG,
    introUrl: MIDNIGHT_AURORA_INTRO_SVG,
    loopUrl: MIDNIGHT_AURORA_LOOP_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'midnight-aurora',
    accentColor: '#38BDF8',
  },
  {
    id: 'starter:effect:golden-ripples',
    type: 'effect',
    name: 'Golden Ripples',
    assetUrl: GOLDEN_RIPPLES_LOOP_SVG,
    introUrl: GOLDEN_RIPPLES_INTRO_SVG,
    loopUrl: GOLDEN_RIPPLES_LOOP_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'golden-ripples',
    accentColor: '#F59E0B',
  },
  {
    id: 'starter:effect:sakura-drift',
    type: 'effect',
    name: 'Sakura Drift',
    assetUrl: SAKURA_DRIFT_LOOP_SVG,
    loopUrl: SAKURA_DRIFT_LOOP_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'sakura-drift',
    accentColor: '#F472B6',
  },
  {
    id: 'starter:effect:solar-flare',
    type: 'effect',
    name: 'Solar Flare',
    assetUrl: SOLAR_FLARE_LOOP_SVG,
    introUrl: GOLDEN_RIPPLES_INTRO_SVG,
    loopUrl: SOLAR_FLARE_LOOP_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'solar-flare',
    accentColor: '#FB923C',
  },
  // Nameplates
  {
    id: 'starter:nameplate:mystic-rose-petals',
    type: 'nameplate',
    name: 'Mystic Rose Petals',
    assetUrl: MYSTIC_PETALS_PLATE_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'mystic-rose-petals',
    accentColor: '#A855F7',
  },
  {
    id: 'starter:nameplate:ambient-blue',
    type: 'nameplate',
    name: 'Ambient Ripples Bar',
    assetUrl: AMBIENT_BLUE_PLATE_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'ambient-blue',
    accentColor: '#38BDF8',
  },
  {
    id: 'starter:nameplate:golden-horizon',
    type: 'nameplate',
    name: 'Golden Horizon',
    assetUrl: GOLDEN_HORIZON_PLATE_SVG,
    mediaType: 'svg',
    sourceContext: 'Starter Pack',
    capturedAt: '2026-11-20T00:00:00.000Z',
    isBuiltIn: true,
    builtInStyle: 'golden-horizon',
    accentColor: '#F59E0B',
  },
];

export const DEFAULT_PROFILE: StudioProfile = {
  avatarUrl: DEFAULT_AVATAR_URL,
  avatarScale: 1,
  avatarOffsetX: 0,
  avatarOffsetY: 0,
  bannerUrl: DEFAULT_BANNER_URL,
  bannerColor: '#1E2438',
  displayName: 'Aria Vance',
  username: 'ariavance',
  bio: 'Visual designer & collectible archivist. Testing live Discord avatar rings, profile effects, and portable embeds.',
  status: 'online',
  nitroPrimary: '#1A1C2E',
  nitroAccent: '#3B2D5F',
};
