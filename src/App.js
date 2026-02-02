import React from "react";
import PacMan from "./components/PacMan";
import MLTrain from "./components/MLTrain";
import DataCollection from "./components/DataCollection";
import DataInspector from "./components/DataInspector";
import {
    Box,
    CssBaseline,
    AppBar,
    Toolbar,
    Typography,
    Container,
    Grid,
    Paper,
} from "@mui/material";

export default function App() {
    const webcamRef = React.useRef(null);

    return (
        <Box sx={{ display: "flex" }}>
            <CssBaseline />
            <AppBar position="absolute">
                <Toolbar
                    sx={{
                        pl: "24px", // left padding
                    }}
                >
                    <Typography component="h1" variant="h3" color="inherit" noWrap>
                        Control PAC MAN via the camera!
                    </Typography>
                </Toolbar>
            </AppBar>

            <Box
                component="main"
                sx={{
                    backgroundColor: (theme) => theme.palette.grey[800],
                    flexGrow: 1,
                    height: "100vh",
                    width: "100vw",
                    overflow: "auto",
                }}
            >
                <Toolbar />
                <Container sx={{ paddingTop: 3 }}>
                    <Grid container spacing={3}>
                        {/* Top row: Data collection + Training */}
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2, display: "flex", flexDirection: "column", height: "100%" }}>
                                <DataCollection webcamRef={webcamRef} />
                            </Paper>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2, display: "flex", flexDirection: "column", height: "100%" }}>
                                <MLTrain webcamRef={webcamRef} />
                            </Paper>
                        </Grid>

                        {/* Bottom row: Game + Visualization */}
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2, display: "flex", flexDirection: "column" }}>
                                <PacMan />
                            </Paper>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2, display: "flex", flexDirection: "column" }}>
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <DataInspector webcamRef={webcamRef} />
                                </React.Suspense>
                            </Paper>
                        </Grid>
                    </Grid>
                </Container>
            </Box>
        </Box>
    );
}
