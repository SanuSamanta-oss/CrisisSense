import { cellToBoundary, cellToLatLng, latLngToCell, polygonToCells } from 'h3-js';
import type { IncidentCategory, IncidentRecord } from '@/types/crisis';

export interface ValidatedCoords {
  valid: boolean;
  latitude: number | null;
  longitude: number | null;
  reason?: string;
}

export function validateCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined
): ValidatedCoords {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return { valid: false, latitude: null, longitude: null, reason: 'Coordinates missing' };
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { valid: false, latitude: null, longitude: null, reason: 'Coordinates must be finite numbers' };
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { valid: false, latitude: null, longitude: null, reason: 'Coordinates out of WGS84 bounds' };
  }
  if (lat === 0 && lng === 0) {
    return { valid: false, latitude: null, longitude: null, reason: 'Null Island (0, 0) rejected' };
  }
  return { valid: true, latitude: lat, longitude: lng };
}

export function getH3ResolutionForZoom(zoom: number): number {
  if (zoom < 3.5) return 1;
  if (zoom < 5.5) return 2;
  if (zoom < 7.5) return 3;
  if (zoom < 9.5) return 4;
  if (zoom < 11.5) return 5;
  if (zoom < 13.5) return 6;
  return 7;
}

export interface OperationalGridCell {
  cellId: string;
  resolution: number;
  center: [number, number]; // [lng, lat]
  boundary: Array<[number, number]>; // GeoJSON [lng, lat][]
  totalMessages: number;
  activeIncidents: number;
  criticalCount: number;
  highCount: number;
  verifiedCount: number;
  unverifiedCount: number;
  latestActivity: string | null;
  adminArea: string | null;
  categoryDistribution: Record<string, number>;
  incidentIds: string[];
}

export function isIncidentMappable(inc: IncidentRecord): boolean {
  const status = inc.location.verification_status;
  if (status !== 'operator_verified' && status !== 'device_gps') return false;
  return validateCoordinates(inc.location.latitude, inc.location.longitude).valid;
}

export function generateOperationalGridCells(params: {
  incidents: IncidentRecord[];
  zoom: number;
  bounds?: { west: number; south: number; east: number; north: number } | null;
  maxViewportCells?: number;
}): OperationalGridCell[] {
  const res = getH3ResolutionForZoom(params.zoom);
  const cellMap = new Map<string, OperationalGridCell>();

  const ensureCell = (cellId: string): OperationalGridCell => {
    const existing = cellMap.get(cellId);
    if (existing) return existing;
    const [centerLat, centerLng] = cellToLatLng(cellId);
    const boundaryLatLng = cellToBoundary(cellId);
    const ring: Array<[number, number]> = boundaryLatLng.map(([lat, lng]) => [lng, lat]);
    if (ring.length > 0) ring.push(ring[0]);

    const created: OperationalGridCell = {
      cellId,
      resolution: res,
      center: [centerLng, centerLat],
      boundary: ring,
      totalMessages: 0,
      activeIncidents: 0,
      criticalCount: 0,
      highCount: 0,
      verifiedCount: 0,
      unverifiedCount: 0,
      latestActivity: null,
      adminArea: null,
      categoryDistribution: {},
      incidentIds: [],
    };
    cellMap.set(cellId, created);
    return created;
  };

  // 1. Index all mappable incidents into their exact H3 cell
  for (const inc of params.incidents) {
    if (!isIncidentMappable(inc)) continue;
    const lat = inc.location.latitude!;
    const lng = inc.location.longitude!;
    const cellId = latLngToCell(lat, lng, res);
    const cell = ensureCell(cellId);

    cell.totalMessages += inc.merged_report_ids.length || 1;
    if (inc.resolution_status !== 'resolved' && inc.resolution_status !== 'rejected') {
      cell.activeIncidents += 1;
    }
    if (inc.priority === 'critical') cell.criticalCount += 1;
    if (inc.priority === 'high') cell.highCount += 1;
    if (inc.location.verification_status === 'operator_verified' || inc.location.verification_status === 'device_gps') {
      cell.verifiedCount += 1;
    } else {
      cell.unverifiedCount += 1;
    }
    if (!cell.latestActivity || inc.created_at > cell.latestActivity) {
      cell.latestActivity = inc.created_at;
    }
    if (!cell.adminArea && (inc.location.normalized_text || inc.location.raw_text)) {
      cell.adminArea = inc.location.normalized_text || inc.location.raw_text;
    }
    const cat: IncidentCategory = inc.incident_type;
    cell.categoryDistribution[cat] = (cell.categoryDistribution[cat] || 0) + 1;
    cell.incidentIds.push(inc.id);
  }

  // 2. Also populate visible viewport H3 grid cells when zoomed into a bounded region (capped for performance)
  if (params.bounds && params.zoom >= 3) {
    const { west, south, east, north } = params.bounds;
    const clampedSouth = Math.max(-80, south);
    const clampedNorth = Math.min(80, north);
    const spanLng = Math.abs(east - west);
    if (spanLng > 0 && spanLng < 120 && clampedNorth > clampedSouth) {
      try {
        const poly = [
          [
            [clampedSouth, west],
            [clampedNorth, west],
            [clampedNorth, east],
            [clampedSouth, east],
            [clampedSouth, west],
          ],
        ];
        const cells = polygonToCells(poly, res);
        const cap = params.maxViewportCells ?? 48;
        for (let i = 0; i < Math.min(cells.length, cap); i++) {
          ensureCell(cells[i]);
        }
      } catch {
        // Ignore viewport polygon edge cases near antimeridian
      }
    }
  }

  return Array.from(cellMap.values()).sort((a, b) => {
    if (b.criticalCount !== a.criticalCount) return b.criticalCount - a.criticalCount;
    return b.activeIncidents - a.activeIncidents;
  });
}

export function cellsToGeoJson(
  cells: OperationalGridCell[],
  selectedCellId: string | null
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  return {
    type: 'FeatureCollection',
    features: cells.map((c) => ({
      type: 'Feature',
      id: c.cellId,
      properties: {
        cellId: c.cellId,
        resolution: c.resolution,
        totalMessages: c.totalMessages,
        activeIncidents: c.activeIncidents,
        criticalCount: c.criticalCount,
        highCount: c.highCount,
        selected: c.cellId === selectedCellId,
        label:
          c.activeIncidents > 0
            ? `${c.activeIncidents} active${c.criticalCount > 0 ? ` (${c.criticalCount} crit)` : ''}`
            : `H3-${c.cellId.slice(-5)}`,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [c.boundary],
      },
    })),
  };
}
