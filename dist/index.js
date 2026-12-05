import { axisMarkers, compassPoints, cubeGeometry, hitAxis, hitCompass, hitCube, hitRotation, MAX_PITCH, orientTo } from './geometry.js';
const LABELS = {
    navigation: '3D camera navigation',
    help: 'Drag to orbit or click the cube, compass or curved arrows. Arrow keys rotate; Home restores the initial view. Compass directions describe scene axes, not geography.',
    home: 'Restore the initial view',
    rotateLeft: 'Rotate left 45 degrees',
    rotateRight: 'Rotate right 45 degrees',
    front: 'Front', back: 'Back', left: 'Left', right: 'Right', top: 'Top', bottom: 'Bottom',
};
/** Canvas-based orbit control independent of the host renderer and framework. */
export class OrbitGizmo {
    options;
    root;
    canvas;
    win;
    labels;
    cleanups = [];
    frame = null;
    end = 0;
    pointer = null;
    drag = null;
    suppressClick = false;
    disposed = false;
    constructor(container, options) {
        this.options = options;
        const doc = container.ownerDocument;
        const win = doc.defaultView;
        if (!win)
            throw new Error('OrbitGizmo requires a document with a window');
        if (options.variant && !['cube', 'axes', 'sphere'].includes(options.variant))
            throw new RangeError('Unknown orbit gizmo variant');
        this.win = win;
        const help = options.variant && options.variant !== 'cube'
            ? 'Drag to orbit or click an axis marker, compass or curved arrows. Arrow keys rotate; Home restores the initial view. Compass directions describe scene axes, not geography.'
            : LABELS.help;
        this.labels = { ...LABELS, help, ...options.labels };
        this.orientation();
        this.root = doc.createElement('div');
        this.root.className = 'orbit-gizmo';
        this.root.setAttribute('role', 'group');
        this.root.setAttribute('aria-label', this.labels.navigation);
        this.canvas = doc.createElement('canvas');
        this.canvas.tabIndex = 0;
        this.canvas.setAttribute('role', 'group');
        this.canvas.setAttribute('aria-label', this.labels.help);
        this.canvas.title = this.labels.help;
        const home = doc.createElement('button');
        home.type = 'button';
        home.className = 'orbit-gizmo-home';
        home.textContent = '⌂';
        home.title = this.labels.home;
        home.setAttribute('aria-label', this.labels.home);
        this.root.append(this.canvas, home);
        container.append(this.root);
        this.listen(home, 'click', () => this.goHome());
        this.listen(this.canvas, 'pointerdown', (event) => {
            this.suppressClick = false;
            const point = this.eventPoint(event);
            if (this.drag || event.button !== 0 || !point || !this.canDrag(point))
                return;
            this.drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moved: false };
            this.canvas.setPointerCapture(event.pointerId);
        });
        this.listen(this.canvas, 'pointermove', (event) => {
            this.pointer = this.eventPoint(event);
            const drag = this.drag;
            if (drag?.id === event.pointerId && (drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= 4)) {
                const current = this.orientation();
                const yaw = current.yaw - (event.clientX - drag.x) * 0.008;
                const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, current.pitch + (event.clientY - drag.y) * 0.008));
                this.options.setOrientation({ yaw, pitch }, { animate: false });
                drag.moved = true;
                drag.x = event.clientX;
                drag.y = event.clientY;
            }
            this.refresh();
        });
        this.listen(this.canvas, 'pointerup', (event) => {
            if (this.drag?.id !== event.pointerId)
                return;
            this.suppressClick = this.drag.moved;
            this.drag = null;
        });
        this.listen(this.canvas, 'pointercancel', (event) => {
            if (this.drag?.id === event.pointerId)
                this.drag = null;
            this.pointer = null;
            this.refresh();
        });
        this.listen(this.canvas, 'pointerleave', () => {
            this.pointer = null;
            this.canvas.title = this.labels.help;
            this.canvas.style.cursor = '';
            this.refresh();
        });
        this.listen(this.canvas, 'click', (event) => {
            if (this.suppressClick) {
                this.suppressClick = false;
                return;
            }
            const point = this.eventPoint(event);
            if (!point)
                return;
            const current = this.orientation();
            const compass = hitCompass(current.yaw, point);
            const hit = this.hit(current, point);
            const turn = hitRotation(point);
            if (compass)
                this.options.setOrientation(orientTo(current, compass.direction), { animate: true });
            else if (hit)
                this.options.setOrientation(orientTo(current, hit.direction), { animate: true });
            else if (turn)
                this.options.setOrientation({ ...current, yaw: current.yaw + turn * Math.PI / 4 }, { animate: true });
            else
                return;
            this.refreshFor(450);
        });
        this.listen(this.canvas, 'keydown', (event) => this.keydown(event));
        this.refresh();
    }
    /** Call after the host changes or animates its camera or theme. */
    refresh() {
        this.refreshFor(0);
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        if (this.frame !== null)
            this.win.cancelAnimationFrame(this.frame);
        for (const cleanup of this.cleanups.splice(0))
            cleanup();
        this.root.remove();
    }
    listen(el, type, handler) {
        el.addEventListener(type, handler);
        this.cleanups.push(() => el.removeEventListener(type, handler));
    }
    orientation() {
        const orientation = this.options.getOrientation();
        if (!Number.isFinite(orientation.yaw) || !Number.isFinite(orientation.pitch))
            throw new RangeError('Orbit orientation must be finite');
        return orientation;
    }
    refreshFor(milliseconds) {
        if (this.disposed)
            return;
        this.end = Math.max(this.end, this.win.performance.now() + milliseconds);
        if (this.frame !== null)
            return;
        const draw = () => {
            this.frame = null;
            this.draw();
            if (this.win.performance.now() < this.end)
                this.frame = this.win.requestAnimationFrame(draw);
        };
        this.frame = this.win.requestAnimationFrame(draw);
    }
    eventPoint(event) {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height)
            return null;
        return [(event.clientX - rect.left) * 200 / rect.width, (event.clientY - rect.top) * 220 / rect.height];
    }
    hit(camera, point) {
        return this.options.variant && this.options.variant !== 'cube'
            ? hitAxis(axisMarkers(camera), point)
            : hitCube(cubeGeometry(camera), [point[0] - 20, point[1] - 8]);
    }
    canDrag(point) {
        return this.options.variant && this.options.variant !== 'cube'
            ? Math.hypot(point[0] - 100, point[1] - 88) <= 68
            : !!this.hit(this.orientation(), point);
    }
    goHome() {
        this.options.home();
        this.refreshFor(450);
    }
    keydown(event) {
        if (event.key === 'Home') {
            event.preventDefault();
            event.stopPropagation();
            this.goHome();
            return;
        }
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))
            return;
        const current = this.orientation();
        const yaw = current.yaw + (event.key === 'ArrowLeft' ? -Math.PI / 4 : event.key === 'ArrowRight' ? Math.PI / 4 : 0);
        const pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, current.pitch + (event.key === 'ArrowUp' ? Math.PI / 4 : event.key === 'ArrowDown' ? -Math.PI / 4 : 0)));
        event.preventDefault();
        event.stopPropagation();
        this.options.setOrientation({ yaw, pitch }, { animate: true });
        this.refreshFor(450);
    }
    hitLabel(hit) {
        const [x, y, z] = hit.direction;
        const names = [];
        if (y)
            names.push(y > 0 ? this.labels.top : this.labels.bottom);
        if (x)
            names.push(x > 0 ? this.labels.right : this.labels.left);
        if (z)
            names.push(z > 0 ? this.labels.front : this.labels.back);
        return names.join(' / ');
    }
    draw() {
        const ctx = this.canvas.getContext('2d');
        if (!ctx)
            return;
        const camera = this.orientation();
        const ratio = Math.min(2, this.win.devicePixelRatio || 1);
        const width = Math.round(200 * ratio), height = Math.round(220 * ratio);
        if (this.canvas.width !== width || this.canvas.height !== height) {
            this.canvas.width = width;
            this.canvas.height = height;
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, 200, 220);
        const geometry = cubeGeometry(camera);
        const hit = this.pointer ? this.hit(camera, this.pointer) : null;
        const compass = this.pointer ? hitCompass(camera.yaw, this.pointer) : null;
        const rotation = !hit && !compass && this.pointer ? hitRotation(this.pointer) : null;
        this.canvas.title = compass ? compass.name : hit ? this.hitLabel(hit) : rotation ? (rotation < 0 ? this.labels.rotateLeft : this.labels.rotateRight) : this.labels.help;
        this.canvas.style.cursor = hit || compass || rotation ? 'pointer' : '';
        const style = this.win.getComputedStyle(this.root);
        const background = style.getPropertyValue('--orbit-gizmo-face').trim();
        const faces = {
            x: style.getPropertyValue('--orbit-gizmo-face-x').trim() || background || 'rgba(147, 174, 164, 0.35)',
            y: style.getPropertyValue('--orbit-gizmo-face-y').trim() || background || 'rgba(188, 180, 161, 0.35)',
            z: style.getPropertyValue('--orbit-gizmo-face-z').trim() || background || 'rgba(161, 169, 190, 0.35)',
        };
        const hover = style.getPropertyValue('--orbit-gizmo-hover').trim() || '#9ca3af';
        const accent = style.getPropertyValue('--orbit-gizmo-accent').trim() || '#7c3aed';
        ctx.strokeStyle = style.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(100, 180, 72, 16, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 12px sans-serif';
        for (const marker of compassPoints(camera.yaw)) {
            ctx.fillStyle = marker.name === compass?.name ? accent : style.color;
            ctx.fillText(marker.name, ...marker.point);
        }
        for (const direction of [-1, 1]) {
            ctx.strokeStyle = direction === rotation ? accent : style.color;
            ctx.lineWidth = direction === rotation ? 3 : 1.5;
            ctx.beginPath();
            if (direction < 0) {
                ctx.moveTo(29, 110);
                ctx.bezierCurveTo(3, 99, 3, 57, 29, 43);
                ctx.lineTo(19, 44);
                ctx.moveTo(29, 43);
                ctx.lineTo(24, 53);
            }
            else {
                ctx.moveTo(171, 43);
                ctx.bezierCurveTo(197, 57, 197, 99, 171, 110);
                ctx.lineTo(181, 108);
                ctx.moveTo(171, 110);
                ctx.lineTo(176, 100);
            }
            ctx.stroke();
        }
        if (this.options.variant && this.options.variant !== 'cube') {
            const markers = axisMarkers(camera);
            if (this.options.variant === 'sphere') {
                ctx.beginPath();
                ctx.arc(100, 88, 59, 0, 2 * Math.PI);
                ctx.fillStyle = background || 'rgba(161, 169, 190, 0.18)';
                ctx.fill();
                ctx.strokeStyle = style.color;
                ctx.lineWidth = 1.5;
                ctx.stroke();
                const x = markers.find((marker) => marker.id === 'right').point;
                const y = markers.find((marker) => marker.id === 'top').point;
                const z = markers.find((marker) => marker.id === 'front').point;
                for (const [a, b] of [[x, y], [y, z], [z, x]]) {
                    ctx.beginPath();
                    for (let i = 0; i <= 64; i++) {
                        const angle = i * Math.PI / 32;
                        const px = 100 + (a[0] - 100) * Math.cos(angle) + (b[0] - 100) * Math.sin(angle);
                        const py = 88 + (a[1] - 88) * Math.cos(angle) + (b[1] - 88) * Math.sin(angle);
                        if (i === 0)
                            ctx.moveTo(px, py);
                        else
                            ctx.lineTo(px, py);
                    }
                    ctx.stroke();
                }
            }
            if (this.options.variant === 'axes') {
                for (const marker of markers) {
                    ctx.beginPath();
                    ctx.moveTo(100, 88);
                    ctx.lineTo(...marker.point);
                    ctx.strokeStyle = style.color;
                    ctx.lineWidth = marker.depth > 0 ? 1 : 2;
                    ctx.stroke();
                }
            }
            for (const marker of markers) {
                ctx.save();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(...marker.point, hit?.id === marker.id ? 12 : 10, 0, 2 * Math.PI);
                ctx.fill();
                ctx.restore();
                ctx.beginPath();
                ctx.arc(...marker.point, hit?.id === marker.id ? 12 : 10, 0, 2 * Math.PI);
                ctx.fillStyle = hit?.id === marker.id ? hover : marker.direction[0] ? faces.x : marker.direction[1] ? faces.y : faces.z;
                ctx.fill();
                ctx.strokeStyle = style.color;
                ctx.lineWidth = 1;
                ctx.stroke();
                ctx.fillStyle = style.color;
                ctx.font = 'bold 9px sans-serif';
                const [x, y, z] = marker.direction;
                const label = x ? `${x > 0 ? '+' : '-'}X` : y ? `${y > 0 ? '+' : '-'}Y` : `${z > 0 ? '+' : '-'}Z`;
                ctx.fillText(label, ...marker.point);
            }
            return;
        }
        ctx.save();
        ctx.translate(20, 8);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 11px sans-serif';
        for (const face of geometry.faces) {
            ctx.beginPath();
            face.points.forEach(([x, y], i) => { if (i === 0)
                ctx.moveTo(x, y);
            else
                ctx.lineTo(x, y); });
            ctx.closePath();
            ctx.fillStyle = hit?.kind === 'face' && hit.id === face.id ? hover : face.direction[0] ? faces.x : face.direction[1] ? faces.y : faces.z;
            ctx.fill();
            const area = Math.abs(face.points.reduce((sum, p, i) => {
                const q = face.points[(i + 1) % face.points.length];
                return sum + p[0] * q[1] - q[0] * p[1];
            }, 0)) / 2;
            if (area > 600) {
                const x = face.points.reduce((sum, p) => sum + p[0], 0) / 4;
                const y = face.points.reduce((sum, p) => sum + p[1], 0) / 4;
                ctx.save();
                ctx.clip();
                ctx.fillStyle = style.color;
                ctx.fillText(this.hitLabel(face), x, y);
                ctx.restore();
            }
        }
        for (const edge of geometry.edges) {
            ctx.beginPath();
            ctx.moveTo(...edge.points[0]);
            ctx.lineTo(...edge.points[1]);
            ctx.strokeStyle = hit?.kind === 'edge' && hit.id === edge.id ? accent : style.color;
            ctx.lineWidth = hit?.kind === 'edge' && hit.id === edge.id ? 4 : 1.5;
            ctx.stroke();
        }
        for (const corner of geometry.corners) {
            ctx.beginPath();
            ctx.arc(...corner.point, hit?.kind === 'corner' && hit.id === corner.id ? 4.5 : 2, 0, 2 * Math.PI);
            ctx.fillStyle = hit?.kind === 'corner' && hit.id === corner.id ? accent : style.color;
            ctx.fill();
        }
        ctx.restore();
    }
}
