import { describe, expect, it } from 'vitest';
import {
  cellsToGeoJson,
  generateOperationalGridCells,
  getH3ResolutionForZoom,
  isIncidentMappable,
  validateCoordinates,
} from '@/lib/geo/h3-grid';
import {
  computeGeoPanelStats,
  computeRegionalActivity,
  DEFAULT_MAP_FILTERS,
  filterMapIncidents,
  mappableIncidentsToGeoJson,
} from '@/lib/geo/incidents-geojson';
import { getMapStyleForTheme } from '@/lib/geo/map-styles';
import type { IncidentRecord } from '@/types/crisis';

function makeIncident(overrides: Partial<IncidentRecord> = {}): IncidentRecord {
  return {
    id: 'inc-test-1',
    incident_code: 'CS-1001',
    report_id: 'REP-1001',
    original_message: 'Flooding in Salt Lake Sector 5',
    masked_message: 'Flooding in Salt Lake Sector 5',
    normalized_summary: 'Flooding in Salt Lake Sector 5',
    source_channel: 'web_intake',
    processing_status: 'ai_processed',
    processing_error: null,
    language: 'english',
    incident_type: 'flood',
    priority: 'critical',
    priority_score: 85,
    priority_explanation: 'Immediate flood danger',
    location: {
      raw_text: 'Salt Lake Sector 5',
      normalized_text: 'Salt Lake Sector V, Kolkata',
      latitude: 22.5735,
      longitude: 88.4331,
      verification_status: 'operator_verified',
    },
    people_affected: 10,
    people_trapped: 4,
    injuries: { reported: false, severity: 'unknown', evidence: [] },
    resources_needed: ['boats'],
    confidence: { overall: 0.9, language: 0.9, location: 0.9, people_count: 0.8, injuries: 0.7, urgency: 0.9 },
    reason: 'Flooding',
    evidence: ['Salt Lake Sector 5'],
    missing_information: [],
    suspicious: false,
    needs_human_verification: false,
    verification_status: 'operator_verified',
    resolution_status: 'open',
    rejection_reason: null,
    verified_by: 'Operator-01',
    verified_at: new Date().toISOString(),
    resolved_at: null,
    audit_passed: true,
    audit_flags: [],
    model_identifier: 'gemini-2.5-flash',
    prompt_version: 'v1.2.0',
    is_simulation: false,
    simulation_session_id: null,
    merged_report_ids: ['REP-1001'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('CrisisSense Geospatial Intelligence Engine', () => {
  it('validates WGS84 coordinates and rejects invalid or null-island coords', () => {
    expect(validateCoordinates(22.5726, 88.3639).valid).toBe(true);
    expect(validateCoordinates(null, 88.3639).valid).toBe(false);
    expect(validateCoordinates(95, 88.3639).valid).toBe(false);
    expect(validateCoordinates(22.5, 200).valid).toBe(false);
    expect(validateCoordinates(0, 0).valid).toBe(false);
  });

  it('excludes missing and unverified extracted locations from mappable pins', () => {
    const verified = makeIncident({ id: 'inc-v' });
    const deviceGps = makeIncident({
      id: 'inc-g',
      location: {
        raw_text: 'GPS',
        normalized_text: 'Live Device GPS',
        latitude: 22.58,
        longitude: 88.41,
        verification_status: 'device_gps',
      },
    });
    const extractedOnly = makeIncident({
      id: 'inc-e',
      location: {
        raw_text: 'Howrah',
        normalized_text: 'Howrah',
        latitude: 22.59,
        longitude: 88.31,
        verification_status: 'extracted',
      },
    });
    const missing = makeIncident({
      id: 'inc-m',
      location: {
        raw_text: null,
        normalized_text: null,
        latitude: null,
        longitude: null,
        verification_status: 'missing',
      },
    });

    expect(isIncidentMappable(verified)).toBe(true);
    expect(isIncidentMappable(deviceGps)).toBe(true);
    expect(isIncidentMappable(extractedOnly)).toBe(false);
    expect(isIncidentMappable(missing)).toBe(false);

    const geojson = mappableIncidentsToGeoJson([verified, deviceGps, extractedOnly, missing]);
    expect(geojson.features).toHaveLength(2);
  });

  it('scales H3 resolution dynamically with map zoom and generates valid polygon cells', () => {
    expect(getH3ResolutionForZoom(2)).toBe(1);
    expect(getH3ResolutionForZoom(5)).toBe(2);
    expect(getH3ResolutionForZoom(8)).toBe(4);
    expect(getH3ResolutionForZoom(14)).toBe(7);

    const inc = makeIncident();
    const cells = generateOperationalGridCells({ incidents: [inc], zoom: 8 });
    expect(cells.length).toBeGreaterThanOrEqual(1);
    expect(cells[0].activeIncidents).toBe(1);
    expect(cells[0].criticalCount).toBe(1);

    const fc = cellsToGeoJson(cells, cells[0].cellId);
    expect(fc.features[0].properties?.selected).toBe(true);
    expect(fc.features[0].geometry.coordinates[0].length).toBeGreaterThanOrEqual(6);
  });

  it('filters incidents and computes global and regional statistics accurately', () => {
    const flood = makeIncident({ id: 'inc-1', priority: 'critical', incident_type: 'flood' });
    const fire = makeIncident({
      id: 'inc-2',
      priority: 'high',
      incident_type: 'fire',
      location: {
        raw_text: null,
        normalized_text: null,
        latitude: null,
        longitude: null,
        verification_status: 'missing',
      },
    });

    const critOnly = filterMapIncidents([flood, fire], { ...DEFAULT_MAP_FILTERS, priority: 'critical' });
    expect(critOnly).toHaveLength(1);
    expect(critOnly[0].id).toBe('inc-1');

    const stats = computeGeoPanelStats([flood, fire], 1);
    expect(stats.criticalIncidents).toBe(1);
    expect(stats.highIncidents).toBe(1);
    expect(stats.verifiedLocations).toBe(1);
    expect(stats.missingLocations).toBe(1);

    const regions = computeRegionalActivity([flood, fire]);
    expect(regions[0].regionName).toBe('Salt Lake Sector V, Kolkata');
    expect(regions[1].regionName).toBe('Unlocated / Missing');
  });

  it('switches MapLibre basemap style cleanly between default, satellite (with roads), hybrid terrain, and 3D globe', () => {
    const darkStyle = getMapStyleForTheme('dark', true, 'default');
    const lightStyle = getMapStyleForTheme('light', true, 'default');
    const satelliteStyle = getMapStyleForTheme('light', true, 'satellite');
    const hybridStyle = getMapStyleForTheme('dark', true, 'hybrid_terrain');
    const globeStyle = getMapStyleForTheme('dark', true, 'satellite', true);

    const darkUrl = (darkStyle.sources.basemap as { tiles: string[] }).tiles[0];
    const lightUrl = (lightStyle.sources.basemap as { tiles: string[] }).tiles[0];
    const satUrl = (satelliteStyle.sources.basemap as { tiles: string[] }).tiles[0];

    expect(darkUrl).toContain('tile.openstreetmap.org');
    expect(lightUrl).toContain('tile.openstreetmap.org');
    expect(satUrl).toContain('World_Imagery');
    expect(satelliteStyle.layers.length).toBe(3); // imagery + roads + places
    expect(hybridStyle.layers.length).toBe(2); // topo + labels
    expect((globeStyle as unknown as { projection?: { type: string } }).projection?.type).toBe('globe');
    expect((darkStyle.layers[0] as unknown as { paint: Record<string, number> }).paint['raster-brightness-max']).toBeLessThan(0.5);
  });
});
