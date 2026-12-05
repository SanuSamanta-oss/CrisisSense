import type { StyleSpecification } from 'maplibre-gl';

export type MapBasemapMode = 'default' | 'satellite' | 'hybrid_terrain';

export function getMapStyleForTheme(
  theme: 'dark' | 'light',
  showLabels = true,
  basemapMode: MapBasemapMode = 'default',
  is3dGlobe = false
): StyleSpecification {
  const projectionBlock = is3dGlobe ? { projection: { type: 'globe' as const } } : {};

  if (basemapMode === 'satellite') {
    const satTiles =
      process.env.NEXT_PUBLIC_MAP_TILE_URL_SATELLITE ||
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    const refRoads =
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}';
    const refPlaces =
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

    return {
      version: 8,
      ...projectionBlock,
      sources: {
        basemap: {
          type: 'raster',
          tiles: [satTiles],
          tileSize: 256,
          attribution: 'Esri, Maxar, Earthstar Geographics',
        },
        satRoads: {
          type: 'raster',
          tiles: [refRoads],
          tileSize: 256,
        },
        satPlaces: {
          type: 'raster',
          tiles: [refPlaces],
          tileSize: 256,
        },
      },
      layers: [
        {
          id: 'basemap-layer',
          type: 'raster',
          source: 'basemap',
          paint: {
            'raster-fade-duration': 200,
            'raster-brightness-max': theme === 'dark' ? 0.88 : 1,
          },
        },
        {
          id: 'satellite-roads-layer',
          type: 'raster',
          source: 'satRoads',
          paint: { 'raster-opacity': 0.9 },
        },
        ...(showLabels
          ? [
              {
                id: 'satellite-places-layer',
                type: 'raster' as const,
                source: 'satPlaces',
                paint: { 'raster-opacity': 0.95 },
              },
            ]
          : []),
      ],
    };
  }

  if (basemapMode === 'hybrid_terrain') {
    const topoTiles =
      process.env.NEXT_PUBLIC_MAP_TILE_URL_TERRAIN ||
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';
    const refPlaces =
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

    return {
      version: 8,
      ...projectionBlock,
      sources: {
        basemap: {
          type: 'raster',
          tiles: [topoTiles],
          tileSize: 256,
          attribution: 'Esri, OpenStreetMap contributors',
        },
        hybridLabels: {
          type: 'raster',
          tiles: [refPlaces],
          tileSize: 256,
        },
      },
      layers: [
        {
          id: 'basemap-layer',
          type: 'raster',
          source: 'basemap',
          paint:
            theme === 'dark'
              ? {
                  'raster-fade-duration': 200,
                  'raster-brightness-max': 0.48,
                  'raster-saturation': -0.45,
                  'raster-contrast': 0.22,
                  'raster-hue-rotate': 195,
                }
              : {
                  'raster-fade-duration': 200,
                  'raster-saturation': -0.05,
                },
        },
        ...(showLabels
          ? [
              {
                id: 'hybrid-labels-layer',
                type: 'raster' as const,
                source: 'hybridLabels',
                paint: { 'raster-opacity': 0.75 },
              },
            ]
          : []),
      ],
    };
  }

  const lightTiles =
    process.env.NEXT_PUBLIC_MAP_TILE_URL_LIGHT ||
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  const darkTiles =
    process.env.NEXT_PUBLIC_MAP_TILE_URL_DARK ||
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  const tileUrl = theme === 'dark' ? darkTiles : lightTiles;

  return {
    version: 8,
    ...projectionBlock,
    sources: {
      basemap: {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        attribution: 'OpenStreetMap contributors',
      },
    },
    layers: [
      {
        id: 'basemap-layer',
        type: 'raster',
        source: 'basemap',
        paint:
          theme === 'dark'
            ? {
                'raster-fade-duration': 200,
                'raster-brightness-min': 0.05,
                'raster-brightness-max': 0.42,
                'raster-saturation': -0.55,
                'raster-contrast': 0.25,
                'raster-hue-rotate': 195,
              }
            : {
                'raster-fade-duration': 200,
                'raster-saturation': showLabels ? -0.18 : -0.25,
                'raster-brightness-min': 0.06,
                'raster-contrast': -0.05,
              },
      },
    ],
  };
}
