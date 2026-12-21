import React, { useEffect, useState } from 'react';
import {
  FileJson,
  Play,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import crpgMainMenuKeyArtUrl from '../assets/images/crpg_main_menu_keyart_1797849549732.jpg';
import { CRPG_MAPS } from '../data/crpgWorld';
import type { SavedCrpgSnapshot } from '../engine/rpgSystems';
import { playClick } from '../utils/sound';
import { CrpgFogbellIcon } from './CrpgIcons';
import { BroadsheetFlourishRule, LetterpressStampMark } from './BroadsheetShell';

interface MainMenuScreenProps {
  latestSave: SavedCrpgSnapshot | null;
  totalClues: number;
  totalCoreTruths: number;
  audioMuted: boolean;
  hasCustomConfig: boolean;
  isTopInteractive: boolean;
  onResumeSave: () => void;
  onStartNewGame: () => void;
  onOpenSaves: () => void;
  onOpenAudio: () => void;
  onOpenConfigStudio: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  latestSave,
  totalClues,
  totalCoreTruths,
  audioMuted,
  hasCustomConfig,
  isTopInteractive,
  onResumeSave,
  onStartNewGame,
  onOpenSaves,
  onOpenAudio,
  onOpenConfigStudio,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  // Classic CRPG keyboard convenience: Enter launches primary action when no modal covers the title
  useEffect(() => {
    if (!isTopInteractive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        playClick(580);
        if (latestSave) onResumeSave();
        else onStartNewGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTopInteractive, latestSave, onResumeSave, onStartNewGame]);

  const savedDistrictName = latestSave
    ? CRPG_MAPS[latestSave.currentMap]?.name.split('与')[0] ?? latestSave.currentMap
    : null;

  const savedCluesCount = latestSave?.collectedClues?.length ?? 0;

  return (
    <div
      className="fixed inset-0 z-40 overflow-hidden bg-[#0c0a08] text-[#f3ead8] select-none"
      role="region"
      aria-label="无名者：雾钟档案 主菜单"
    >
      {/* Full-Bleed Painterly Woodcut Key Art Layer */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {!imgFailed ? (
          <img
            src={crpgMainMenuKeyArtUrl}
            alt="雾钟镇雨夜钟楼与孤灯调查员主视觉"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-[72%_center] sm:object-right crpg-keyart-breathe block"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_72%_38%,rgba(148,108,48,0.28)_0%,rgba(22,26,30,0.92)_46%,#0c0a08_85%)]" />
        )}

        {/* Ambient Swirling Mist Veil (Compositor-Only) */}
        <div className="crpg-mist-drift pointer-events-none absolute -inset-x-16 bottom-0 h-[55%] bg-[radial-gradient(ellipse_at_35%_85%,rgba(168,176,174,0.16)_0%,rgba(30,36,38,0.08)_42%,transparent_72%)]" />

        {/* Subtle Rain Streaks Overlay */}
        <div className="crpg-rain-layer pointer-events-none absolute -inset-y-12 inset-x-0 opacity-65" />

        {/* Asymmetric Scrim Guaranteeing Crisp Left-Column Contrast While Preserving Right Key Art */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0907]/96 via-[#0c0a08]/76 via-40% to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090806]/82 via-transparent via-26% to-[#0b0907]/45" />

        {/* Subtle Engraved Brass Outer Viewport Hairline Frame */}
        <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#c59b45]/20" />
        <div className="pointer-events-none absolute inset-[15px] sm:inset-[23px] border border-[#f5e7c4]/[0.07]" />
      </div>

      {/* Foreground Asymmetric CRPG Menu Rail */}
      <div className="relative z-10 h-full w-full flex flex-col justify-between px-7 py-8 sm:px-14 sm:py-11 lg:px-20 lg:py-12">
        {/* Quiet Top Horizon Line: Crest & Edition */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[11px] font-mono-num font-medium tracking-[0.18em] text-[#d6be86]">
            <CrpgFogbellIcon className="w-4 h-4 text-[#c84b3e]" />
            <span>一九四八 · 雾钟特刊</span>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono-num tracking-[0.12em] text-[#c7b99d]/85">
            <span>第一夜</span>
            <span aria-hidden="true" className="text-[#c59b45]/50">◆</span>
            <span>四区连案</span>
          </div>
        </header>

        {/* Center-Left Iconic Vertical Title Lockup & Menu List */}
        <main className="my-auto w-full max-w-[430px] space-y-7 sm:space-y-8 animate-fade-slide">
          {/* Title Crest Lockup */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-[#c59b45]/75" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-[0.22em] text-[#e0c482]">
                雨夜悬案角色扮演
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="font-display font-bold text-[#f7f0df] leading-[1.06] tracking-[0.06em] drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
                <span className="block text-[22px] sm:text-[26px] font-semibold tracking-[0.24em] text-[#d8c18b] mb-1.5">
                  无名者
                </span>
                <span className="block text-5xl sm:text-[62px] tracking-[0.08em]">
                  雾钟档案
                </span>
              </h1>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <BroadsheetFlourishRule tone="gold-on-dark" compact className="flex-1" />
              <LetterpressStampMark
                label="案印"
                year="1948"
                variant="oval"
                tone="gold"
                size="xs"
                tiltDeg={-4}
              />
            </div>

            <p className="text-[13px] font-medium tracking-[0.12em] leading-[1.7] text-[#cfc2a7]">
              雨夜孤灯 · 交叉线索推演 · 战术对峙
            </p>
          </div>

          {/* Classic Vertical Single-Column CRPG Navigation Rail */}
          <nav aria-label="主菜单选项" className="flex flex-col items-stretch divide-y divide-[#c59b45]/[0.14] border-y border-[#c59b45]/25 max-w-[330px]">
            {latestSave ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playClick(600);
                    onResumeSave();
                  }}
                  className="group crpg-menu-item py-3.5 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#8c2e26]/32 hover:to-transparent"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Play className="w-4 h-4 text-[#e0bd6f] shrink-0 transition-transform group-hover:scale-110" />
                    <div className="min-w-0">
                      <div className="font-display text-lg font-bold tracking-[0.12em] text-[#faf1dd] group-hover:text-[#fff6e3] flex items-center gap-2">
                        <span>继续夜行</span>
                      </div>
                      <div className="text-[11px] font-mono-num font-medium tracking-[0.06em] text-[#d6be86]/90 truncate mt-0.5 tabular-nums">
                        {savedDistrictName} · 已采线索 {savedCluesCount}/{totalClues}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#e0bd6f] opacity-80 group-hover:opacity-100 shrink-0">
                    ◆
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick(560);
                    onStartNewGame();
                  }}
                  className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#e6dac0] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/16 hover:to-transparent"
                >
                  <span className="flex items-center gap-3 font-display text-[15.5px] font-semibold tracking-[0.12em]">
                    <CrpgFogbellIcon className="w-4 h-4 text-[#c59b45] shrink-0" />
                    <span>新开调查夜</span>
                  </span>
                  <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                    ◆
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playClick(600);
                  onStartNewGame();
                }}
                className="group crpg-menu-item py-3.5 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#8c2e26]/38 hover:to-transparent"
              >
                <span className="flex items-center gap-3">
                  <CrpgFogbellIcon className="w-[18px] h-[18px] text-[#e0bd6f] shrink-0 transition-transform group-hover:scale-110" />
                  <span className="font-display text-xl font-bold tracking-[0.14em] text-[#faf1dd] group-hover:text-[#fff6e3]">
                    步入雾钟之夜
                  </span>
                </span>
                <span className="text-[10px] text-[#e0bd6f] opacity-80 group-hover:opacity-100">
                  ◆
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playClick(500);
                onOpenSaves();
              }}
              className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#d8ccb2] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:to-transparent"
            >
              <span className="flex items-center gap-3 font-display text-[15px] font-medium tracking-[0.11em]">
                <Save className="w-4 h-4 text-[#b8a57d] group-hover:text-[#e0bd6f] shrink-0 transition-colors" />
                <span>档案存读档</span>
              </span>
              <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                ◆
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(540);
                onOpenAudio();
              }}
              className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#d8ccb2] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:to-transparent"
            >
              <span className="flex items-center gap-3 font-display text-[15px] font-medium tracking-[0.11em]">
                {audioMuted ? (
                  <VolumeX className="w-4 h-4 text-[#c84b3e] shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#b8a57d] group-hover:text-[#e0bd6f] shrink-0 transition-colors" />
                )}
                <span>{audioMuted ? '音频（已静音）' : '音频与留声机'}</span>
              </span>
              <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                ◆
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick(540);
                onOpenConfigStudio();
              }}
              className="group crpg-menu-item py-3 px-2 -mx-2 text-left flex items-center justify-between gap-3 cursor-pointer text-[#d8ccb2] hover:text-[#faf1dd] hover:translate-x-1.5 hover:bg-gradient-to-r hover:from-[#c59b45]/14 hover:to-transparent"
            >
              <span className="flex items-center gap-3 font-display text-[15px] font-medium tracking-[0.11em]">
                <FileJson className="w-4 h-4 text-[#b8a57d] group-hover:text-[#e0bd6f] shrink-0 transition-colors" />
                <span>配置工坊{hasCustomConfig ? ' · 已覆写' : ''}</span>
              </span>
              <span className="text-[9px] text-[#c59b45] opacity-0 group-hover:opacity-90 transition-opacity">
                ◆
              </span>
            </button>
          </nav>
        </main>

        {/* Quiet Bottom Unboxed Metadata Strip */}
        <footer className="flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono-num tracking-[0.08em] text-[#b9ab8f]">
          <div className="flex items-center gap-3 tabular-nums">
            <span>4 街区</span>
            <span aria-hidden="true" className="text-[#c59b45]/45">·</span>
            <span>{totalClues} 物证</span>
            <span aria-hidden="true" className="text-[#c59b45]/45">·</span>
            <span>{totalCoreTruths} 案卷</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[#cbbda4]/75">
            <span>按 Enter 快速启程</span>
            <span aria-hidden="true" className="text-[#c59b45]/45">·</span>
            <span>雾钟港</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
