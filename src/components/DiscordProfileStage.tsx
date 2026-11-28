import { useState } from 'react';
import { Grid2x2, Moon, RotateCcw, Sun, Sparkles, Users } from 'lucide-react';
import { CardTheme, CollectibleItem, StudioProfile, StudioTheme } from '../types/collectible';
import { MediaAsset } from './MediaAsset';
import { ProfileEffectPlayer } from './ProfileEffectPlayer';

interface DiscordProfileStageProps {
  profile: StudioProfile;
  decoration: CollectibleItem | null;
  effect: CollectibleItem | null;
  nameplate: CollectibleItem | null;
  cardTheme: CardTheme;
  onCardThemeChange: (theme: CardTheme) => void;
  studioTheme: StudioTheme;
  onStudioThemeChange: (theme: StudioTheme) => void;
  replayNonce: number;
  onReplayEffect: () => void;
}

const STATUS_META = {
  online: { color: '#23A55A', label: 'Online' },
  idle: { color: '#F0B232', label: 'Idle' },
  dnd: { color: '#F23F43', label: 'Do Not Disturb' },
  offline: { color: '#80848E', label: 'Invisible' },
};

const PEER_MEMBERS = [
  { name: 'Kaelen', status: '#23A55A', initials: 'K', tone: '#3B4252' },
  { name: 'Nora_dev', status: '#F0B232', initials: 'N', tone: '#4338CA' },
  { name: 'Soren', status: '#80848E', initials: 'S', tone: '#334155' },
];

export function DiscordProfileStage({
  profile,
  decoration,
  effect,
  nameplate,
  cardTheme,
  onCardThemeChange,
  studioTheme,
  onStudioThemeChange,
  replayNonce,
  onReplayEffect,
}: DiscordProfileStageProps) {
  const [showChecker, setShowChecker] = useState(false);

  const isCardLight = cardTheme === 'light';
  const isCardNitro = cardTheme === 'nitro';

  const cardBgStyle = isCardNitro
    ? {
        background: `linear-gradient(180deg, ${profile.nitroPrimary} 0%, ${profile.nitroAccent} 100%)`,
      }
    : undefined;

  const statusInfo = STATUS_META[profile.status] || STATUS_META.online;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-200 dark:border-[#242731] bg-white dark:bg-[#111317]">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#1B1E24] border border-slate-200 dark:border-[#242731]">
          {(['dark', 'light', 'nitro'] as CardTheme[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onCardThemeChange(mode)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cardTheme === mode
                  ? 'bg-white dark:bg-[#2A2E39] text-slate-900 dark:text-[#F4F5F7] shadow-xs'
                  : 'text-slate-600 dark:text-[#949BA4] hover:text-slate-900 dark:hover:text-[#F4F5F7]'
              }`}
            >
              {mode === 'dark' ? 'Dark Card' : mode === 'light' ? 'Light Card' : 'Nitro'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReplayEffect}
            disabled={!effect}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#1B1E24] text-slate-700 dark:text-[#E2E5EB] hover:border-[#5865F2] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay Effect
          </button>

          <button
            type="button"
            onClick={() => setShowChecker((v) => !v)}
            title="Toggle transparency grid"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showChecker
                ? 'border-[#5865F2] bg-[#5865F2]/10 text-[#5865F2]'
                : 'border-slate-200 dark:border-[#242731] bg-white dark:bg-[#1B1E24] text-slate-700 dark:text-[#E2E5EB]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            Alpha Grid
          </button>

          <button
            type="button"
            onClick={() => onStudioThemeChange(studioTheme === 'dark' ? 'light' : 'dark')}
            title="Switch Studio Light / Dark Mode"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#1B1E24] text-slate-700 dark:text-[#E2E5EB] hover:border-[#5865F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {studioTheme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                Light UI
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                Dark UI
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Preview Canvas */}
      <div
        className={`flex-1 overflow-y-auto p-6 lg:p-8 flex flex-col items-center justify-center gap-8 ${
          showChecker
            ? studioTheme === 'dark'
              ? 'bg-checkerboard-dark'
              : 'bg-checkerboard-light'
            : 'bg-[#F1F5F9] dark:bg-[#0B0C0E]'
        }`}
      >
        <div className="w-full max-w-[740px] flex flex-col xl:flex-row items-center xl:items-start justify-center gap-7">
          {/* 1. Discord User Profile Popout Card */}
          <div className="w-full max-w-[344px] shrink-0">
            <div className="flex items-center justify-between mb-2.5 text-xs text-slate-500 dark:text-[#949BA4]">
              <span className="font-medium text-slate-700 dark:text-[#D1D5DB]">
                User Profile Popout
              </span>
              <span className="tabular-nums">340 × 468</span>
            </div>

            <div
              style={cardBgStyle}
              className={`font-discord relative w-full rounded-2xl overflow-hidden border transition-colors ${
                isCardLight
                  ? 'bg-[#F2F3F5] border-slate-300 text-[#060607] shadow-lg'
                  : isCardNitro
                  ? 'border-white/15 text-[#F2F3F5] shadow-2xl'
                  : 'bg-[#111214] border-[#262830] text-[#F2F3F5] shadow-2xl'
              }`}
            >
              {/* Banner */}
              <div
                className="relative h-[120px] w-full overflow-hidden"
                style={{ backgroundColor: profile.bannerColor || '#1E2438' }}
              >
                {profile.bannerUrl && (
                  <img
                    src={profile.bannerUrl}
                    alt="Profile banner"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* Avatar + Decoration Anchor */}
              <div className="relative px-4 pb-4">
                <div className="relative -mt-[46px] w-[92px] h-[92px]">
                  {/* Cutout ring */}
                  <div
                    className={`w-[92px] h-[92px] rounded-full p-[5px] ${
                      isCardLight
                        ? 'bg-[#F2F3F5]'
                        : isCardNitro
                        ? 'bg-black/45'
                        : 'bg-[#111214]'
                    }`}
                  >
                    <div className="relative w-full h-full rounded-full overflow-hidden bg-[#2B2D31]">
                      <img
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        referrerPolicy="no-referrer"
                        style={{
                          transform: `translate(${profile.avatarOffsetX}%, ${profile.avatarOffsetY}%) scale(${profile.avatarScale})`,
                        }}
                        className="w-full h-full object-cover transition-transform duration-100"
                      />
                    </div>
                  </div>

                  {/* Status dot */}
                  <span
                    title={statusInfo.label}
                    className={`absolute bottom-1 right-1 w-6 h-6 rounded-full flex items-center justify-center z-20 ${
                      isCardLight
                        ? 'bg-[#F2F3F5]'
                        : isCardNitro
                        ? 'bg-[#1E1B2E]'
                        : 'bg-[#111214]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: statusInfo.color }}
                    />
                  </span>

                  {/* Active Avatar Decoration Layer */}
                  {decoration && (
                    <div
                      key={`${decoration.id}-${replayNonce}`}
                      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[108px] h-[108px] z-30"
                    >
                      <MediaAsset
                        src={decoration.assetUrl}
                        fallbackSrc={decoration.staticUrl}
                        mediaType={decoration.mediaType}
                        alt={decoration.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Name & Handle */}
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[19px] font-bold leading-tight truncate">
                      {profile.displayName || 'Discord User'}
                    </h2>
                    <div
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium ${
                        isCardLight
                          ? 'bg-white text-slate-600 border border-slate-200'
                          : 'bg-black/25 text-[#DBDEE1]'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-[#5865F2]" />
                      <span>Nitro</span>
                    </div>
                  </div>
                  <p
                    className={`text-[13px] mt-0.5 ${
                      isCardLight ? 'text-[#4E5058]' : 'text-[#B5BAC1]'
                    }`}
                  >
                    @{profile.username || 'username'}
                  </p>
                </div>

                {/* Inner Bio Surface */}
                <div
                  className={`mt-3.5 rounded-xl p-3.5 space-y-3 ${
                    isCardLight
                      ? 'bg-white border border-slate-200/80'
                      : isCardNitro
                      ? 'bg-black/35 border border-white/10'
                      : 'bg-[#1E1F22] border border-[#2B2D31]'
                  }`}
                >
                  <div>
                    <div
                      className={`text-[11px] font-bold tracking-wide mb-1 ${
                        isCardLight ? 'text-[#4E5058]' : 'text-[#B5BAC1]'
                      }`}
                    >
                      About Me
                    </div>
                    <p
                      className={`text-[13px] leading-relaxed ${
                        isCardLight ? 'text-[#313338]' : 'text-[#DBDEE1]'
                      }`}
                    >
                      {profile.bio || 'No bio set.'}
                    </p>
                  </div>

                  <div
                    className={`pt-2.5 border-t flex items-center justify-between text-xs ${
                      isCardLight
                        ? 'border-slate-200 text-[#4E5058]'
                        : 'border-white/10 text-[#949BA4]'
                    }`}
                  >
                    <span>Active Layers</span>
                    <span className="font-mono tabular-nums">
                      {[decoration ? 'Orb' : null, effect ? 'FX' : null, nameplate ? 'Plate' : null]
                        .filter(Boolean)
                        .join(' · ') || 'None'}
                    </span>
                  </div>

                  {/* Fake Discord message input */}
                  <div
                    className={`px-3 py-2 rounded-lg text-xs ${
                      isCardLight
                        ? 'bg-[#EBEDEF] text-[#5C5E66]'
                        : 'bg-black/30 text-[#949BA4]'
                    }`}
                  >
                    Message @{profile.username || 'username'}
                  </div>
                </div>
              </div>

              {/* Multi-Layer Discord Profile Effect Sequencer */}
              {effect && (
                <ProfileEffectPlayer
                  effect={effect}
                  replayNonce={replayNonce}
                  className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
                />
              )}
            </div>
          </div>

          {/* 2. Discord Member List Row Preview (Nameplate Tester) */}
          <div className="w-full max-w-[344px] xl:w-[296px] shrink-0">
            <div className="flex items-center justify-between mb-2.5 text-xs text-slate-500 dark:text-[#949BA4]">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#D1D5DB]">
                <Users className="w-3.5 h-3.5" />
                Member List & Nameplate
              </span>
              <span className="tabular-nums">Online — 4</span>
            </div>

            <div
              className={`font-discord rounded-2xl border p-3 space-y-1.5 ${
                isCardLight
                  ? 'bg-[#F2F3F5] border-slate-300 text-[#060607]'
                  : 'bg-[#111214] border-[#262830] text-[#F2F3F5]'
              }`}
            >
              {/* Top peer member */}
              <div className="flex items-center gap-3 px-2.5 py-2 rounded-lg opacity-65">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                  style={{ backgroundColor: PEER_MEMBERS[0].tone }}
                >
                  {PEER_MEMBERS[0].initials}
                </div>
                <span className="text-sm font-medium truncate">{PEER_MEMBERS[0].name}</span>
              </div>

              {/* Active User Row with Nameplate & Mini Decoration */}
              <div
                className={`relative flex items-center gap-3 px-2.5 py-2 rounded-lg overflow-hidden border ${
                  isCardLight
                    ? 'bg-white border-slate-200'
                    : 'bg-[#1E1F22] border-white/10'
                }`}
              >
                {nameplate && (
                  <div className="pointer-events-none absolute inset-0 z-0">
                    <MediaAsset
                      src={nameplate.assetUrl}
                      fallbackSrc={nameplate.fallbackUrl || nameplate.staticUrl}
                      poster={nameplate.staticUrl || nameplate.thumbnailUrl}
                      mediaType={nameplate.mediaType}
                      alt={nameplate.name}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className={`absolute inset-0 ${
                        isCardLight
                          ? 'bg-gradient-to-r from-white/75 via-white/35 to-transparent'
                          : 'bg-gradient-to-r from-[#111214]/70 via-[#111214]/25 to-transparent'
                      }`}
                    />
                  </div>
                )}

                <div className="relative w-8 h-8 shrink-0 z-10">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  {decoration && (
                    <MediaAsset
                      src={decoration.assetUrl}
                      mediaType={decoration.mediaType}
                      alt=""
                      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[38px] h-[38px] max-w-none object-contain"
                    />
                  )}
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#1E1F22]"
                    style={{ backgroundColor: statusInfo.color }}
                  />
                </div>

                <div className="relative z-10 min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">
                    {profile.displayName || 'Discord User'}
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      isCardLight ? 'text-slate-600' : 'text-[#DBDEE1]/80'
                    }`}
                  >
                    {nameplate ? nameplate.name : 'No nameplate selected'}
                  </div>
                </div>
              </div>

              {/* Lower peer members */}
              {PEER_MEMBERS.slice(1).map((member) => (
                <div
                  key={member.name}
                  className="flex items-center gap-3 px-2.5 py-2 rounded-lg opacity-65"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                    style={{ backgroundColor: member.tone }}
                  >
                    {member.initials}
                  </div>
                  <span className="text-sm font-medium truncate">{member.name}</span>
                </div>
              ))}
            </div>

            {/* Active Selection Summary */}
            <div className="mt-4 rounded-xl border border-slate-200 dark:border-[#242731] bg-white dark:bg-[#14161A] p-3.5 space-y-2 text-xs">
              <div className="font-semibold text-slate-900 dark:text-[#F4F5F7]">
                Active Composition
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-[#949BA4]">
                <span>Decoration</span>
                <span className="font-medium text-slate-900 dark:text-[#E2E5EB] truncate">
                  {decoration ? decoration.name : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-[#949BA4]">
                <span>Profile FX</span>
                <span className="font-medium text-slate-900 dark:text-[#E2E5EB] truncate">
                  {effect ? effect.name : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-[#949BA4]">
                <span>Nameplate</span>
                <span className="font-medium text-slate-900 dark:text-[#E2E5EB] truncate">
                  {nameplate ? nameplate.name : 'None'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
