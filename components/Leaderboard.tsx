import { Box, Typography } from "@mui/material"
import type { Owner } from "../types/property"

export default function Leaderboard({
    owners,
    selectedOwner,
    setSelectedOwner
}: {
    owners: Owner[]
    selectedOwner: string
    setSelectedOwner: (owner: string) => void
}) {
    return (
        <Box
            sx={{
                position: "absolute",
                top: 20,
                left: 20,
                width: 250,
                maxHeight: "75vh",
                overflow: "auto",
                zIndex: 1000,
                color: "white"
            }}
        >
            <Typography
                variant="h5"
                sx={{
                    backgroundColor: "#333",
                    padding: 2,
                    textAlign: "center"
                }}
            >
                Leaderboard
            </Typography>

            {owners.length === 0 && (
                <Box sx={{ backgroundColor: "#333", padding: 2 }}>
                    Select an area
                </Box>
            )}

            {owners.map((owner, index) => (
                <Box
                    key={owner.owner}
                    onClick={() => {
                        if (selectedOwner === owner.owner) {
                            setSelectedOwner("")
                        } else {
                            setSelectedOwner(owner.owner)
                        }
                    }}
                    sx={{
                        backgroundColor: "#333",
                        borderLeft: `8px solid ${owner.color}`,
                        borderRadius: 2,
                        padding: 2,
                        marginTop: 1,
                        cursor: "pointer",
                        opacity:
                            selectedOwner === "" ||
                            selectedOwner === owner.owner
                                ? 1
                                : 0.5
                    }}
                >
                    <Typography>
                        {index + 1}. {owner.owner}
                    </Typography>

                    <Typography variant="body2">
                        {Math.round(owner.acres).toLocaleString()} acres
                    </Typography>
                </Box>
            ))}
        </Box>
    )
}