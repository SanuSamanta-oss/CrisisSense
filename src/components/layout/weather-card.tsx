'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowUp, Cloud, CloudLightning, CloudRain, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DayForecast {
  label: string;
  dateStr: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
}

interface WeatherState {
  currentTemp: number | null;
  feelsLike: number | null;
  weatherCode: number;
  days: DayForecast[];
  locationLabel: string;
  loading: boolean;
  error: boolean;
}

const DAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function WeatherIcon({ code }: { code: number }) {
  if (code >= 95) return <CloudLightning className="h-4 w-4 text-[#F9FBFF] shrink-0" aria-hidden="true" />;
  if (code >= 51) return <CloudRain className="h-4 w-4 text-[#F9FBFF] shrink-0" aria-hidden="true" />;
  if (code >= 1 && code <= 48) return <Cloud className="h-4 w-4 text-[#F9FBFF] shrink-0" aria-hidden="true" />;
  return <Sun className="h-4 w-4 text-[#F9FBFF] shrink-0" aria-hidden="true" />;
}

export function SidebarWeatherCard() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [weather, setWeather] = useState<WeatherState>({
    currentTemp: null,
    feelsLike: null,
    weatherCode: 0,
    days: [],
    locationLabel: 'Sector Grid',
    loading: true,
    error: false,
  });

  useEffect(() => {
    let active = true;

    async function fetchWeather(lat: number, lon: number, label: string) {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Weather fetch failed');
        const data = await res.json();
        if (!active) return;

        const times: string[] = data.daily?.time || [];
        const maxs: number[] = data.daily?.temperature_2m_max || [];
        const mins: number[] = data.daily?.temperature_2m_min || [];
        const codes: number[] = data.daily?.weather_code || [];

        const days: DayForecast[] = times.slice(0, 7).map((iso, i) => {
          const d = new Date(`${iso}T00:00:00`);
          return {
            label: DAY_LABELS[d.getDay()],
            dateStr: d.toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }),
            tempMax: Math.round(maxs[i] ?? 0),
            tempMin: Math.round(mins[i] ?? 0),
            weatherCode: codes[i] ?? 0,
          };
        });

        setWeather({
          currentTemp: Math.round(data.current?.temperature_2m ?? 0),
          feelsLike: Math.round(data.current?.apparent_temperature ?? 0),
          weatherCode: data.current?.weather_code ?? 0,
          days,
          locationLabel: label,
          loading: false,
          error: false,
        });
      } catch {
        if (!active) return;
        setWeather((prev) => ({ ...prev, loading: false, error: true }));
      }
    }

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude, 'Local'),
        () => fetchWeather(22.5726, 88.3639, 'Kolkata'),
        { timeout: 3000 }
      );
    } else {
      fetchWeather(22.5726, 88.3639, 'Kolkata');
    }

    return () => {
      active = false;
    };
  }, []);

  const activeDay = weather.days[selectedIdx];
  const displayTemp =
    selectedIdx === 0
      ? weather.currentTemp
      : activeDay
        ? Math.round((activeDay.tempMax + activeDay.tempMin) / 2)
        : null;
  const displayFeelsLike = selectedIdx === 0 ? weather.feelsLike : activeDay?.tempMax ?? null;
  const displayHigh = activeDay?.tempMax ?? null;
  const displayLow = activeDay?.tempMin ?? null;
  const displayDate =
    activeDay?.dateStr ||
    new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const activeWeatherCode = selectedIdx === 0 ? weather.weatherCode : activeDay?.weatherCode ?? 0;

  return (
    <div
      className="rounded-2xl p-3 text-[#F9FBFF] backdrop-blur-md shadow-lg overflow-hidden"
      style={{
        background:
          'linear-gradient(145deg, rgba(208, 228, 254, 0.22) 0%, rgba(112, 150, 209, 0.16) 55%, rgba(9, 31, 92, 0.35) 100%)',
      }}
    >
      {/* Top Row: Date & Icon */}
      <div className="flex items-center justify-between gap-2 text-[10px] text-[#E8F2FE]/90">
        <span className="truncate font-medium">{displayDate}</span>
        <WeatherIcon code={activeWeatherCode} />
      </div>

      {/* Middle Row: Temp + Feels Like / High-Low */}
      {weather.loading ? (
        <div className="py-3 text-[11px] text-[#D0E4FE]">Loading weather...</div>
      ) : weather.error || displayTemp === null ? (
        <div className="py-3 text-[11px] text-[#D0E4FE]">Weather feed unavailable</div>
      ) : (
        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="flex items-baseline leading-none">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{displayTemp}</span>
            <span className="text-sm font-light text-[#E8F2FE] ml-0.5">°C</span>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] text-[#E8F2FE]/90">
              Feels like {displayFeelsLike ?? displayTemp}°
            </span>
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-medium">
                <ArrowUp className="h-2.5 w-2.5" />
                {displayHigh ?? '--'}°
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-medium">
                <ArrowDown className="h-2.5 w-2.5" />
                {displayLow ?? '--'}°
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Row: 7-Day Selector */}
      {weather.days.length > 0 && (
        <div className="mt-2.5 grid grid-cols-7 gap-0.5 pt-1">
          {weather.days.map((d, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={`${d.label}-${idx}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={cn(
                  'relative rounded-full py-1 text-[8px] font-semibold tracking-tight text-center z-10 transition-colors',
                  active ? 'text-[#091F5C]' : 'text-[#E8F2FE]/80 hover:text-white'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="weather-day-pill"
                    transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#F9FBFF] shadow-sm -z-10"
                  />
                )}
                {d.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
