/*
 * Tesseract Visualization with Hand Control
 * 
 * Features:
 * - Single Central Tesseract
 * - Neon Rainbow Aesthetics
 * - Smooth Hand Control for Rotation & Position
 * - Generative Art Trails (Echoes spread across screen)
 * - Reforming/Exploding Animation
 * - Two-Hand Control for Scaling
 */

let handPose;
let video;
let hands = [];
let tesseract;

// Rotation angles
let angleX = 0;
let angleY = 0;
let angleW = 0;

// Target values for smoothing
let targetAngleX = 0;
let targetAngleY = 0;
let targetPosX = 0;
let targetPosY = 0;
let targetScale = 100; // Initial target scale

// Current Position & Scale
let posX = 0;
let posY = 0;
let currentBaseSize = 100;

function preload() {
  // Load the handPose model
  handPose = ml5.handPose();
}

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  colorMode(HSB, 360, 100, 100, 100);

  // Setup video for hand tracking (hidden)
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // Start detection
  handPose.detectStart(video, gotHands);

  // Initialize Single Tesseract
  tesseract = new Tesseract();
}

function draw() {
  // Create trail effect by drawing a semi-transparent background
  // Lower opacity = longer trails for generative art feel
  push();
  translate(0, 0, -500); // Move back
  noStroke();
  fill(0, 0.8); // Adjusted opacity for ~8s trails
  rectMode(CENTER);
  rect(0, 0, windowWidth * 4, windowHeight * 4);
  pop();

  // Handle Hand Control
  if (hands.length > 0) {
    let hand1 = hands[0];

    // 1. Position & Rotation (First Hand)
    // Use index finger tip (index 8)
    if (hand1.keypoints && hand1.keypoints[8]) {
      let indexTip1 = hand1.keypoints[8];
      let hx = indexTip1.x / video.width;
      let hy = indexTip1.y / video.height;

      targetAngleX = map(hy, 0, 1, PI, -PI);
      targetAngleY = map(hx, 0, 1, -PI, PI);

      targetPosX = map(hx, 0, 1, width / 2, -width / 2);
      targetPosY = map(hy, 0, 1, -height / 2, height / 2);

      // 2. Scaling (Two Hands)
      if (hands.length > 1) {
        let hand2 = hands[1];
        if (hand2.keypoints && hand2.keypoints[8]) {
          let indexTip2 = hand2.keypoints[8];

          // Calculate distance between index finger tips of both hands
          let d = dist(
            indexTip1.x, indexTip1.y,
            indexTip2.x, indexTip2.y
          );

          // Map distance to size
          // Assuming distance varies roughly between 50 and 400 pixels
          targetScale = map(d, 50, 400, 50, 400);
          targetScale = constrain(targetScale, 50, 600); // Limits
        }
      }
    }

  } else {
    // Auto rotate/move if no hand
    targetAngleX += 0.005;
    targetAngleY += 0.005;
  }

  // Smooth Interpolation (Lerp)
  // 0.02 = 2% of the way to target per frame (extremely smooth/floaty)
  angleX = lerp(angleX, targetAngleX, 0.02);
  angleY = lerp(angleY, targetAngleY, 0.02);
  posX = lerp(posX, targetPosX, 0.02);
  posY = lerp(posY, targetPosY, 0.02);

  // Smoothly interpolate size
  currentBaseSize = lerp(currentBaseSize, targetScale, 0.1);
  tesseract.size = currentBaseSize;

  // Add some constant 4D rotation for the "tunnel" effect
  // Slower, more hypnotic rotation
  angleW += 0.005;

  // Update and Show Tesseract
  // Pass current pos to update/show
  tesseract.pos.x = posX;
  tesseract.pos.y = posY;

  tesseract.update();
  tesseract.show();
}

function gotHands(results) {
  hands = results;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

class Tesseract {
  constructor() {
    // Center position
    this.pos = createVector(0, 0, 0);

    // Initial size
    this.size = 150;

    // 4D Vertices
    this.points = [];
    // Generate 16 vertices of a tesseract
    for (let i = 0; i < 16; i++) {
      let x = (i & 1) ? 1 : -1;
      let y = (i & 2) ? 1 : -1;
      let z = (i & 4) ? 1 : -1;
      let w = (i & 8) ? 1 : -1;
      this.points.push(new P4Vector(x, y, z, w));
    }
  }

  update() {
    // "Reforming" animation: Pulse the size
    // Slower, gentler pulse
    let pulse = 1 + sin(frameCount * 0.015) * 0.08;
    this.currentScale = this.size * pulse;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);

    // Calculate projected points
    let projected = [];

    for (let i = 0; i < this.points.length; i++) {
      let v = this.points[i];

      // Copy vector
      let p = new P4Vector(v.x, v.y, v.z, v.w);

      // Apply Rotations
      // 1. Hand Control Rotations (3D)
      p = rotateX4D(p, angleX);
      p = rotateY4D(p, angleY);

      // 2. Constant 4D Rotation (ZW or XW) for the "inside-out" effect
      p = rotateZW4D(p, angleW);
      p = rotateXW4D(p, angleW * 0.5);

      // 3. Apply "Explosion/Reforming" distortion
      // Move points slightly outwards based on noise or sine
      // Reduced distortion for a cleaner, more elegant look
      let dist = 1 + sin(frameCount * 0.03) * 0.03;
      p.mult(dist);

      // 4. Projection 4D -> 3D
      // Simple perspective projection
      let w = 2; // Distance from camera in 4D
      let projectionScale = 1 / (w - p.w);

      let x3 = p.x * projectionScale;
      let y3 = p.y * projectionScale;
      let z3 = p.z * projectionScale;

      // Scale up to screen size
      projected[i] = createVector(x3 * this.currentScale, y3 * this.currentScale, z3 * this.currentScale);
    }

    // Draw Edges
    // Connect vertices that differ by 1 bit
    // Use thin boxes ("rects") instead of lines
    stroke(0, 0, 0); // Black stroke
    strokeWeight(1); // Thin stroke

    for (let i = 0; i < 16; i++) {
      for (let j = i + 1; j < 16; j++) {
        // Check if indices differ by exactly one power of 2 (one bit)
        let diff = i ^ j;
        if ((diff & (diff - 1)) == 0) {
          if (projected[i] && projected[j]) {
            let v1 = projected[i];
            let v2 = projected[j];

            let d = p5.Vector.sub(v2, v1);
            let len = d.mag();
            let center = p5.Vector.add(v1, v2).mult(0.5);

            let hue = (frameCount + (i * 10)) % 360;
            fill(hue, 90, 100);

            push();
            translate(center.x, center.y, center.z);

            // Align Y axis with d
            let up = createVector(0, 1, 0);
            let axis = up.cross(d);
            // axis.mag() is |up||d|sin(theta) = len * sin(theta)
            // dot is len * cos(theta)
            let angle = acos(up.dot(d) / len);

            if (axis.mag() > 0.001) {
              axis.normalize();
              rotate(angle, axis);
            }

            // Thin box (rect)
            box(2, len, 2);
            pop();
          }
        }
      }
    }

    pop();
  }
}

// 4D Vector Helper
class P4Vector {
  constructor(x, y, z, w) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }

  mult(n) {
    this.x *= n;
    this.y *= n;
    this.z *= n;
    this.w *= n;
  }
}

// Rotation Functions
function rotateX4D(v, theta) {
  let y = v.y * cos(theta) - v.z * sin(theta);
  let z = v.y * sin(theta) + v.z * cos(theta);
  return new P4Vector(v.x, y, z, v.w);
}

function rotateY4D(v, theta) {
  let x = v.x * cos(theta) + v.z * sin(theta);
  let z = -v.x * sin(theta) + v.z * cos(theta);
  return new P4Vector(x, v.y, z, v.w);
}

function rotateZW4D(v, theta) {
  let z = v.z * cos(theta) - v.w * sin(theta);
  let w = v.z * sin(theta) + v.w * cos(theta);
  return new P4Vector(v.x, v.y, z, w);
}

function rotateXW4D(v, theta) {
  let x = v.x * cos(theta) - v.w * sin(theta);
  let w = v.x * sin(theta) + v.w * cos(theta);
  return new P4Vector(x, v.y, v.z, w);
}
