'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LayoutGroup, motion } from 'motion/react';
import {
  ChevronRight,
  Compass,
  Globe,
  Grid2x2,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Search,
} from 'lucide-react';
import { useCrisis } from '@/components/providers/crisis-provider';
import { IncidentReviewDrawer } from '@/components/incidents/review-drawer';
import { GeoControlPanel } from '@/components/map/geo-control-panel';
import { BlockIntelligencePanel } from '@/components/map/block-intelligence-panel';
import {
  cellsToGeoJson,
  generateOperationalGridCells,
  type OperationalGridCell,
} from '@/lib/geo/h3-grid';
import {
  getChildRegions,
  getRegionBreadcrumbs,
  searchRegions,
  type GeoRegionNode,
} from '@/lib/geo/hierarchy';
import {
  computeGeoPanelStats,
  computeRegionalActivity,
  DEFAULT_MAP_FILTERS,
  filterMapIncidents,
  mappableIncidentsToGeoJson,
  type MapFilterState,
} from '@/lib/geo/incidents-geojson';
import { getMapStyleForTheme, type MapBasemapMode } from '@/lib/geo/map-styles';
import { cn } from '@/lib/utils';
import type { IncidentRecord } from '@/types/crisis';

type MapViewMode = 'global' | 'globe_3d' | 'grid';

export default function IncidentMapPage() {
  const { incidents, theme, settings, t } = useCrisis();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const liveBeaconsRef = useRef<Map<string, maplibregl.Marker>>(new Map());

  const [viewMode, setViewMode] = useState<MapViewMode>('global');
  const [basemapMode, setBasemapMode] = useState<MapBasemapMode>('default');
  const [filters, setFilters] = useState<MapFilterState>(DEFAULT_MAP_FILTERS);
  const [selectedRegionId, setSelectedRegionId] = useState<string>('world');
  const [geoSearch, setGeoSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [showLabels, setShowLabels] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showH3Grid, setShowH3Grid] = useState(true);

  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1.8);
  const [bounds, setBounds] = useState<{ west: number; south: number; east: number; north: number } | null>(null);

  const [selectedCell, setSelectedCell] = useState<OperationalGridCell | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<IncidentRecord | null>(null);

  const filteredIncidents = useMemo(
    () => filterMapIncidents(incidents, filters),
    [incidents, filters]
  );

  const gridCells = useMemo(
    () => generateOperationalGridCells({ incidents: filteredIncidents, zoom, bounds, maxViewportCells: 42 }),
    [filteredIncidents, zoom, bounds]
  );

  const stats = useMemo(
    () => computeGeoPanelStats(filteredIncidents, gridCells.filter((c) => c.activeIncidents > 0).length),
    [filteredIncidents, gridCells]
  );

  const regionalActivity = useMemo(
    () => computeRegionalActivity(filteredIncidents),
    [filteredIncidents]
  );

  const breadcrumbs = useMemo(() => getRegionBreadcrumbs(selectedRegionId), [selectedRegionId]);
  const childRegions = useMemo(() => getChildRegions(selectedRegionId), [selectedRegionId]);
  const searchResults = useMemo(() => searchRegions(geoSearch), [geoSearch]);

  const navigateToRegion = useCallback((region: GeoRegionNode) => {
    setSelectedRegionId(region.id);
    setSelectedCell(null);
    setSearchOpen(false);
    const map = mapRef.current;
    if (map) {
      map.fitBounds(region.bounds, { padding: 36, duration: 900, maxZoom: region.zoom });
    }
  }, []);

  const flyToLocation = useCallback((center: [number, number], targetZoom = 12) => {
    const map = mapRef.current;
    if (map) {
      map.flyTo({ center, zoom: targetZoom, duration: 900 });
    }
  }, []);

  const syncMapDataLayers = useCallback(
    (map: maplibregl.Map) => {
      const incidentsGeoJson = mappableIncidentsToGeoJson(filteredIncidents);
      const gridGeoJson = cellsToGeoJson(gridCells, selectedCell?.cellId ?? null);

      // H3 Grid Source & Layers
      if (!map.getSource('h3-grid')) {
        map.addSource('h3-grid', { type: 'geojson', data: gridGeoJson });
        map.addLayer({
          id: 'h3-grid-fill',
          type: 'fill',
          source: 'h3-grid',
          paint: {
            'fill-color': [
              'case',
              ['boolean', ['get', 'selected'], false],
              '#334DAF',
              ['>', ['get', 'criticalCount'], 0],
              '#ef4444',
              ['>', ['get', 'activeIncidents'], 0],
              '#f59e0b',
              '#7096D1',
            ],
            'fill-opacity': [
              'case',
              ['boolean', ['get', 'selected'], false],
              0.28,
              ['>', ['get', 'activeIncidents'], 0],
              0.16,
              0.04,
            ],
          },
        });
        map.addLayer({
          id: 'h3-grid-outline',
          type: 'line',
          source: 'h3-grid',
          paint: {
            'line-color': [
              'case',
              ['boolean', ['get', 'selected'], false],
              '#334DAF',
              '#7096D1',
            ],
            'line-width': ['case', ['boolean', ['get', 'selected'], false], 2.2, 0.8],
            'line-opacity': 0.55,
          },
        });
      } else {
        (map.getSource('h3-grid') as maplibregl.GeoJSONSource).setData(gridGeoJson);
      }

      map.setLayoutProperty('h3-grid-fill', 'visibility', showH3Grid ? 'visible' : 'none');
      map.setLayoutProperty('h3-grid-outline', 'visibility', showH3Grid ? 'visible' : 'none');

      // Heatmap Source & Layer
      if (!map.getSource('incidents-heat')) {
        map.addSource('incidents-heat', { type: 'geojson', data: incidentsGeoJson });
        map.addLayer({
          id: 'incidents-heatmap',
          type: 'heatmap',
          source: 'incidents-heat',
          maxzoom: 13,
          paint: {
            'heatmap-weight': ['case', ['==', ['get', 'is_critical'], 1], 1, 0.55],
            'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 2.2],
            'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 16, 9, 28],
            'heatmap-opacity': 0.65,
          },
        });
      } else {
        (map.getSource('incidents-heat') as maplibregl.GeoJSONSource).setData(incidentsGeoJson);
      }
      map.setLayoutProperty('incidents-heatmap', 'visibility', showHeatmap ? 'visible' : 'none');

      // Clustered Incidents Source & Layers
      if (!map.getSource('incidents-clustered')) {
        map.addSource('incidents-clustered', {
          type: 'geojson',
          data: incidentsGeoJson,
          cluster: true,
          clusterMaxZoom: 12,
          clusterRadius: 48,
          clusterProperties: {
            criticalSum: ['+', ['get', 'is_critical']],
            highSum: ['+', ['get', 'is_high']],
            reportSum: ['+', ['get', 'report_count']],
          },
        });

        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'incidents-clustered',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': [
              'case',
              ['>', ['get', 'criticalSum'], 0],
              '#dc2626',
              ['>', ['get', 'highSum'], 0],
              '#ea580c',
              '#334DAF',
            ],
            'circle-radius': ['step', ['get', 'point_count'], 18, 10, 24, 30, 30],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
          },
        });

        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'incidents-clustered',
          filter: ['has', 'point_count'],
          layout: {
            'text-field': ['get', 'point_count_abbreviated'],
            'text-size': 12,
          },
          paint: { 'text-color': '#ffffff' },
        });

        map.addLayer({
          id: 'unclustered-point',
          type: 'circle',
          source: 'incidents-clustered',
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': [
              'match',
              ['get', 'priority'],
              'critical',
              '#dc2626',
              'high',
              '#ea580c',
              'medium',
              '#d97706',
              '#2563eb',
            ],
            'circle-radius': 7,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
          },
        });
      } else {
        (map.getSource('incidents-clustered') as maplibregl.GeoJSONSource).setData(incidentsGeoJson);
      }

      const clusterVis = showClusters ? 'visible' : 'none';
      map.setLayoutProperty('clusters', 'visibility', clusterVis);
      map.setLayoutProperty('cluster-count', 'visibility', clusterVis);
      map.setLayoutProperty('unclustered-point', 'visibility', clusterVis);
    },
    [filteredIncidents, gridCells, selectedCell?.cellId, showH3Grid, showHeatmap, showClusters]
  );

  // Initialize MapLibre instance
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: getMapStyleForTheme(theme, showLabels, basemapMode, viewMode === 'globe_3d'),
      center: [20, 18],
      zoom: 1.8,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    const updateViewport = () => {
      setZoom(Number(map.getZoom().toFixed(2)));
      const b = map.getBounds();
      setBounds({
        west: b.getWest(),
        south: b.getSouth(),
        east: b.getEast(),
        north: b.getNorth(),
      });
    };

    map.on('load', () => {
      updateViewport();
      syncMapDataLayers(map);
    });

    map.on('moveend', updateViewport);

    // Click H3 Grid Cell
    map.on('click', 'h3-grid-fill', (e) => {
      const feature = e.features?.[0];
      const cellId = feature?.properties?.cellId as string | undefined;
      if (!cellId) return;
      const found = gridCells.find((c) => c.cellId === cellId);
      if (found) {
        setSelectedCell(found);
        map.flyTo({ center: found.center, zoom: Math.max(map.getZoom(), 7), duration: 700 });
      }
    });

    // Click Cluster -> Popup + Expand on zoom
    map.on('click', 'clusters', (e) => {
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== 'Point') return;
      const coords = feature.geometry.coordinates as [number, number];
      const props = feature.properties || {};
      const pointCount = props.point_count || 0;
      const reportSum = props.reportSum || pointCount;
      const criticalSum = props.criticalSum || 0;
      const highSum = props.highSum || 0;

      new maplibregl.Popup({ closeButton: true, maxWidth: '240px' })
        .setLngLat(coords)
        .setHTML(
          `<div style="font-size:12px;color:#091f5c;padding:4px;">
            <strong>Cluster (${pointCount} incidents)</strong><br/>
            Reports: ${reportSum}<br/>
            Critical: ${criticalSum} | High: ${highSum}
          </div>`
        )
        .addTo(map);

      map.flyTo({ center: coords, zoom: map.getZoom() + 2.5, duration: 700 });
    });

    // Click Individual Incident Marker
    map.on('click', 'unclustered-point', (e) => {
      const feature = e.features?.[0];
      const incId = feature?.properties?.id as string | undefined;
      if (!incId) return;
      const found = filteredIncidents.find((i) => i.id === incId);
      if (found) setSelectedIncident(found);
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Theme / Labels / Basemap / 3D Globe Style Switch
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const isGlobe = viewMode === 'globe_3d';
    map.setStyle(getMapStyleForTheme(theme, showLabels, basemapMode, isGlobe));
    map.once('styledata', () => {
      syncMapDataLayers(map);
      if (typeof map.setProjection === 'function') {
        map.setProjection({ type: isGlobe ? 'globe' : 'mercator' });
      }
      if (isGlobe) {
        map.easeTo({ pitch: 25, zoom: Math.min(map.getZoom(), 2.6), duration: 700 });
      } else {
        map.easeTo({ pitch: 0, duration: 500 });
      }
    });
  }, [theme, showLabels, basemapMode, viewMode, syncMapDataLayers]);

  // Keep layers synced on filter/data updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    syncMapDataLayers(map);
  }, [syncMapDataLayers]);

  // Pulsing Red Emergency Beacons for unresolved live device_gps / citizen_sms emergencies
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const liveEmergencies = filteredIncidents.filter(
      (inc) =>
        inc.resolution_status !== 'resolved' &&
        inc.resolution_status !== 'rejected' &&
        (inc.location.verification_status === 'device_gps' || inc.source_channel === 'citizen_sms') &&
        inc.location.latitude !== null &&
        inc.location.longitude !== null
    );

    const activeIds = new Set(liveEmergencies.map((i) => i.id));
    const beacons = liveBeaconsRef.current;

    // Remove beacons only when resolved, rejected, or filtered out
    for (const [id, marker] of beacons.entries()) {
      if (!activeIds.has(id)) {
        marker.remove();
        beacons.delete(id);
      }
    }

    // Create new beacons or smoothly update coordinates of existing ones
    liveEmergencies.forEach((inc) => {
      const lngLat: [number, number] = [inc.location.longitude!, inc.location.latitude!];
      const existing = beacons.get(inc.id);
      if (existing) {
        existing.setLngLat(lngLat);
        existing.getElement().onclick = () => setSelectedIncident(inc);
        return;
      }

      const el = document.createElement('button');
      el.type = 'button';
      el.title = `${inc.incident_code} — LIVE DEVICE GPS EMERGENCY`;
      el.className = 'relative flex items-center justify-center w-8 h-8 cursor-pointer';
      el.innerHTML =
        '<span class="absolute inset-0 rounded-full bg-red-500/60 animate-ping"></span>' +
        '<span class="relative w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow-lg"></span>';
      el.onclick = () => setSelectedIncident(inc);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(lngLat)
        .addTo(map);
      beacons.set(inc.id, marker);
    });
  }, [filteredIncidents]);

  const selectedCellIncidents = useMemo(() => {
    if (!selectedCell) return [];
    const idSet = new Set(selectedCell.incidentIds);
    return filteredIncidents.filter((i) => idSet.has(i.id));
  }, [selectedCell, filteredIncidents]);

  return (
    <div className={cn('space-y-4', fullscreen && 'fixed inset-0 z-50 bg-[var(--bg-canvas)] p-4 overflow-y-auto')}>
      {/* Top Geospatial Command Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.incidentMap} — Global Intelligence</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            One World. Every Region. Dynamic H3 grid cells, verified pins, and live device GPS emergency beacons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Global vs 3D Globe vs Grid Operations Mode Switch */}
          <div className="inline-flex rounded-full bg-[var(--bg-surface)] p-1 shadow-sm">
            <LayoutGroup id="map-view-switch">
              {(
                [
                  { id: 'global', label: 'Global View', Icon: Compass },
                  { id: 'globe_3d', label: '3D Globe', Icon: Globe },
                  { id: 'grid', label: 'Grid Operations', Icon: Grid2x2 },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = viewMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setViewMode(id)}
                    className={cn(
                      'relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition-colors',
                      active ? 'text-[#F9FBFF]' : 'text-[var(--text-secondary)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="map-view-pill"
                        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-[#334DAF] -z-10 shadow-sm"
                      />
                    )}
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </LayoutGroup>
          </div>

          {/* Basemap Style Switch: Default / Satellite / Hybrid Terrain */}
          <div className="inline-flex rounded-full bg-[var(--bg-surface)] p-1 shadow-sm">
            <LayoutGroup id="map-basemap-switch">
              {(
                [
                  { id: 'default', label: 'Roadmap' },
                  { id: 'satellite', label: 'Satellite' },
                  { id: 'hybrid_terrain', label: 'Hybrid Terrain' },
                ] as const
              ).map(({ id, label }) => {
                const active = basemapMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBasemapMode(id)}
                    className={cn(
                      'relative z-10 rounded-full px-3 py-1.5 font-medium transition-colors',
                      active ? 'text-[#F9FBFF]' : 'text-[var(--text-secondary)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="map-basemap-pill"
                        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-[#334DAF] -z-10 shadow-sm"
                      />
                    )}
                    {label}
                  </button>
                );
              })}
            </LayoutGroup>
          </div>

          {/* Layer Toggles */}
          {[
            { label: 'Grid', active: showH3Grid, toggle: () => setShowH3Grid((v) => !v) },
            { label: 'Clusters', active: showClusters, toggle: () => setShowClusters((v) => !v) },
            { label: 'Heatmap', active: showHeatmap, toggle: () => setShowHeatmap((v) => !v) },
            { label: 'Labels', active: showLabels, toggle: () => setShowLabels((v) => !v) },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.toggle}
              className={cn(
                'rounded-full px-3 py-1.5 font-medium shadow-sm transition-colors',
                btn.active
                  ? 'bg-[#334DAF]/25 text-[var(--text-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
              )}
            >
              {btn.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setRightPanelOpen((o) => !o)}
            className="rounded-full bg-[var(--bg-surface)] p-2 shadow-sm hover:bg-[var(--bg-muted)]"
            title={rightPanelOpen ? 'Collapse control panel' : 'Expand control panel'}
            aria-label="Toggle control panel"
          >
            {rightPanelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="rounded-full bg-[var(--bg-surface)] p-2 shadow-sm hover:bg-[var(--bg-muted)]"
            title={fullscreen ? 'Exit full screen' : 'Expand map full screen'}
            aria-label="Toggle fullscreen map"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Hierarchical Navigation Bar + Geographic Search */}
      <div className="rounded-2xl bg-[var(--bg-surface)] p-3 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {breadcrumbs.map((node, idx) => (
            <React.Fragment key={node.id}>
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
              <button
                type="button"
                onClick={() => navigateToRegion(node)}
                className={cn(
                  'rounded-full px-2.5 py-1 font-medium transition-colors',
                  idx === breadcrumbs.length - 1
                    ? 'bg-[#334DAF] text-[#F9FBFF]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                )}
              >
                {node.name}
              </button>
            </React.Fragment>
          ))}

          {childRegions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 ml-2 pl-2 border-l border-[var(--border-subtle)]">
              {childRegions.slice(0, 5).map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => navigateToRegion(child)}
                  className="rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-muted)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                >
                  + {child.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Region Search */}
        <div className="relative min-w-[230px]">
          <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={geoSearch}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setGeoSearch(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search continent, country, city..."
            className="w-full rounded-full bg-[var(--bg-elevated)] pl-8 pr-3 py-1.5 text-xs"
          />
          {searchOpen && (
            <div className="absolute right-0 mt-1.5 w-full rounded-2xl bg-[var(--bg-surface)] shadow-2xl p-1.5 z-30 max-h-56 overflow-y-auto space-y-0.5">
              {searchResults.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => navigateToRegion(reg)}
                  className="w-full text-left rounded-full px-3 py-1.5 hover:bg-[var(--bg-elevated)] flex items-center justify-between"
                >
                  <span>{reg.name}</span>
                  <span className="text-[10px] uppercase text-[var(--text-muted)]">{reg.level}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Center Map / Grid + Right Control Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className={cn('space-y-4', rightPanelOpen ? 'lg:col-span-8' : 'lg:col-span-12')}>
          {/* Interactive MapLibre Canvas */}
          <div
            className={cn(
              'relative rounded-[26px] overflow-hidden shadow-md bg-[var(--bg-surface)]',
              viewMode === 'grid' ? 'h-[320px]' : 'h-[540px]'
            )}
          >
            <div ref={mapContainerRef} className="w-full h-full" />
            <div className="absolute bottom-3 left-3 rounded-full bg-[var(--bg-surface)]/90 backdrop-blur-md px-3 py-1 text-[11px] shadow-sm flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-[var(--accent-link)]" />
              <span>Zoom {zoom} • {gridCells.length} H3 Cells</span>
            </div>
          </div>

          {/* Grid Operations View: Rounded Map-Grid Blocks (Inspired by reference image) */}
          {viewMode === 'grid' && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  Operational H3 Grid Blocks ({gridCells.length} visible cells)
                </span>
                <span className="text-[var(--text-muted)]">Select any block to inspect its area</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {gridCells.slice(0, 12).map((cell) => {
                  const isSel = selectedCell?.cellId === cell.cellId;
                  return (
                    <button
                      key={cell.cellId}
                      type="button"
                      onClick={() => {
                        setSelectedCell(cell);
                        flyToLocation(cell.center, Math.max(zoom, 8));
                      }}
                      className={cn(
                        'text-left rounded-[22px] p-4 shadow-sm transition-all space-y-2.5',
                        isSel
                          ? 'bg-[#334DAF] text-[#F9FBFF]'
                          : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold">
                          H3-{cell.cellId.slice(-6)}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            cell.criticalCount > 0
                              ? 'bg-red-500/20 text-[var(--status-red)]'
                              : 'bg-black/10'
                          )}
                        >
                          {cell.activeIncidents} Active
                        </span>
                      </div>

                      <div className="text-xs font-medium truncate">
                        {cell.adminArea || `${cell.center[1].toFixed(2)}, ${cell.center[0].toFixed(2)}`}
                      </div>

                      <div className="flex items-center justify-between text-[11px] opacity-85">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          Res {cell.resolution}
                        </span>
                        <span>
                          Crit {cell.criticalCount} • High {cell.highCount}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* Selected Block Intelligence */}
          {selectedCell && (
            <BlockIntelligencePanel
              cell={selectedCell}
              cellIncidents={selectedCellIncidents}
              onReturnToGrid={() => setSelectedCell(null)}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              piiMaskingEnabled={Boolean(settings?.pii_masking_enabled)}
            />
          )}
        </div>

        {/* Right Control Room Geographical Panel */}
        {rightPanelOpen && (
          <aside className="lg:col-span-4 h-[540px] lg:h-[620px]">
            <GeoControlPanel
              stats={stats}
              regionalActivity={regionalActivity}
              incidents={filteredIncidents}
              filters={filters}
              onChangeFilters={setFilters}
              onFlyTo={flyToLocation}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              piiMaskingEnabled={Boolean(settings?.pii_masking_enabled)}
            />
          </aside>
        )}
      </div>

      {/* Incident Detail & Human Verification Drawer */}
      <IncidentReviewDrawer incident={selectedIncident} onClose={() => setSelectedIncident(null)} />
    </div>
  );
}
