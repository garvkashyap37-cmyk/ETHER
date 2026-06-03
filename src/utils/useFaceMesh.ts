"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  FaceLandmarker,
  FilesetResolver,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";

interface FaceMeshOutput {
  blinkRate: number;
  postureQuality: number;
  fatigueLevel: number;
  faceDetected: boolean;
  isLoaded: boolean;
}

const WASP_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const BLINK_THRESHOLD = 0.22;
const PROCESS_INTERVAL = 200;
const NORMAL_BLINK_LOW = 10;
const NORMAL_BLINK_HIGH = 18;

const LEFT_EYE_INDICES = {
  outer: 33,
  inner: 133,
  upper1: 159,
  lower1: 145,
  upper2: 158,
  lower2: 153,
} as const;

const RIGHT_EYE_INDICES = {
  outer: 362,
  inner: 263,
  upper1: 386,
  lower1: 374,
  upper2: 385,
  lower2: 380,
} as const;

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

type EyeIndices = {
  readonly outer: number;
  readonly inner: number;
  readonly upper1: number;
  readonly lower1: number;
  readonly upper2: number;
  readonly lower2: number;
};

function ear(
  lm: NormalizedLandmark[],
  idx: EyeIndices
): number {
  const v1 = dist(lm[idx.upper1], lm[idx.lower1]);
  const v2 = dist(lm[idx.upper2], lm[idx.lower2]);
  const h = dist(lm[idx.outer], lm[idx.inner]);
  return (v1 + v2) / (2 * h);
}

function movingAverage(
  prev: number,
  sample: number,
  alpha: number
): number {
  return prev + alpha * (sample - prev);
}

export function useFaceMesh(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean
): FaceMeshOutput {
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const frameIdRef = useRef(0);
  const lastProcessRef = useRef(0);
  const blinkStateRef = useRef(false);

  const earLeftRef = useRef(0.3);
  const earRightRef = useRef(0.3);

  const blinkTimestampsRef = useRef<number[]>([]);
  const postureRef = useRef(90);
  const fatigueRef = useRef(3);
  const sessionStartRef = useRef(0);
  const faceDetectedRef = useRef(false);
  const loadedRef = useRef(false);

  const [output, setOutput] = useState<FaceMeshOutput>({
    blinkRate: 14,
    postureQuality: 92,
    fatigueLevel: 3,
    faceDetected: false,
    isLoaded: false,
  });

  const initLandmarker = useCallback(async () => {
    if (landmarkerRef.current || loadedRef.current) return;
    try {
      const vision = await FilesetResolver.forVisionTasks(WASP_CDN);
      landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      loadedRef.current = true;
      setOutput((prev) => ({ ...prev, isLoaded: true }));
    } catch {
      loadedRef.current = false;
    }
  }, []);

  const processFrame = useCallback(
    (video: HTMLVideoElement, timestamp: number) => {
      const lm = landmarkerRef.current;
      if (!lm || video.readyState < 2) return;

      const result = lm.detectForVideo(video, timestamp);
      const faces = result.faceLandmarks;

      if (faces.length > 0 && faces[0].length >= 468) {
        faceDetectedRef.current = true;
        const landmarks = faces[0];

        const earL = ear(landmarks, LEFT_EYE_INDICES);
        const earR = ear(landmarks, RIGHT_EYE_INDICES);
        const avgEAR = (earL + earR) / 2;

        earLeftRef.current = movingAverage(earLeftRef.current, earL, 0.3);
        earRightRef.current = movingAverage(earRightRef.current, earR, 0.3);

        if (avgEAR < BLINK_THRESHOLD && !blinkStateRef.current) {
          blinkStateRef.current = true;
        } else if (avgEAR >= BLINK_THRESHOLD && blinkStateRef.current) {
          blinkStateRef.current = false;
          const now = Date.now();
          blinkTimestampsRef.current.push(now);
          const oneMin = 60000;
          blinkTimestampsRef.current = blinkTimestampsRef.current.filter(
            (t) => now - t < oneMin
          );
        }

        const nose = landmarks[1];
        const leftEye = landmarks[LEFT_EYE_INDICES.outer];
        const rightEye = landmarks[RIGHT_EYE_INDICES.outer];
        const faceCenter = landmarks[10];

        const eyeDist = dist(leftEye, rightEye);
        const normalizedSize = Math.min(eyeDist / 0.12, 1);
        const distanceFromScreen = Math.max(0, 1 - normalizedSize);

        const headAngle =
          Math.atan2(
            rightEye.y - leftEye.y,
            rightEye.x - leftEye.x
          ) *
          (180 / Math.PI);
        const headTilt = Math.abs(headAngle);

        const noseOffset = nose.x - faceCenter.x;

        let posture = 100;
        posture -= Math.min(headTilt * 2, 20);
        posture -= Math.min(Math.abs(noseOffset) * 150, 15);
        if (nose.y > 0.55) {
          posture -= (nose.y - 0.55) * 80;
        }
        posture = Math.max(40, Math.min(100, posture));
        postureRef.current = movingAverage(postureRef.current, posture, 0.15);

        const sessionMins =
          (Date.now() - sessionStartRef.current) / 60000;
        const blinkCount = blinkTimestampsRef.current.length;
        const currentRate = Math.min(blinkCount, 30);

        let fatigue =
          1.5 +
          sessionMins * 0.08 +
          Math.max(
            0,
            (NORMAL_BLINK_LOW - currentRate) * 0.25
          ) +
          Math.max(0, (currentRate - NORMAL_BLINK_HIGH) * 0.15) +
          distanceFromScreen * 2;

        fatigue = Math.max(1, Math.min(10, fatigue));
        fatigueRef.current = movingAverage(fatigueRef.current, fatigue, 0.1);
      } else {
        faceDetectedRef.current = false;
        postureRef.current = movingAverage(postureRef.current, 70, 0.05);
        fatigueRef.current = movingAverage(fatigueRef.current, 5, 0.05);
      }
    },
    []
  );

  const tick = useCallback(
    (video: HTMLVideoElement) => {
      const now = performance.now();
      if (
        loadedRef.current &&
        now - lastProcessRef.current >= PROCESS_INTERVAL
      ) {
        processFrame(video, now);
        lastProcessRef.current = now;
      }
      frameIdRef.current = requestAnimationFrame(() => tick(video));
    },
    [processFrame]
  );

  useEffect(() => {
    initLandmarker();
  }, [initLandmarker]);

  useEffect(() => {
    const video = videoRef.current;
    if (!enabled || !video || !loadedRef.current) {
      setOutput((prev) => ({
        ...prev,
        faceDetected: faceDetectedRef.current,
      }));
      return;
    }

    sessionStartRef.current = Date.now();
    lastProcessRef.current = performance.now();

    frameIdRef.current = requestAnimationFrame(() => tick(video));

    const interval = setInterval(() => {
      const blinkCount = blinkTimestampsRef.current.length;
      const rate = Math.min(blinkCount, 30);
      setOutput({
        blinkRate: rate,
        postureQuality: Math.round(postureRef.current),
        fatigueLevel: Math.min(10, parseFloat(fatigueRef.current.toFixed(1))),
        faceDetected: faceDetectedRef.current,
        isLoaded: loadedRef.current,
      });
    }, 1000);

    return () => {
      cancelAnimationFrame(frameIdRef.current);
      clearInterval(interval);
      blinkTimestampsRef.current = [];
      blinkStateRef.current = false;
    };
  }, [enabled, videoRef, tick]);

  return output;
}
