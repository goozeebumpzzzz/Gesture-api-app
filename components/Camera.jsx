import { useRef, useEffect, useState } from "react";
import * as tf from "@tensorflow/tfjs";
import * as handpose from "@tensorflow-models/handpose";
import { detectGesture } from "../gestures/gestureUtils";

export default function Camera() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const lastDistance = useRef(null);
  const smoothDistance = useRef(null);
  const lastZoomUpdate = useRef(0);
  const zoomRef = useRef(1);

  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let model;
    let running = true;

    async function setup() {
      await tf.setBackend("webgl");
      await tf.ready();

      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      model = await handpose.load();
      detect(model);
    }

    function detect(model) {
      const ctx = canvasRef.current.getContext("2d");

      async function frame() {
        if (!running) return;

        ctx.clearRect(0, 0, 640, 480);

        ctx.save();
        ctx.scale(zoomRef.current, zoomRef.current);
        ctx.drawImage(videoRef.current, 0, 0, 640, 480);
        ctx.restore();

        const predictions = await model.estimateHands(videoRef.current);

        if (predictions.length > 0) {
          const landmarks = predictions[0].landmarks;

          // Draw landmarks
          landmarks.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(
              x * zoomRef.current,
              y * zoomRef.current,
              4,
              0,
              2 * Math.PI
            );
            ctx.fillStyle = "red";
            ctx.fill();
          });

          const gesture = detectGesture(landmarks);

          // Gesture label
          ctx.font = "20px Arial";
          ctx.fillStyle = "lime";
          ctx.fillText(`Gesture: ${gesture}`, 10, 30);

          // PINCH → ZOOM
          if (gesture === "PINCH") {
            const [tx, ty] = landmarks[4];
            const [ix, iy] = landmarks[8];
            const distance = Math.hypot(tx - ix, ty - iy);

            // Smoothing
            if (smoothDistance.current === null) {
              smoothDistance.current = distance;
            } else {
              smoothDistance.current =
                smoothDistance.current * 0.85 + distance * 0.15;
            }

            const delta =
              smoothDistance.current -
              (lastDistance.current ?? smoothDistance.current);

            const now = Date.now();

            if (
              Math.abs(delta) > 8 && // dead zone
              now - lastZoomUpdate.current > 80 // throttle
            ) {
              zoomRef.current =
                delta < 0
                  ? Math.min(zoomRef.current + 0.05, 2)
                  : Math.max(zoomRef.current - 0.05, 1);

              setZoom(zoomRef.current);

              lastZoomUpdate.current = now;
              lastDistance.current = smoothDistance.current;
            }
          } else {
            // Reset when pinch is released
            lastDistance.current = null;
            smoothDistance.current = null;
          }
        }

        requestAnimationFrame(frame);
      }

      frame();
    }

    setup();

    return () => {
      running = false;
    };
  }, []);

  return (
    <>
      <video ref={videoRef} style={{ display: "none" }} />
      <canvas
        ref={canvasRef}
        width="640"
        height="480"
        style={{ border: "2px solid black" }}
      />
      <p>Zoom: {zoom.toFixed(2)}</p>
    </>
  );
}
