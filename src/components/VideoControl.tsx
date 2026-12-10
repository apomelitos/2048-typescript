import { FC, useEffect, useState, useRef } from 'react';

import type { HandLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';

import { Direction } from '../types';
import './VideoControl.scss';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const DETECTION_INTERVAL_MS = 80;
const MIN_HAND_CONFIDENCE = 0.8;
// Same point as handpose's annotations.middleFinger[2]
const MIDDLE_FINGER_DIP = 11;

// x and y are normalized to [0, 1] in the unmirrored camera frame:
// the hand in the outer quarter of a side gives that direction.
const getDirection = (x: number, y: number): Direction | undefined => {
  if (Math.abs(x - 0.5) > 0.25) return x > 0.5 ? 'RIGHT' : 'LEFT';
  if (Math.abs(y - 0.5) > 0.25) return y < 0.5 ? 'UP' : 'DOWN';
};

// The library is imported on first use, so it stays out of the main bundle.
const createHandLandmarker = async (): Promise<HandLandmarker> => {
  const { HandLandmarker } = await import('@mediapipe/tasks-vision');
  const create = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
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

type VideoControlProps = {
  onDirectionChange: (direction: Direction) => void;
  WIDTH: number;
  HEIGHT: number;
  isVideoEnabled: boolean;
};

export const VideoControl: FC<VideoControlProps> = ({
  onDirectionChange,
  WIDTH,
  HEIGHT,
  isVideoEnabled,
}) => {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Read through a ref so a new callback on each Game render doesn't reload the model.
  const onDirectionChangeRef = useRef(onDirectionChange);
  useEffect(() => {
    onDirectionChangeRef.current = onDirectionChange;
  });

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
        prev?.getTracks().forEach((track) => track.stop());
        return null;
      });
    };
  }, [isVideoEnabled, WIDTH, HEIGHT]);

  // start video, load the model and poll it
  useEffect(() => {
    if (!stream || !video) return;

    video.srcObject = stream;

    let cancelled = false;
    let landmarker: HandLandmarker | undefined;
    let intervalId: number | undefined;

    createHandLandmarker()
      .then((created) => {
        if (cancelled) {
          created.close();
          return;
        }
        landmarker = created;
        intervalId = window.setInterval(() => {
          if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;

          const point = created.detectForVideo(video, performance.now()).landmarks[0]?.[MIDDLE_FINGER_DIP];
          const direction = point && getDirection(point.x, point.y);

          if (direction) onDirectionChangeRef.current(direction);
        }, DETECTION_INTERVAL_MS);
      })
      .catch((error) => console.error(error));

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      landmarker?.close();
      video.srcObject = null;
    };
  }, [stream, video]);

  return <div className='video-wrapper'>{stream && <video ref={setVideo} autoPlay muted></video>}</div>;
};
