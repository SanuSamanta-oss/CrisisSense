'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPin, ShieldAlert } from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { LocationStatusBadge, PriorityBadge } from '@/components/ui/badges';
import type { IncidentRecord } from '@/types/crisis';

export default function IncidentMapPage() {
  const { incidents, t } = useCrisis();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selected, setSelected] = useState<IncidentRecord | null>(null);

  // Display operator-verified pins AND live device GPS emergency beacons (never fabricated/extracted-only)
  const verifiedGeoIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const isMappable =
        inc.location.verification_status === 'operator_verified' ||
        inc.location.verification_status === 'device_gps';
      if (!isMappable) return false;
      if (inc.location.latitude === null || inc.location.longitude === null) return false;
      if (priorityFilter !== 'all' && inc.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && inc.incident_type !== categoryFilter) return false;
      return true;
    });
  }, [incidents, priorityFilter, categoryFilter]);

  const unverifiedCount =
    incidents.length -
    incidents.filter(
      (i) =>
        i.location.verification_status === 'operator_verified' ||
        i.location.verification_status === 'device_gps'
    ).length;

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: 'OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
          },
        ],
      },
      center: [88.3639, 22.5726],
      zoom: 5,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const colorMap: Record<string, string> = {
      critical: '#ef4444',
      high: '#f59e0b',
      medium: '#3b82f6',
      low: '#64748b',
    };

    verifiedGeoIncidents.forEach((inc) => {
      if (inc.location.latitude === null || inc.location.longitude === null) return;
      const isLiveEmergency =
        inc.location.verification_status === 'device_gps' ||
        inc.priority === 'critical' ||
        inc.source_channel === 'citizen_sms';

      const el = document.createElement('button');
      el.type = 'button';
      el.title = `${inc.incident_code} (${isLiveEmergency ? 'LIVE EMERGENCY' : inc.priority})`;
      el.onclick = () => setSelected(inc);

      if (isLiveEmergency) {
        el.className = 'relative flex items-center justify-center w-7 h-7 cursor-pointer';
        el.innerHTML =
          '<span class="absolute inset-0 rounded-full bg-red-500/60 animate-ping"></span>' +
          '<span class="relative w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow-lg"></span>';
      } else {
        el.className = 'w-5 h-5 rounded-full border-2 border-white shadow-md cursor-pointer';
        el.style.backgroundColor = colorMap[inc.priority] || '#3b82f6';
      }

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([inc.location.longitude, inc.location.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    });

    if (verifiedGeoIncidents.length > 0) {
      const first = verifiedGeoIncidents[0];
      if (first.location.longitude !== null && first.location.latitude !== null) {
        map.flyTo({ center: [first.location.longitude, first.location.latitude], zoom: 11 });
      }
    }
  }, [verifiedGeoIncidents]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.incidentMap}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Displays only operator-verified coordinates. Unverified or missing locations are never fabricated.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <select
            aria-label="Map priority filter"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            aria-label="Map category filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
          >
            <option value="all">All Categories</option>
            {['flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-amber-400">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Active verified pins: <strong>{verifiedGeoIncidents.length}</strong>. Excluded unverified/missing-location reports:{' '}
            <strong>{unverifiedCount}</strong>.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-lg border border-[var(--border-subtle)] overflow-hidden h-[500px] bg-[var(--bg-surface)]">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>

        <aside className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-blue-400" />
            <span>Selected Incident Pin</span>
          </div>

          {!selected ? (
            <p className="text-xs text-[var(--text-muted)]">
              Select a verified pin on the map to inspect incident evidence, priority, and location verification status.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold">{selected.incident_code}</span>
                <PriorityBadge priority={selected.priority} />
                <LocationStatusBadge status={selected.location.verification_status} />
              </div>
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                {selected.masked_message}
              </div>
              <div className="space-y-1 text-[var(--text-secondary)]">
                <div>Category: <span className="capitalize font-medium">{selected.incident_type}</span></div>
                <div>Location: {selected.location.normalized_text || selected.location.raw_text}</div>
                <div>
                  Coordinates: {selected.location.latitude?.toFixed(4)}, {selected.location.longitude?.toFixed(4)}
                </div>
                <div>Verified by: {selected.verified_by || 'Operator'}</div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
