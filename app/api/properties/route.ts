
import { NextResponse } from "next/server"
import { supabase } from "../../../lib/supabase"
import { unstable_cache } from "next/cache"

import type { Property, Owner } from "../../../types/property"
import type { Feature, Geometry as GeoJSONGeometry } from "geojson"

const colors = [
    "#e53935",
    "#1e88e5",
    "#43a047",
    "#fb8c00",
    "#8e24aa",
    "#00acc1",
    "#fdd835",
    "#6d4c41",
    "#d81b60",
    "#3949ab"
]

const getLeaderboard = unstable_cache(
    async (county: string, city: string, zip: string) => {
        const properties: Property[] = []

        let lastId = 0

        while (true) {
            let query = supabase
                .from("properties")
                .select("id, owner, acres")

            if (county) {
                query = query.ilike("county", county)
            }

            if (city) {
                query = query.ilike("city", city)
            }

            if (zip) {
                query = query.eq("zip", zip)
            }

            const { data, error } = await query
                .gt("id", lastId)
                .order("id")
                .limit(1000)

            if (error) {
                console.error("Leaderboard query failed:", error)
                throw new Error(error.message)
            }

            console.log("Leaderboard batch:", {
                lastId,
                rows: data.length
            })

            properties.push(...data)

            if (data.length < 1000) {
                break
            }

            lastId = data[data.length - 1].id
        }

        console.log("Total matching properties:", properties.length)

        const totals: Record<string, {
            acres: number
            count: number
        }> = Object.create(null)

        for (const property of properties) {
            if (!property.owner?.trim()) {
                continue
            }

            const owner = property.owner

            if (!totals[owner]) {
                totals[owner] = {
                    acres: 0,
                    count: 0
                }
            }

            totals[owner].acres += Number(property.acres)
            totals[owner].count += 1
        }

        const owners: Owner[] = Object.entries(totals)
            .map(([owner, total]) => ({
                owner,
                acres: total.acres,
                property_count: total.count
            }))
            .sort((a, b) => b.acres - a.acres)
            .slice(0, 10)
            .map((owner, index) => ({
                ...owner,
                color: colors[index]
            }))

        return owners
    },
    ["property-leaderboard-v2"],
    { revalidate: 86400 }
)

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)

        const county = searchParams.get("county")?.trim() || ""
        const city = searchParams.get("city")?.trim() || ""
        const zip = searchParams.get("zip")?.trim() || ""

        console.log("Search parameters:", { county, city, zip })

        if (!county && !city && !zip) {
            return NextResponse.json(
                { error: "Enter a county, city or ZIP code" },
                { status: 400 }
            )
        }

        const owners = await getLeaderboard(county, city, zip)

        const features: Feature[] = []

        let lastId = 0

        while (owners.length > 0) {
            let query = supabase
                .from("properties")
                .select("id, owner, acres, geometry")
                .in("owner", owners.map(owner => owner.owner))

            if (county) {
                query = query.ilike("county", county)
            }

            if (city) {
                query = query.ilike("city", city)
            }

            if (zip) {
                query = query.eq("zip", zip)
            }

            const { data, error } = await query
                .gt("id", lastId)
                .order("id")
                .limit(1000)

            if (error) {
                console.error("Geometry query failed:", error)
                throw new Error(error.message)
            }

            console.log("Geometry batch:", {
                lastId,
                rows: data.length
            })

            for (const property of data) {
                if (!property.geometry) {
                    continue
                }

                const geometry = property.geometry as GeoJSONGeometry

                features.push({
                    type: "Feature",
                    geometry,
                    properties: {
                        owner: property.owner,
                        acres: property.acres
                    }
                })
            }

            if (data.length < 1000) {
                break
            }

            lastId = data[data.length - 1].id
        }

        console.log("Final results:", {
            county,
            city,
            zip,
            owners: owners.length,
            features: features.length
        })

        return NextResponse.json({
            owners,
            properties: {
                type: "FeatureCollection",
                features
            }
        })

    } catch (error) {
        console.error("Property API failed:", error)

        return NextResponse.json(
            { error: "Failed to load properties" },
            { status: 500 }
        )
    }
}
