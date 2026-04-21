"use client";

import { useForm, useWatch } from "react-hook-form";
import { useEffect, useState } from "react";

type CalcTarget = "distance" | "speed" | "time";

type FormValues = {
  target: CalcTarget;
  distance: string; // km
  speedKm: string; // km/h
  timeH: string;
  timeM: string;
  timeS: string;
};

const MARATHON_KM = 42.195;

// HH:MM:SS → 秒
function hmsToSeconds(h: string, m: string, s: string): number {
  return (parseFloat(h) || 0) * 3600 + (parseFloat(m) || 0) * 60 + (parseFloat(s) || 0);
}

// 秒 → { h, m, s }
function secondsToHms(totalSec: number): { h: number; m: number; s: number } {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = Math.round(totalSec % 60);
  return { h, m, s };
}

// 秒 → "HH:MM:SS"
function formatHms(totalSec: number): string {
  const { h, m, s } = secondsToHms(totalSec);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// km/h → min/km ペース
function kmhToPace(kmh: number): string {
  if (kmh <= 0) return "--";
  const secPerKm = 3600 / kmh;
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}'${String(s).padStart(2, "0")}"`;
}

type Result =
  | { type: "distance"; km: number }
  | { type: "speed"; kmh: number; pace: string }
  | { type: "time"; formatted: string; totalSec: number };

export default function MarathonCalculator() {
  const { register, control, setValue, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      target: "time",
      distance: String(MARATHON_KM),
      speedKm: "",
      timeH: "",
      timeM: "",
      timeS: "",
    },
  });

  const watched = useWatch({ control });
  const [result, setResult] = useState<Result | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);

  const target = watched.target as CalcTarget;

  // ターゲット変更時にデフォルト距離をセット
  useEffect(() => {
    if (target === "time" || target === "speed") {
      if (!watched.distance) setValue("distance", String(MARATHON_KM));
    }
  }, [target]);

  // 入力変化時に自動計算
  useEffect(() => {
    setCalcError(null);
    setResult(null);
    const dist = parseFloat(watched.distance ?? "");
    const speed = parseFloat(watched.speedKm ?? "");
    const totalSec = hmsToSeconds(watched.timeH ?? "", watched.timeM ?? "", watched.timeS ?? "");

    try {
      if (target === "distance") {
        if (speed <= 0) return;
        if (totalSec <= 0) return;
        const km = speed * (totalSec / 3600);
        setResult({ type: "distance", km });
      } else if (target === "speed") {
        if (dist <= 0) return;
        if (totalSec <= 0) return;
        const kmh = dist / (totalSec / 3600);
        setResult({ type: "speed", kmh, pace: kmhToPace(kmh) });
      } else {
        // time
        if (dist <= 0) return;
        if (speed <= 0) return;
        const sec = (dist / speed) * 3600;
        setResult({ type: "time", formatted: formatHms(sec), totalSec: sec });
      }
    } catch {
      setCalcError("計算エラーが発生しました");
    }
  }, [watched.target, watched.distance, watched.speedKm, watched.timeH, watched.timeM, watched.timeS]);

  const targetLabels: Record<CalcTarget, string> = {
    distance: "距離（み）",
    speed: "速さ（は）",
    time: "時間（じ）",
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* ヘッダー */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-1">🏃 マラソン計測</h1>
          <p className="text-gray-500 text-sm">みはじの法則で距離・速さ・時間を計算</p>
        </div>

        {/* みはじ図 */}
        <MihajiDiagram target={target} />

        {/* 求める値の選択 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">求める値</p>
          <div className="grid grid-cols-3 gap-2">
            {(["distance", "speed", "time"] as CalcTarget[]).map((t) => (
              <label
                key={t}
                className={`
                  flex flex-col items-center justify-center p-3 rounded-xl cursor-pointer border-2 transition-all
                  ${target === t
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300"
                  }
                `}
              >
                <input
                  type="radio"
                  value={t}
                  {...register("target")}
                  className="sr-only"
                />
                <span className="text-lg font-bold">{t === "distance" ? "み" : t === "speed" ? "は" : "じ"}</span>
                <span className="text-xs mt-0.5">{targetLabels[t]}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 入力フォーム */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4 space-y-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">入力値</p>

          {/* 距離 */}
          {target !== "distance" && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-gray-700">距離 (km)</label>
                <button
                  type="button"
                  onClick={() => setValue("distance", String(MARATHON_KM))}
                  className="text-xs text-blue-500 hover:text-blue-700 underline"
                >
                  フルマラソン ({MARATHON_KM}km)
                </button>
              </div>
              <input
                type="number"
                step="0.001"
                min="0"
                placeholder="例: 42.195"
                {...register("distance", {
                  required: target !== "distance",
                  min: { value: 0.001, message: "0より大きい値を入力" },
                })}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-base text-gray-900 placeholder:text-gray-400 bg-white transition"
              />
              {errors.distance && (
                <p className="text-red-500 text-xs mt-1">{errors.distance.message}</p>
              )}
            </div>
          )}

          {/* 速さ */}
          {target !== "speed" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                速さ (km/h)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="例: 10.5"
                {...register("speedKm", {
                  required: target !== "speed",
                  min: { value: 0.01, message: "0より大きい値を入力" },
                })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-base transition"
              />
              {errors.speedKm && (
                <p className="text-red-500 text-xs mt-1">{errors.speedKm.message}</p>
              )}
            </div>
          )}

          {/* 時間 */}
          {target !== "time" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                時間
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    placeholder="時"
                    {...register("timeH", { min: { value: 0, message: "" } })}
                    className="w-full px-3 py-3 rounded-xl border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-base transition text-center"
                  />
                  <p className="text-xs text-center text-gray-400 mt-0.5">時間</p>
                </div>
                <span className="text-gray-400 font-bold text-xl pb-4">:</span>
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    max="59"
                    placeholder="分"
                    {...register("timeM", { min: 0, max: 59 })}
                    className="w-full px-3 py-3 rounded-xl border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-base transition text-center"
                  />
                  <p className="text-xs text-center text-gray-400 mt-0.5">分</p>
                </div>
                <span className="text-gray-400 font-bold text-xl pb-4">:</span>
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    max="59"
                    placeholder="秒"
                    {...register("timeS", { min: 0, max: 59 })}
                    className="w-full px-3 py-3 rounded-xl border border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none text-base transition text-center"
                  />
                  <p className="text-xs text-center text-gray-400 mt-0.5">秒</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 結果表示 */}
        {calcError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-600 text-sm">
            {calcError}
          </div>
        )}

        {result && <ResultCard result={result} />}

        {/* 使い方説明 */}
        <p className="text-center text-xs text-gray-400 mt-6">
          値を入力すると自動で計算されます
        </p>
      </div>
    </div>
  );
}

function MihajiDiagram({ target }: { target: CalcTarget }) {
  const active = {
    distance: target === "distance",
    speed: target === "speed",
    time: target === "time",
  };

  return (
    <div className="flex justify-center mb-6">
      <div className="relative w-40 h-40 select-none">
        {/* 上半分: み (距離) */}
        <div
          className={`
            absolute top-0 left-0 right-0 h-1/2 rounded-t-full flex items-center justify-center border-2 transition-colors
            ${active.distance ? "bg-blue-500 border-blue-500 text-white" : "bg-white border-gray-300 text-gray-500"}
          `}
        >
          <div className="text-center">
            <div className="text-2xl font-bold">み</div>
            <div className="text-xs">距離</div>
          </div>
        </div>
        {/* 下左: は (速さ) */}
        <div
          className={`
            absolute bottom-0 left-0 w-1/2 h-1/2 rounded-bl-full flex items-center justify-center border-2 border-r-0 border-t-0 transition-colors
            ${active.speed ? "bg-blue-500 border-blue-500 text-white" : "bg-white border-gray-300 text-gray-500"}
          `}
        >
          <div className="text-center">
            <div className="text-2xl font-bold">は</div>
            <div className="text-xs">速さ</div>
          </div>
        </div>
        {/* 下右: じ (時間) */}
        <div
          className={`
            absolute bottom-0 right-0 w-1/2 h-1/2 rounded-br-full flex items-center justify-center border-2 border-l-0 border-t-0 transition-colors
            ${active.time ? "bg-blue-500 border-blue-500 text-white" : "bg-white border-gray-300 text-gray-500"}
          `}
        >
          <div className="text-center">
            <div className="text-2xl font-bold">じ</div>
            <div className="text-xs">時間</div>
          </div>
        </div>
        {/* 中央の仕切り線 */}
        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-300" />
        <div className="absolute top-1/2 left-1/2 bottom-0 w-0.5 bg-gray-300" />
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: Result }) {
  return (
    <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
      <p className="text-blue-100 text-xs font-semibold uppercase tracking-wider mb-3">計算結果</p>

      {result.type === "distance" && (
        <div>
          <div className="text-4xl font-bold">{result.km.toFixed(3)} <span className="text-xl font-normal">km</span></div>
          {result.km >= MARATHON_KM * 0.99 && result.km <= MARATHON_KM * 1.01 && (
            <p className="text-blue-100 text-sm mt-2">🏅 ほぼフルマラソンの距離です！</p>
          )}
        </div>
      )}

      {result.type === "speed" && (
        <div>
          <div className="text-4xl font-bold">{result.kmh.toFixed(2)} <span className="text-xl font-normal">km/h</span></div>
          <div className="text-blue-100 text-base mt-2">ペース: {result.pace} /km</div>
        </div>
      )}

      {result.type === "time" && (
        <div>
          <div className="text-4xl font-bold tracking-widest">{result.formatted}</div>
          <div className="text-blue-100 text-sm mt-2">
            合計 {Math.floor(result.totalSec / 60)} 分 {Math.round(result.totalSec % 60)} 秒
          </div>
          {result.totalSec < 2 * 3600 && (
            <p className="text-yellow-200 text-sm mt-1">⚡ サブ2ペース！</p>
          )}
          {result.totalSec >= 2 * 3600 && result.totalSec < 3 * 3600 && (
            <p className="text-yellow-200 text-sm mt-1">🔥 サブ3ペース！</p>
          )}
          {result.totalSec >= 3 * 3600 && result.totalSec < 3.5 * 3600 && (
            <p className="text-yellow-200 text-sm mt-1">💪 サブ3.5ペース！</p>
          )}
          {result.totalSec >= 3.5 * 3600 && result.totalSec < 4 * 3600 && (
            <p className="text-yellow-200 text-sm mt-1">🎯 サブ4ペース！</p>
          )}
        </div>
      )}
    </div>
  );
}
