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
                .eq("county", county)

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
                throw new Error(error.message)
            }

            properties.push(...data)

            if (data.length < 1000) {
                break
            }

            lastId = data[data.length - 1].id
        }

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
    ["property-leaderboard"],
    { revalidate: 86400 }
)

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)

        const county = searchParams.get("county")?.trim() || "Yamhill"
        const city = searchParams.get("city")?.trim() || ""
        const zip = searchParams.get("zip")?.trim() || ""

        const owners = await getLeaderboard(county, city, zip)

        const features: Feature[] = []

        let lastId = 0

        while (owners.length > 0) {
            let query = supabase
                .from("properties")
                .select("id, owner, acres, geometry")
                .eq("county", county)
                .in("owner", owners.map(owner => owner.owner))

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
                throw new Error(error.message)
            }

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

        return NextResponse.json({
            owners,
            properties: {
                type: "FeatureCollection",
                features
            }
        })

    } catch (error) {
        console.log(error)

        return NextResponse.json(
            { error: "Failed to load properties" },
            { status: 500 }
        )
    }
}