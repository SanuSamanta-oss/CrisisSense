export type GeoHierarchyLevel = 'world' | 'continent' | 'country' | 'state' | 'city';

export interface GeoRegionNode {
  id: string;
  name: string;
  level: GeoHierarchyLevel;
  parentId: string | null;
  center: [number, number]; // [lng, lat]
  zoom: number;
  bounds: [[number, number], [number, number]]; // [[west, south], [east, north]]
}

export const GEO_REGIONS: GeoRegionNode[] = [
  {
    id: 'world',
    name: 'World',
    level: 'world',
    parentId: null,
    center: [20, 18],
    zoom: 1.7,
    bounds: [[-170, -55], [175, 75]],
  },
  // Continents
  {
    id: 'asia',
    name: 'Asia',
    level: 'continent',
    parentId: 'world',
    center: [89, 28],
    zoom: 3.2,
    bounds: [[45, 0], [145, 55]],
  },
  {
    id: 'europe',
    name: 'Europe',
    level: 'continent',
    parentId: 'world',
    center: [15, 50],
    zoom: 3.6,
    bounds: [[-12, 35], [40, 70]],
  },
  {
    id: 'north-america',
    name: 'North America',
    level: 'continent',
    parentId: 'world',
    center: [-98, 39],
    zoom: 3.1,
    bounds: [[-165, 14], [-52, 70]],
  },
  // Countries
  {
    id: 'india',
    name: 'India',
    level: 'country',
    parentId: 'asia',
    center: [79.0, 22.5],
    zoom: 4.6,
    bounds: [[68.1, 6.7], [97.4, 35.5]],
  },
  {
    id: 'bangladesh',
    name: 'Bangladesh',
    level: 'country',
    parentId: 'asia',
    center: [90.35, 23.68],
    zoom: 6.3,
    bounds: [[88.0, 20.7], [92.7, 26.6]],
  },
  {
    id: 'usa',
    name: 'United States',
    level: 'country',
    parentId: 'north-america',
    center: [-96, 38],
    zoom: 3.8,
    bounds: [[-125, 24], [-66, 49]],
  },
  // States / Provinces
  {
    id: 'west-bengal',
    name: 'West Bengal',
    level: 'state',
    parentId: 'india',
    center: [87.85, 22.98],
    zoom: 7.2,
    bounds: [[85.8, 21.5], [89.9, 27.2]],
  },
  {
    id: 'maharashtra',
    name: 'Maharashtra',
    level: 'state',
    parentId: 'india',
    center: [75.7, 19.75],
    zoom: 6.4,
    bounds: [[72.6, 15.6], [80.9, 22.0]],
  },
  {
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    level: 'state',
    parentId: 'india',
    center: [77.21, 28.61],
    zoom: 10.2,
    bounds: [[76.8, 28.4], [77.5, 28.9]],
  },
  {
    id: 'assam',
    name: 'Assam',
    level: 'state',
    parentId: 'india',
    center: [92.93, 26.2],
    zoom: 7.0,
    bounds: [[89.7, 24.1], [96.0, 28.0]],
  },
  // Cities / Districts
  {
    id: 'kolkata',
    name: 'Kolkata',
    level: 'city',
    parentId: 'west-bengal',
    center: [88.3639, 22.5726],
    zoom: 11.5,
    bounds: [[88.24, 22.45], [88.49, 22.68]],
  },
  {
    id: 'howrah',
    name: 'Howrah',
    level: 'city',
    parentId: 'west-bengal',
    center: [88.31, 22.59],
    zoom: 12.0,
    bounds: [[88.22, 22.53], [88.38, 22.65]],
  },
  {
    id: 'sundarbans',
    name: 'Sundarbans (Gosaba)',
    level: 'city',
    parentId: 'west-bengal',
    center: [88.8079, 22.1652],
    zoom: 10.8,
    bounds: [[88.55, 21.85], [89.05, 22.35]],
  },
  {
    id: 'digha',
    name: 'Digha Coastal Zone',
    level: 'city',
    parentId: 'west-bengal',
    center: [87.5074, 21.6266],
    zoom: 12.0,
    bounds: [[87.42, 21.58], [87.60, 21.68]],
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    level: 'city',
    parentId: 'maharashtra',
    center: [72.8777, 19.076],
    zoom: 11.4,
    bounds: [[72.77, 18.89], [72.99, 19.27]],
  },
  {
    id: 'guwahati',
    name: 'Guwahati',
    level: 'city',
    parentId: 'assam',
    center: [91.7362, 26.1445],
    zoom: 11.8,
    bounds: [[91.62, 26.08], [91.85, 26.22]],
  },
];

export function getRegionBreadcrumbs(regionId: string): GeoRegionNode[] {
  const chain: GeoRegionNode[] = [];
  let current = GEO_REGIONS.find((r) => r.id === regionId) || GEO_REGIONS[0];
  while (current) {
    chain.unshift(current);
    current = current.parentId ? GEO_REGIONS.find((r) => r.id === current!.parentId)! : (undefined as never);
  }
  return chain;
}

export function getChildRegions(regionId: string): GeoRegionNode[] {
  return GEO_REGIONS.filter((r) => r.parentId === regionId);
}

export function searchRegions(query: string): GeoRegionNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return GEO_REGIONS.slice(0, 8);
  return GEO_REGIONS.filter(
    (r) => r.name.toLowerCase().includes(q) || r.level.toLowerCase().includes(q)
  );
}
