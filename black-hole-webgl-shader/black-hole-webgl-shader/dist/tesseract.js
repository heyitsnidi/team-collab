// Tesseract of Time - Generative Layer (Infinite Fall)

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initTesseractLayer, 100);
});

function initTesseractLayer() {
    const canvas = document.getElementById('overlay');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width, height, centerX, centerY;

    // Configuration
    const CONFIG = {
        baseSize: 300, // Start larger
        layers: 5,     // More layers for smooth tunnel
        speed: 0.002,  // Inward speed
        trailLength: 10,
        colors: {
            outer: '255, 120, 50',   // Orange/Red (Event Horizon)
            mid: '100, 200, 255',  // Blue (Gases)
            inner: '200, 200, 255',  // White/Blue (Singularity)
            deep: '50, 0, 100'      // Purple (Deep Space)
        }
    };

    class GimbalLayer {
        constructor(progressOffset, axisPreference) {
            this.vertices = [];
            this.edges = [];

            this.progress = progressOffset; // 0.0 to 1.0 (1.0 = outer, 0.0 = center)
            this.axis = axisPreference;

            this.rotation = { xy: 0, xz: 0, xw: 0, zw: 0 };

            // 4D Vertices
            for (let x = -1; x <= 1; x += 2) {
                for (let y = -1; y <= 1; y += 2) {
                    for (let z = -1; z <= 1; z += 2) {
                        for (let w = -1; w <= 1; w += 2) {
                            this.vertices.push({
                                x, y, z, w,
                                px: 0, py: 0,
                                vx: 0, vy: 0,
                                trail: []
                            });
                        }
                    }
                }
            }

            // Edges
            for (let i = 0; i < this.vertices.length; i++) {
                for (let j = i + 1; j < this.vertices.length; j++) {
                    let v1 = this.vertices[i];
                    let v2 = this.vertices[j];
                    let diff = 0;
                    if (v1.x !== v2.x) diff++;
                    if (v1.y !== v2.y) diff++;
                    if (v1.z !== v2.z) diff++;
                    if (v1.w !== v2.w) diff++;
                    if (diff === 1) this.edges.push([i, j]);
                }
            }
        }

        update(t, dt) {
            // Infinite Fall Logic
            // Decrease progress
            this.progress -= CONFIG.speed * timeSpeed;
            if (this.progress <= 0) this.progress += 1.0; // Loop back to outside

            // Scale based on exponential curve to simulate depth/perspective
            // 1.0 -> 100%, 0.0 -> 0%
            let scaleMult = Math.pow(this.progress, 2.5);

            let scale = CONFIG.baseSize * scaleMult;

            // Rotation
            this.rotation.xy += dt * 0.4 * this.axis.xy;
            this.rotation.xz += dt * 0.3 * this.axis.xz;
            this.rotation.xw += dt * 0.2 * this.axis.xw;
            this.rotation.zw += dt * 0.1 * this.axis.zw;

            // Center Wobble (Black Hole Gravity)
            let pulse = (window.currentTime || (Date.now() / 1000));
            // Rotate the entire 'layer' slightly to give it a tumbling fall effect

            for (let i = 0; i < this.vertices.length; i++) {
                let vert = this.vertices[i];
                let v = { x: vert.x, y: vert.y, z: vert.z, w: vert.w };

                v = this.rotate4D(v);

                // Projection
                let wFactor = 2 / (3 - v.w);
                let p3 = { x: v.x * wFactor, y: v.y * wFactor, z: v.z * wFactor };

                // Twist based on depth (progress) - swirl into the hole
                let twist = (1.0 - this.progress) * 2.0;
                let tx = p3.x * Math.cos(twist) - p3.y * Math.sin(twist);
                let ty = p3.x * Math.sin(twist) + p3.y * Math.cos(twist);
                p3.x = tx; p3.y = ty;

                let zFactor = 2 / (2 - p3.z * 0.5);
                let targetX = p3.x * scale * zFactor + centerX;
                let targetY = p3.y * scale * zFactor + centerY;

                // Elastic Physics
                let ax = (targetX - vert.px) * 0.2;
                let ay = (targetY - vert.py) * 0.2;

                // Interaction
                if (isDragging) {
                    let dx = mouseX - vert.px;
                    let dy = mouseY - vert.py;
                    let dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 300) {
                        let force = (300 - dist) / 300;
                        ax += (mouseX - lastMouseX) * force * 0.1; // Reduced drag influence logic
                        ay += (mouseY - lastMouseY) * force * 0.1;
                    }
                }

                vert.vx = (vert.vx + ax) * 0.7; // Tighter spring
                vert.vy = (vert.vy + ay) * 0.7;
                vert.px += vert.vx;
                vert.py += vert.vy;

                // Trail
                if (frameCount % 3 === 0 && this.progress > 0.1) {
                    vert.trail.push({ x: vert.px, y: vert.py, opacity: this.progress });
                    if (vert.trail.length > CONFIG.trailLength) vert.trail.shift();
                } else if (this.progress <= 0.1) {
                    vert.trail = []; // Clear trail when deep
                }
            }
        }

        rotate4D(v) {
            let xy = this.rotation.xy, xz = this.rotation.xz, xw = this.rotation.xw, zw = this.rotation.zw;
            let x, y, z, w;
            x = v.x * Math.cos(xy) - v.y * Math.sin(xy); y = v.x * Math.sin(xy) + v.y * Math.cos(xy); v.x = x; v.y = y;
            x = v.x * Math.cos(xz) - v.z * Math.sin(xz); z = v.x * Math.sin(xz) + v.z * Math.cos(xz); v.x = x; v.z = z;
            x = v.x * Math.cos(xw) - v.w * Math.sin(xw); w = v.x * Math.sin(xw) + v.w * Math.cos(xw); v.x = x; v.w = w;
            z = v.z * Math.cos(zw) - v.w * Math.sin(zw); w = v.z * Math.sin(zw) + v.w * Math.cos(zw); v.z = z; v.w = w;
            return v;
        }

        draw(ctx) {
            // Opacity based on progress (Fade in at edge, Fade out at center)
            // Bell curve or ramp? 
            // 1.0 (outer) -> Fade In
            // 0.5 (mid) -> Full Opacity
            // 0.0 (inner) -> Fade Out
            let alpha = Math.sin(this.progress * Math.PI);

            // Color Shift
            let color = CONFIG.colors.mid;
            if (this.progress > 0.7) color = CONFIG.colors.outer;
            else if (this.progress < 0.3) color = CONFIG.colors.inner;

            // Draw Trails
            ctx.lineWidth = 1;
            for (let v of this.vertices) {
                if (v.trail.length < 2) continue;
                ctx.beginPath();
                ctx.strokeStyle = `rgba(${color}, ${0.2 * alpha})`;
                ctx.moveTo(v.trail[0].x, v.trail[0].y);
                for (let p of v.trail) ctx.lineTo(p.x, p.y);
                ctx.stroke();
            }

            // Draw Edges
            ctx.lineWidth = 1 + (1.0 - this.progress) * 2;
            ctx.strokeStyle = `rgba(${color}, ${0.8 * alpha})`;
            ctx.lineCap = 'round';

            ctx.beginPath();
            for (let pair of this.edges) {
                let v1 = this.vertices[pair[0]];
                let v2 = this.vertices[pair[1]];
                // Warp logic helps integration
                let p1 = warpPoint(v1.px, v1.py);
                let p2 = warpPoint(v2.px, v2.py);
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
            }
            ctx.stroke();

            // Nodes
            ctx.fillStyle = `rgba(255,255,255, ${alpha})`;
            for (let v of this.vertices) {
                let p = warpPoint(v.px, v.py);
                ctx.beginPath();
                ctx.arc(p.x, p.y, (1 + this.progress * 2), 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // -- Global State --
    let tesseracts = [];

    // Init Layers spread out
    for (let i = 0; i < CONFIG.layers; i++) {
        let p = 1.0 - (i / CONFIG.layers);
        // Vary axis for each shell to create "Pandemonium" / Organic feel
        let axis = {
            xy: Math.random() * 2 - 1,
            xz: Math.random() * 2 - 1,
            xw: Math.random() * 2 - 1,
            zw: Math.random() * 2 - 1
        };
        tesseracts.push(new GimbalLayer(p, axis));
    }

    let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
    let lastMouseX = mouseX, lastMouseY = mouseY;
    let isDragging = false;
    let timeSpeed = 1.0;
    let frameCount = 0;

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width;
        canvas.height = height;
        centerX = width / 2;
        centerY = height / 2;
    }
    window.addEventListener('resize', resize);
    resize();

    window.addEventListener('mousemove', e => {
        let dx = e.clientX - mouseX;
        let dy = e.clientY - mouseY;
        let speed = Math.sqrt(dx * dx + dy * dy);
        timeSpeed = 1.0 + Math.min(speed * 0.05, 5.0); // Time Dilation

        lastMouseX = mouseX;
        lastMouseY = mouseY;
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    window.addEventListener('mousedown', () => { isDragging = true; });
    window.addEventListener('mouseup', () => { isDragging = false; });

    function warpPoint(x, y) {
        let dx = x - centerX;
        let dy = y - centerY;
        let dist = Math.sqrt(dx * dx + dy * dy);
        // Deeper integration: Stronger warp near center?
        // Actually the black hole effect visually happens in the shader background.
        // We just want to slightly align with it.
        return { x, y };
    }

    function loop() {
        requestAnimationFrame(loop);
        frameCount++;

        ctx.clearRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'lighter';

        // Update Time Speed
        let dt = 0.016; // fixed-ish step

        tesseracts.forEach(t => {
            t.update(dt, dt);
            t.draw(ctx);
        });

        // Decay time dilation
        timeSpeed += (1.0 - timeSpeed) * 0.05;
    }

    loop();
}
