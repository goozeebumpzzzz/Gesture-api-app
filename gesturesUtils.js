export function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function isFingerExtended(tip, pip) {
  return tip[1] < pip[1];
}

export function detectGesture(landmarks) {
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const indexPip = landmarks[6];
  const middlePip = landmarks[10];
  const ringPip = landmarks[14];
  const pinkyPip = landmarks[18];

  // PINCH
  if (distance(thumbTip, indexTip) < 40) {
    return "PINCH";
  }

  const indexExtended = isFingerExtended(indexTip, indexPip);
  const middleExtended = isFingerExtended(middleTip, middlePip);
  const ringExtended = isFingerExtended(ringTip, ringPip);
  const pinkyExtended = isFingerExtended(pinkyTip, pinkyPip);

  // POINT
  if (
    indexExtended &&
    !middleExtended &&
    !ringExtended &&
    !pinkyExtended
  ) {
    return "POINT";
  }

  // OPEN HAND
  if (
    indexExtended &&
    middleExtended &&
    ringExtended &&
    pinkyExtended
  ) {
    return "OPEN_HAND";
  }

  // FIST
  if (
    !indexExtended &&
    !middleExtended &&
    !ringExtended &&
    !pinkyExtended
  ) {
    return "FIST";
  }

  return "UNKNOWN";
}
