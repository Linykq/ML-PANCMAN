import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Chip, Grid, Stack, Typography } from "@mui/material";
import * as tf from "@tensorflow/tfjs";
import { useAtom } from "jotai";
import {
    gameRunningAtom,
    batchSizeAtom,
    imgSrcArrAtom,
    modelAtom,
    truncatedMobileNetAtom,
} from "../GlobalState";
import { base64ToTensor } from "../model";
import UncertaintyPanel from "./UncertaintyPanel";

const LABELS = ["up", "down", "left", "right"];
const SAMPLE_INTERVAL_MS = 600;
const MAX_LIVE_FRAMES = 3;
const MAX_LOWCONF_FRAMES = 20;

function confidenceLabel(confidence) {
    if (confidence == null || Number.isNaN(confidence)) return "n/a";
    return `${(confidence * 100).toFixed(1)}%`;
}

function isLowQuality(confidence, threshold) {
    return confidence != null && confidence < threshold;
}

export default function DataInspector({ webcamRef }) {
    const [imgSrcArr, setImgSrcArr] = useAtom(imgSrcArrAtom);
    const [model] = useAtom(modelAtom);
    const [truncatedMobileNet] = useAtom(truncatedMobileNetAtom);
    const [isRunning] = useAtom(gameRunningAtom);
    const [, setBatchSize] = useAtom(batchSizeAtom);

    const [liveFrames, setLiveFrames] = useState([]);
    const [lowConfFrames, setLowConfFrames] = useState([]);
    const [threshold, setThreshold] = useState(0.5);
    const predictingRef = useRef(false);

    useEffect(() => {
        if (!isRunning || !webcamRef?.current || !model || !truncatedMobileNet) {
            setLiveFrames([]);
            return;
        }

        let mounted = true;
        const intervalId = setInterval(async () => {
            if (!mounted || predictingRef.current) return;
            const shot = webcamRef.current?.getScreenshot?.();
            if (!shot) return;

            predictingRef.current = true;
            try {
                const img = await base64ToTensor(shot);
                const embeddings = truncatedMobileNet.predict(img);
                const probsTensor = model.predict(embeddings);
                const probs = Array.from(await probsTensor.data());
                const bestIdx = probs.indexOf(Math.max(...probs));

                tf.dispose([img, embeddings, probsTensor]);

                const frame = {
                    src: shot,
                    predicted: LABELS[bestIdx],
                    confidence: probs[bestIdx],
                    selectedLabel: LABELS[bestIdx],
                    ts: Date.now(),
                };
                setLiveFrames((prev) => [frame, ...prev].slice(0, MAX_LIVE_FRAMES));
                if (isLowQuality(frame.confidence, threshold)) {
                    setLowConfFrames((prev) => {
                        if (prev.length && prev[0].src === frame.src) return prev;
                        return [frame, ...prev].slice(0, MAX_LOWCONF_FRAMES);
                    });
                }
            } finally {
                predictingRef.current = false;
            }
        }, SAMPLE_INTERVAL_MS);

        return () => {
            mounted = false;
            clearInterval(intervalId);
        };
    }, [isRunning, model, truncatedMobileNet, webcamRef, threshold]);

    useEffect(() => {
        if (isRunning) {
            setLowConfFrames([]);
        }
    }, [isRunning]);

    useEffect(() => {
        setLowConfFrames((prev) => prev.filter((f) => f.confidence < threshold));
    }, [threshold]);

    const grouped = useMemo(() => {
        const base = { up: [], down: [], left: [], right: [] };
        imgSrcArr.forEach((s) => {
            if (base[s.label]) base[s.label].push(s);
        });
        return base;
    }, [imgSrcArr]);

    const handleLabelChange = (index, label) => {
        setLowConfFrames((prev) =>
            prev.map((frame, i) =>
                i === index ? { ...frame, selectedLabel: label } : frame
            )
        );
    };

    const handleAddSample = (index) => {
        setLowConfFrames((prev) => {
            const frame = prev[index];
            if (!frame) return prev;
            const label = frame.selectedLabel || frame.predicted;
            setImgSrcArr((prevImgs) => {
                const next = [...prevImgs, { src: frame.src, label }];
                setBatchSize(Math.floor(next.length * 0.4));
                return next;
            });
            return prev.filter((_, i) => i !== index);
        });
    };

    const handleDeleteSample = (index) => {
        setLowConfFrames((prev) => prev.filter((_, i) => i !== index));
    };

    return (
        <Grid container spacing={2}>
            <Grid item xs={12}>
                <Typography variant="h5">Live Predictions</Typography>
                <Typography variant="h6">Dataset size: {imgSrcArr.length}</Typography>
            </Grid>

            <Grid item xs={12}>
                {(!model || !truncatedMobileNet) && (
                    <Typography variant="body1">
                        Train the model to see live predictions and confidence scores.
                    </Typography>
                )}
            </Grid>

            <Grid item xs={12}>
                <Stack spacing={1}>
                    {liveFrames.length === 0 && (
                        <Typography variant="body1">Waiting...</Typography>
                    )}
                    {liveFrames.map((frame, idx) => (
                        <Box key={`${frame.ts}-${idx}`} display="flex" gap={1} alignItems="center">
                            <Box
                                component="img"
                                src={frame.src}
                                alt="frame"
                                sx={{ width: 64, height: 64, objectFit: "cover", borderRadius: 1 }}
                            />
                            <Box>
                                <Typography variant="body2">Prediction: {frame.predicted}</Typography>
                                <Stack direction="row" spacing={1}>
                                    <Chip
                                        label={confidenceLabel(frame.confidence)}
                                        size="small"
                                        color={isLowQuality(frame.confidence, threshold) ? "error" : "success"}
                                    />
                                </Stack>
                            </Box>
                        </Box>
                    ))}
                </Stack>
            </Grid>

            <Grid item xs={12}>
                <UncertaintyPanel
                    threshold={threshold}
                    onThresholdChange={setThreshold}
                    lowConfFrames={lowConfFrames}
                    isRunning={isRunning}
                    onLabelChange={handleLabelChange}
                    onAddSample={handleAddSample}
                    onDeleteSample={handleDeleteSample}
                />
            </Grid>

            <Grid item xs={12}>
                <Typography variant="h6">Dataset</Typography>
                <Grid container spacing={1}>
                    {LABELS.map((label) => {
                        const items = grouped[label] || [];
                        return (
                            <Grid item xs={12} sm={6} key={label}>
                                <Typography variant="subtitle2">
                                    {label} ({items.length})
                                </Typography>
                                <Box display="flex" flexWrap="wrap" gap={0.5}>
                                    {items.slice(-8).map((sample, idx) => (
                                        <Box
                                            key={`${label}-${idx}`}
                                            component="img"
                                            src={sample.src}
                                            alt={label}
                                            sx={{
                                                width: 48,
                                                height: 48,
                                                objectFit: "cover",
                                                borderRadius: 0.5,
                                            }}
                                        />
                                    ))}
                                    {items.length === 0 && (
                                        <Typography variant="caption">None</Typography>
                                    )}
                                </Box>
                            </Grid>
                        );
                    })}
                </Grid>
            </Grid>
        </Grid>
    );
}
