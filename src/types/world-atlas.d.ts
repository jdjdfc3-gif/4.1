declare module 'world-atlas/countries-50m.json' {
  import type { Topology, GeometryCollection } from 'topojson-specification';

  const countries: Topology<{
    countries: GeometryCollection<{ name: string }>;
    land: GeometryCollection;
  }>;

  export default countries;
}

declare module 'topojson-specification' {
  export interface Topology<T = Record<string, unknown>> {
    type: 'Topology';
    objects: T;
    arcs: number[][][];
    transform?: {
      scale: [number, number];
      translate: [number, number];
    };
  }
  export interface GeometryCollection<P = Record<string, unknown>> {
    type: 'GeometryCollection';
    geometries: Array<{
      type: string;
      id?: string | number;
      properties?: P;
      arcs?: unknown;
    }>;
  }
}
