"use client";

import { useEffect, useRef, useState } from "react";

interface WellnessInputs {
  blinkRate: number;
  postureQuality: number;
  sessionActive: boolean;
  breakActive: boolean;
  isRunning: boolean;
}

interface WellnessOutput {
  wellnessScore: number;
  fatigueLevel: number;
  focusQuality: number;
}

const TICK_MS = 4000;
const SESSION_FATIGUE_RATE = 0.06;
const BLINK_FATIGUE_RATE = 0.12;
const POSTURE_FATIGUE_RATE = 0.08;
const BREAK_FATIGUE_RECOVERY = 2.0;
const REST_FATIGUE_RECOVERY = 0.04;
const SESSION_WELLNESS_COST = 0.25;
const BLINK_WELLNESS_COST = 0.4;
const POSTURE_WELLNESS_COST = 0.25;
const REST_WELLNESS_GAIN = 0.15;
const BREAK_WELLNESS_GAIN = 4;
const WELLNESS_FLOOR = 25;
const WELLNESS_CEILING = 92;
const WELLNESS_TARGET = 80;
const FOCUS_FLOOR = 10;
const FOCUS_CEILING = 98;
const LOW_BLINK = 10;
const GOOD_BLINK_MIN = 10;
const GOOD_BLINK_MAX = 18;
const GOOD_POSTURE = 75;
const FATIGUE_MIN = 1;
const FATIGUE_MAX = 10;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function useWellnessEngine(inputs: WellnessInputs): WellnessOutput {
  const wellnessRef = useRef(78);
  const fatigueRef = useRef(3);
  const focusRef = useRef(80);
  const wasRunningRef = useRef(false);
  const sessionDurationRef = useRef(0);
  const focusStartRef = useRef(80);

  const [output, setOutput] = useState<WellnessOutput>({
    wellnessScore: 78,
    fatigueLevel: 3,
    focusQuality: 80,
  });

  useEffect(() => {
    const tick = () => {
      const {
        blinkRate,
        postureQuality,
        sessionActive,
        breakActive,
        isRunning,
      } = inputs;

      const isStarting = isRunning && !wasRunningRef.current;
      const isStopping = !isRunning && wasRunningRef.current;
      wasRunningRef.current = isRunning;

      if (isStarting) {
        sessionDurationRef.current = 0;
        focusStartRef.current = 80;
        focusRef.current = 80;
      }

      if (isStopping && !sessionActive) {
        focusRef.current = 0;
      }

      if (isRunning) {
        sessionDurationRef.current += TICK_MS / 60000;
      }

      let wellness = wellnessRef.current;
      let fatigue = fatigueRef.current;
      let focus = focusRef.current;

      if (breakActive) {
        fatigue = Math.max(FATIGUE_MIN, fatigue - BREAK_FATIGUE_RECOVERY);
        wellness = Math.min(
          WELLNESS_CEILING,
          wellness + BREAK_WELLNESS_GAIN
        );
      }

      if (isRunning) {
        fatigue += SESSION_FATIGUE_RATE;

        if (blinkRate < LOW_BLINK) {
          fatigue += BLINK_FATIGUE_RATE;
        }
        if (postureQuality < GOOD_POSTURE) {
          fatigue += POSTURE_FATIGUE_RATE;
          wellness -= POSTURE_WELLNESS_COST;
        }

        wellness -= SESSION_WELLNESS_COST;

        if (blinkRate < GOOD_BLINK_MIN) {
          wellness -= BLINK_WELLNESS_COST;
        }

        let focusDelta = 0;
        if (blinkRate >= GOOD_BLINK_MIN && blinkRate <= GOOD_BLINK_MAX) {
          focusDelta += 0.15;
        } else if (blinkRate < LOW_BLINK) {
          focusDelta -= 0.6;
        }

        if (postureQuality >= GOOD_POSTURE) {
          focusDelta += 0.3;
        } else {
          focusDelta -= 0.5;
        }

        if (sessionDurationRef.current > 20) {
          focusDelta -= 0.15;
        }

        focus = Math.max(FOCUS_FLOOR, Math.min(FOCUS_CEILING, focus + focusDelta));
      } else if (!breakActive) {
        fatigue = Math.max(FATIGUE_MIN, fatigue - REST_FATIGUE_RECOVERY);
        wellness = Math.min(WELLNESS_TARGET, wellness + REST_WELLNESS_GAIN);
        focus = lerp(focus, 0, 0.05);
      }

      fatigue = Math.max(FATIGUE_MIN, Math.min(FATIGUE_MAX, fatigue));
      wellness = Math.max(WELLNESS_FLOOR, Math.min(WELLNESS_CEILING, wellness));

      if (sessionActive && !isRunning) {
        wellness = Math.min(WELLNESS_TARGET, wellness + REST_WELLNESS_GAIN);
        fatigue = Math.max(FATIGUE_MIN, fatigue - REST_FATIGUE_RECOVERY);
      }

      wellnessRef.current = wellness;
      fatigueRef.current = fatigue;
      focusRef.current = focus;

      setOutput({
        wellnessScore: Math.round(wellness),
        fatigueLevel: Math.min(10, parseFloat(fatigue.toFixed(1))),
        focusQuality: Math.round(focus),
      });
    };

    const interval = setInterval(tick, TICK_MS);
    return () => clearInterval(interval);
  }, [inputs]);

  return output;
}
