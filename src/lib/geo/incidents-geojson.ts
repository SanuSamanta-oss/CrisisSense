import type { IncidentRecord } from '@/types/crisis';
import { isIncidentMappable } from './h3-grid';

export interface MapFilterState {
  priority: string;
  category: string;
  verificationStatus: string;
  language: string;
  resolutionStatus: 'all' | 'active' | 'resolved';
  timeRangeHours: number; // 0 = all time
  regionQuery: string;
}

export const DEFAULT_MAP_FILTERS: MapFilterState = {
  priority: 'all',
  category: 'all',
  verificationStatus: 'all',
  language: 'all',
  resolutionStatus: 'all',
  timeRangeHours: 0,
  regionQuery: '',
};

export function filterMapIncidents(incidents: IncidentRecord[], filters: MapFilterState): IncidentRecord[] {
  const now = Date.now();
  const q = filters.regionQuery.trim().toLowerCase();

  return incidents.filter((inc) => {
    if (filters.priority !== 'all' && inc.priority !== filters.priority) return false;
    if (filters.category !== 'all' && inc.incident_type !== filters.category) return false;
    if (filters.language !== 'all' && inc.language !== filters.language) return false;
    if (
      filters.verificationStatus !== 'all' &&
      inc.location.verification_status !== filters.verificationStatus
    ) {
      return false;
    }
    if (filters.resolutionStatus === 'active') {
      if (inc.resolution_status === 'resolved' || inc.resolution_status === 'rejected') return false;
    } else if (filters.resolutionStatus === 'resolved') {
      if (inc.resolution_status !== 'resolved') return false;
    }
    if (filters.timeRangeHours > 0) {
      const ageHrs = (now - new Date(inc.created_at).getTime()) / (1000 * 60 * 60);
      if (ageHrs > filters.timeRangeHours) return false;
    }
    if (q) {
      const locText = `${inc.location.normalized_text || ''} ${inc.location.raw_text || ''}`.toLowerCase();
      if (!locText.includes(q)) return false;
    }
    return true;
  });
}

export function mappableIncidentsToGeoJson(
  incidents: IncidentRecord[]
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const mappable = incidents.filter(isIncidentMappable);
  return {
    type: 'FeatureCollection',
    features: mappable.map((inc) => ({
      type: 'Feature',
      id: inc.id,
      properties: {
        id: inc.id,
        incident_code: inc.incident_code,
        priority: inc.priority,
        priority_score: inc.priority_score,
        incident_type: inc.incident_type,
        verification_status: inc.location.verification_status,
        source_channel: inc.source_channel,
        is_critical: inc.priority === 'critical' ? 1 : 0,
        is_high: inc.priority === 'high' ? 1 : 0,
        is_live_gps: inc.location.verification_status === 'device_gps' ? 1 : 0,
        report_count: inc.merged_report_ids.length || 1,
      },
      geometry: {
        type: 'Point',
        coordinates: [inc.location.longitude!, inc.location.latitude!],
      },
    })),
  };
}

export interface GeoPanelStats {
  totalMessages: number;
  criticalIncidents: number;
  highIncidents: number;
  verifiedLocations: number;
  unverifiedLocations: number;
  missingLocations: number;
  activeHotspots: number;
}

export function computeGeoPanelStats(incidents: IncidentRecord[], hotspotCount: number): GeoPanelStats {
  let totalMessages = 0;
  let criticalIncidents = 0;
  let highIncidents = 0;
  let verifiedLocations = 0;
  let unverifiedLocations = 0;
  let missingLocations = 0;

  for (const inc of incidents) {
    totalMessages += inc.merged_report_ids.length || 1;
    if (inc.priority === 'critical' && inc.resolution_status !== 'rejected') criticalIncidents++;
    if (inc.priority === 'high' && inc.resolution_status !== 'rejected') highIncidents++;
    if (inc.location.verification_status === 'operator_verified' || inc.location.verification_status === 'device_gps') {
      verifiedLocations++;
    } else if (inc.location.verification_status === 'missing') {
      missingLocations++;
    } else {
      unverifiedLocations++;
    }
  }

  return {
    totalMessages,
    criticalIncidents,
    highIncidents,
    verifiedLocations,
    unverifiedLocations,
    missingLocations,
    activeHotspots: hotspotCount,
  };
}

export interface RegionalActivityRow {
  regionName: string;
  messageCount: number;
  criticalCount: number;
  highCount: number;
  verifiedPercent: number;
  latestTimestamp: string;
  center: [number, number] | null; // [lng, lat]
}

export function computeRegionalActivity(incidents: IncidentRecord[]): RegionalActivityRow[] {
  const map = new Map<
    string,
    {
      messageCount: number;
      criticalCount: number;
      highCount: number;
      verifiedCount: number;
      totalIncidents: number;
      latestTimestamp: string;
      center: [number, number] | null;
    }
  >();

  for (const inc of incidents) {
    const regionName = inc.location.normalized_text || inc.location.raw_text || 'Unlocated / Missing';
    const existing = map.get(regionName) || {
      messageCount: 0,
      criticalCount: 0,
      highCount: 0,
      verifiedCount: 0,
      totalIncidents: 0,
      latestTimestamp: inc.created_at,
      center:
        isIncidentMappable(inc) && inc.location.longitude !== null && inc.location.latitude !== null
          ? [inc.location.longitude, inc.location.latitude]
          : null,
    };

    existing.messageCount += inc.merged_report_ids.length || 1;
    existing.totalIncidents += 1;
    if (inc.priority === 'critical') existing.criticalCount += 1;
    if (inc.priority === 'high') existing.highCount += 1;
    if (inc.location.verification_status === 'operator_verified' || inc.location.verification_status === 'device_gps') {
      existing.verifiedCount += 1;
    }
    if (inc.created_at > existing.latestTimestamp) {
      existing.latestTimestamp = inc.created_at;
    }
    if (!existing.center && isIncidentMappable(inc)) {
      existing.center = [inc.location.longitude!, inc.location.latitude!];
    }

    map.set(regionName, existing);
  }

  return Array.from(map.entries())
    .map(([regionName, v]) => ({
      regionName,
      messageCount: v.messageCount,
      criticalCount: v.criticalCount,
      highCount: v.highCount,
      verifiedPercent: v.totalIncidents > 0 ? Math.round((v.verifiedCount / v.totalIncidents) * 100) : 0,
      latestTimestamp: v.latestTimestamp,
      center: v.center,
    }))
    .sort((a, b) => {
      if (b.criticalCount !== a.criticalCount) return b.criticalCount - a.criticalCount;
      return b.messageCount - a.messageCount;
    });
}
