import type { FeatureCollection } from "geojson";

export type Property = {
    id: number;
    owner: string | null;
    acres: number;
};

export type Owner = {
    owner: string;
    acres: number;
    property_count: number;
    color: string;
};

export type PropertyData = {
    owners: Owner[];
    properties: FeatureCollection;
};