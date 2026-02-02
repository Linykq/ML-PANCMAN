// Improvement for guideline 10
import React from "react";
import {
    Box,
    Button,
    MenuItem,
    Select,
    Slider,
    Stack,
    Typography,
} from "@mui/material";

const LABELS = ["up", "down", "left", "right"];

function confidenceLabel(confidence) {
    if (confidence == null || Number.isNaN(confidence)) return "n/a";
    return `${(confidence * 100).toFixed(1)}%`;
}

export default function UncertaintyPanel({
    threshold,
    onThresholdChange,
    lowConfFrames,
    isRunning,
    onLabelChange,
    onAddSample,
    onDeleteSample,
}) {
    const handleSliderChange = (_, value) => {
        const next = Array.isArray(value) ? value[0] : value;
        onThresholdChange(next);
    };

    return (
        <Box>
            <Typography variant="h6">Uncertainty Handling</Typography>
            <Typography variant="body1">
                Threshold: {(threshold * 100).toFixed(0)}%
            </Typography>
            <Slider
                value={threshold}
                min={0.3}
                max={0.9}
                step={0.01}
                onChange={handleSliderChange}
            />
            <Typography variant="body1">
                Low-confidence frames saved: {lowConfFrames.length}
            </Typography>

            {!isRunning && lowConfFrames.length > 0 && (
                <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle1">Review low-confidence frames</Typography>
                    <Stack spacing={1} sx={{ mt: 1 }}>
                        {lowConfFrames.map((frame, idx) => (
                            <Box key={`${frame.ts}-${idx}`} display="flex" gap={1} alignItems="center">
                                <Box
                                    component="img"
                                    src={frame.src}
                                    alt="low-conf"
                                    sx={{ width: 64, height: 64, objectFit: "cover", borderRadius: 1 }}
                                />
                                <Box flex={1}>
                                    <Typography variant="body2">
                                        Pred: {frame.predicted} · {confidenceLabel(frame.confidence)}
                                    </Typography>
                                    <Select
                                        size="small"
                                        value={frame.selectedLabel}
                                        onChange={(e) => onLabelChange(idx, e.target.value)}
                                    >
                                        {LABELS.map((label) => (
                                            <MenuItem key={label} value={label}>
                                                {label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                    <Button size="small" sx={{ ml: 1 }} onClick={() => onAddSample(idx)}>
                                        Add
                                    </Button>
                                    <Button
                                        size="small"
                                        color="error"
                                        sx={{ ml: 1 }}
                                        onClick={() => onDeleteSample(idx)}
                                    >
                                        Delete
                                    </Button>
                                </Box>
                            </Box>
                        ))}
                    </Stack>
                </Box>
            )}
        </Box>
    );
}
