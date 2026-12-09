
"use client"

import { useState } from "react"
import { Box, Typography, TextField, Button } from "@mui/material"

export default function SearchBar({
    onSearch
}: {
    onSearch: (county: string, city: string, zip: string) => void
}) {
    const [county, setCounty] = useState("")
    const [city, setCity] = useState("")
    const [zip, setZip] = useState("")

    return (
        <Box
            sx={{
                position: "absolute",
                bottom: 0,
                width: "100%",
                backgroundColor: "#eeecda",
                padding: 2,
                display: "flex",
                alignItems: "center",
                gap: 2,
                zIndex: 1000
            }}
        >
            <Typography variant="h5">
                Search
            </Typography>

            <TextField
                label="ZIP Code"
                size="small"
                value={zip}
                onChange={e => setZip(e.target.value)}
            />

            <TextField
                label="City"
                size="small"
                value={city}
                onChange={e => setCity(e.target.value)}
            />

            <TextField
                label="County"
                size="small"
                value={county}
                onChange={e => setCounty(e.target.value)}
            />

            <Button
                variant="contained"
                sx={{ backgroundColor: "#315638" }}
                disabled={!county.trim() && !city.trim() && !zip.trim()}
                onClick={() => onSearch(county, city, zip)}
            >
                Search
            </Button>
        </Box>
    )
}
