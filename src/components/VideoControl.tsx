import { type FC, useEffect, useEffectEvent, useState } from 'react';

import type { HandLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';

import type { Direction } from '../types';
import styles from './VideoControl.module.css';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const DETECTION_INTERVAL_MS = 80;
const MIN_HAND_CONFIDENCE = 0.8;
// Hand landmark index of the middle finger's DIP joint
const MIDDLE_FINGER_DIP = 11;

// x and y are normalized to [0, 1] in the unmirrored camera frame, where the player's right is the
// frame's left. The preview is mirrored, so the hand in the outer quarter of a side, as the player
// sees it, gives that direction.
const getDirection = (x: number, y: number): Direction | undefined => {
  if (Math.abs(x - 0.5) > 0.25) return x < 0.5 ? 'RIGHT' : 'LEFT';
  if (Math.abs(y - 0.5) > 0.25) return y < 0.5 ? 'UP' : 'DOWN';
};

const fetchModel = async (): Promise<Uint8Array> => {
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error(`Failed to fetch hand landmarker model (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
};

// The library is imported on first use, so it stays out of the main bundle.
// The model downloads alongside it, and both delegate attempts share the bytes.
const createHandLandmarker = async (): Promise<HandLandmarker> => {
  const [{ HandLandmarker }, modelAssetBuffer] = await Promise.all([import('@mediapipe/tasks-vision'), fetchModel()]);
  const create = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: { modelAssetBuffer, delegate },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: MIN_HAND_CONFIDENCE,
        minHandPresenceConfidence: MIN_HAND_CONFIDENCE,
      }
    );

  try {
    return await create('GPU');
  } catch {
    return create('CPU');
  }
};

// Created once per page and kept across webcam toggles; a failed attempt is retried next time.
let handLandmarkerPromise: Promise<HandLandmarker> | undefined;
const getHandLandmarker = (): Promise<HandLandmarker> =>
  (handLandmarkerPromise ??= createHandLandmarker().catch((error: unknown) => {
    handLandmarkerPromise = undefined;
    throw error;
  }));

type VideoControlProps = {
  onDirectionChange: (direction: Direction) => void;
  WIDTH: number;
  HEIGHT: number;
  isVideoEnabled: boolean;
};

export const VideoControl: FC<VideoControlProps> = ({ onDirectionChange, WIDTH, HEIGHT, isVideoEnabled }) => {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Always calls the latest callback without making it an effect dependency.
  const emitDirection = useEffectEvent(onDirectionChange);

  // get stream
  useEffect(() => {
    if (!isVideoEnabled) return;

    const getStream = async () => {
      const constraints = { video: { width: WIDTH, height: HEIGHT } };

      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(stream);
      } catch (error) {
        console.error(error);
      }
    };

    getStream();

    return () => {
      setStream((prev) => {
        for (const track of prev?.getTracks() ?? []) track.stop();
        return null;
      });
    };
  }, [isVideoEnabled, WIDTH, HEIGHT]);

  // start video and poll the model
  useEffect(() => {
    if (!stream || !video) return;

    video.srcObject = stream;

    let cancelled = false;
    let intervalId: number | undefined;

    getHandLandmarker()
      .then((landmarker) => {
        if (cancelled) return;
        intervalId = window.setInterval(() => {
          if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;

          const point = landmarker.detectForVideo(video, performance.now()).landmarks[0]?.[MIDDLE_FINGER_DIP];
          const direction = point && getDirection(point.x, point.y);

          if (direction) emitDirection(direction);
        }, DETECTION_INTERVAL_MS);
      })
      .catch((error) => console.error(error));

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      video.srcObject = null;
    };
  }, [stream, video]);

  if (!stream) return null;

  return (
    <div className={styles.preview}>
      <video ref={setVideo} className={styles.video} autoPlay muted playsInline />
    </div>
  );
};
