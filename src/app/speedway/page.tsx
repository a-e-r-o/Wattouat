"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslation } from "@/i18n/I18nContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { VehicleSelector } from "@/components/VehicleSelector";
import type { Vehicle } from "@/lib/types";

const DragStrip3D = dynamic(
  () =>
    import("@/components/DragStrip3D").then((m) => ({
      default: m.DragStrip3D,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full flex items-center justify-center text-white/30 font-mono text-sm border border-dark-border rounded-xl"
        style={{ height: "55vh", minHeight: 380 }}
      >
        Chargement 3D…
      </div>
    ),
  }
);

export default function SpeedwayPage() {
  const { t } = useTranslation();
  const [vehicleA, setVehicleA] = useState<Vehicle | null>(null);
  const [vehicleB, setVehicleB] = useState<Vehicle | null>(null);

  const handleA = useCallback((v: Vehicle | null) => setVehicleA(v), []);
  const handleB = useCallback((v: Vehicle | null) => setVehicleB(v), []);

  const nameA = vehicleA
    ? `${vehicleA.brand} ${vehicleA.model}`
    : t("vehicles.vehicleA");
  const nameB = vehicleB
    ? `${vehicleB.brand} ${vehicleB.model}`
    : t("vehicles.vehicleB");

  const bothReady =
    vehicleA?.quarterMile != null && vehicleB?.quarterMile != null;

  return (
    <div className="relative z-10 min-h-screen">
      {/* ── Header ──────────────────────────────── */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl tracking-[0.3em] neon-text-cyan neon-flicker">
            {t("speedway.title")}
          </h1>
          <p className="text-xs text-white/40 mt-1 tracking-wide">
            {t("speedway.subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="font-[family-name:var(--font-display)] text-sm px-4 py-2 rounded-lg bg-neon-cyan/15 border border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/25 hover:border-neon-cyan transition-all neon-glow-cyan tracking-wider"
          >
            ⚡ {t("nav.comparator")}
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ── Vehicle selectors ─────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
          <VehicleSelector
            label={t("vehicles.vehicleA")}
            selectedId={vehicleA?.id ?? null}
            onSelect={handleA}
          />
          <div className="hidden md:flex items-center justify-center">
            <span className="font-[family-name:var(--font-display)] text-2xl tracking-widest neon-text-cyan neon-pulse mt-5">
              VS
            </span>
          </div>
          <VehicleSelector
            label={t("vehicles.vehicleB")}
            selectedId={vehicleB?.id ?? null}
            onSelect={handleB}
          />
        </div>

        {/* ── 3D Scene ──────────────────────────── */}
        {bothReady ? (
          <DragStrip3D
            vehicleA={vehicleA!}
            vehicleB={vehicleB!}
            nameA={nameA}
            nameB={nameB}
          />
        ) : (
          <div
            className="w-full flex items-center justify-center text-white/30 font-mono text-sm border border-dark-border rounded-xl"
            style={{ height: "55vh", minHeight: 380 }}
          >
            <div className="text-center">
              <div className="text-4xl mb-4">🏎️</div>
              <p>{t("speedway.selectBoth")}</p>
            </div>
          </div>
        )}

        {/* ── Vehicle performance info ──────────── */}
        {bothReady && (
          <div className="grid grid-cols-2 gap-4">
            <div className="neon-card p-4">
              <div className="text-xs text-neon-cyan font-mono tracking-wider mb-2">
                {nameA}
              </div>
              <div className="text-sm text-white/60 font-mono space-y-1">
                <div>
                  0-100 km/h:{" "}
                  <span className="text-white">{vehicleA!.zeroTo100}s</span>
                </div>
                <div>
                  400m:{" "}
                  <span className="text-white">{vehicleA!.quarterMile}s</span>
                </div>
              </div>
            </div>
            <div className="neon-card-orange p-4">
              <div className="text-xs text-neon-orange font-mono tracking-wider mb-2">
                {nameB}
              </div>
              <div className="text-sm text-white/60 font-mono space-y-1">
                <div>
                  0-100 km/h:{" "}
                  <span className="text-white">{vehicleB!.zeroTo100}s</span>
                </div>
                <div>
                  400m:{" "}
                  <span className="text-white">{vehicleB!.quarterMile}s</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
