"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { Box } from "@mui/material"

import Leaderboard from "../components/Leaderboard"
import SearchBar from "../components/SearchBar"
import type { PropertyData } from "../types/property"

const Map = dynamic(() => import("../components/Map"), {
  ssr: false
})

export default function Home() {
  const [data, setData] = useState<PropertyData>({
    owners: [],
    properties: {
      type: "FeatureCollection",
      features: []
    }
  })

  const [searchId, setSearchId] = useState(0)
  const [loading, setLoading] = useState(false)
  const [selectedOwner, setSelectedOwner] = useState("")

  async function search(county: string, city: string, zip: string) {
    setLoading(true)

    const params = new URLSearchParams({
        county,
        city,
        zip
    })

    try {
        const response = await fetch(`/api/properties?${params}`)

        if (response.ok) {
            setData(await response.json())
            setSelectedOwner("")
            setSearchId(id => id + 1)
        } else {
            alert("Search failed")
        }
    } finally {
        setLoading(false)
    }
}

  return (
    <main>
      <Map
        properties={data.properties}
        owners={data.owners}
        searchId={searchId}
        selectedOwner={selectedOwner}
        onCountyClick={county => search(county, "", "")}
      />

      <Leaderboard
        owners={data.owners}
        selectedOwner={selectedOwner}
        setSelectedOwner={setSelectedOwner}
      />

      <SearchBar onSearch={search} />

      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "#eeecda",
          padding: 2,
          borderRadius: "0 0 20px 20px",
          zIndex: 1000
        }}
      >
        <Image
          src="/logo.png"
          alt="Local Monopoly"
          width={200}
          height={65}
          style={{ objectFit: "contain" }}
        />

        {loading && <div>Loading properties...</div>}
      </Box>
    </main>
  )
}