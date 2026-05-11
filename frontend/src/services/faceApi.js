import * as faceapi from '@vladmandic/face-api';

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js/weights/';

export const loadModels = async () => {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
};

export const getFaceDescriptor = async (videoElement) => {
  console.log('Starting face detection (TinyFaceDetector)...');
  
  if (!videoElement || videoElement.videoWidth === 0) {
    throw new Error('Video element is not ready or has 0 width.');
  }

  // Create a timeout promise to prevent infinite hanging
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Face detection timed out after 10 seconds. Ensure your face is clearly visible and well-lit.')), 10000);
  });

  const detectionPromise = faceapi
    .detectSingleFace(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptor();
  
  const detection = await Promise.race([detectionPromise, timeoutPromise]);
  console.log('Face detection completed.', detection ? 'Face found.' : 'No face found.');
  
  return detection ? Array.from(detection.descriptor) : null;
};

export const matchFace = (descriptor1, descriptor2) => {
  if (!descriptor1 || !descriptor2) return false;
  const d1 = new Float32Array(descriptor1);
  const d2 = new Float32Array(descriptor2);
  const distance = faceapi.euclideanDistance(d1, d2);
  return distance < 0.5; // Slightly stricter threshold for auto-verification
};

export const findBestMatch = (descriptor, labeledDescriptors) => {
  if (!descriptor || !labeledDescriptors || labeledDescriptors.length === 0) return null;
  
  const d1 = new Float32Array(descriptor);
  let bestMatch = null;
  let minDistance = 1.0;

  labeledDescriptors.forEach(user => {
    if (!user.faceDescriptor || user.faceDescriptor.length === 0) return;
    
    const d2 = new Float32Array(user.faceDescriptor);
    const distance = faceapi.euclideanDistance(d1, d2);
    
    if (distance < minDistance) {
      minDistance = distance;
      bestMatch = { user, distance };
    }
  });

  // Threshold 0.5 for reliable match
  if (bestMatch && bestMatch.distance < 0.5) {
    return {
      ...bestMatch.user,
      confidence: (1 - bestMatch.distance) * 100
    };
  }
  
  return null;
};
