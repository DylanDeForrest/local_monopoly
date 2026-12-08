"use client"

import { MapContainer, GeoJSON, useMap } from "react-leaflet"
import { useEffect, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet"
import "maplibre-gl/dist/maplibre-gl.css"
import { setWorkerUrl } from "maplibre-gl"
import type { FeatureCollection } from "geojson"
import type { Owner } from "../types/property"

function ZoomToProperties({ properties }: {
    properties: FeatureCollection
}) {
    const map = useMap()

    useEffect(() => {
        if (properties.features.length > 0) {
            const bounds = L.geoJSON(properties).getBounds()
            map.fitBounds(bounds)
        }
    }, [properties, map])

    return null
}

function BaseMap() {
    const map = useMap()

    useEffect(() => {
        setWorkerUrl(
            new URL(
                "maplibre-gl/dist/maplibre-gl-worker.mjs",
                import.meta.url
            ).toString()
        )

        const layer = maplibreGL({
            style: "https://tiles.openfreemap.org/styles/bright"
        })

        layer.addTo(map)

        return () => {
            layer.remove()
        }
    }, [map])

    return null
}

export default function Map({
    properties,
    owners,
    searchId,
    selectedOwner,
    onCountyClick
}: {
    properties: FeatureCollection
    owners: Owner[]
    searchId: number
    selectedOwner: string
    onCountyClick: (county: string) => void
}) {
    const [counties, setCounties] = useState<FeatureCollection | null>(null)

    useEffect(() => {
        fetch("/oregon-counties.geojson")
            .then(res => res.json())
            .then(data => setCounties(data))
    }, [])

    return (
        <MapContainer
            center={[44.0, -120.5]}
            zoom={7}
            style={{
                height: "100vh",
                width: "100%"
            }}
        >
            <BaseMap />

            {counties && (
                <GeoJSON
                    data={counties}
                    style={{
                        color: "#555",
                        weight: 1,
                        fillOpacity: 0.05
                    }}
                    onEachFeature={(feature, layer) => {
                        const county = feature.properties.county

                        layer.bindTooltip(county)

                        layer.on("click", () => {
                            onCountyClick(county)
                        })
                    }}
                />
            )}

            <GeoJSON
                key={searchId}
                data={properties}
                style={feature => {
                    const owner = owners.find(
                        o => o.owner === feature?.properties?.owner
                    )

                    const visible =
                        selectedOwner === "" ||
                        selectedOwner === owner?.owner

                    return {
                        color: owner?.color || "gray",
                        fillOpacity: visible ? 0.6 : 0.03,
                        opacity: visible ? 1 : 0.1,
                        weight: 1
                    }
                }}
                onEachFeature={(feature, layer) => {
                    const popup = document.createElement("div")

                    popup.textContent =
                        `${feature.properties.owner} — ${Math.round(feature.properties.acres)} acres`

                    layer.bindPopup(popup)
                }}
            />

            <ZoomToProperties properties={properties} />
        </MapContainer>
    )
}