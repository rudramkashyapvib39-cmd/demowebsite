"use client";
import { useEffect, useRef } from "react";

// Biomechanical Human Movement Stage (3 proper anatomical human bodies in glowing cyan):
// 1. Person performing Squats
// 2. Person performing Vertical Jumps
// 3. Person performing Push-ups
// Features full sculpted human body silhouettes (no stick figures, no running),
// plus cursor-reactive spotlights, telemetry labels, and cyan sparkles.
export default function HoloRunner({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isVisible = true;
    let lastFrame = 0;
    const TARGET_FPS = 30; // Cap frame rate to reduce scroll jank
    const FRAME_MS = 1000 / TARGET_FPS;

    const pointer = { x: -9999, y: -9999, smoothX: 0, smoothY: 0, active: false };
    const sparkles = [];
    const ripples = [];

    const nodes = Array.from({ length: 28 }, (_, idx) => ({
      rx: ((idx * 41) % 100) / 100,
      ry: (14 + ((idx * 57) % 68)) / 100,
      phase: idx * 0.7,
      size: 1.6 + (idx % 3) * 0.8,
    }));

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(240, rect.width);
      height = Math.max(260, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (ripples.length < 6) ripples.push({ x: px, y: py, r: 8, maxR: 120, alpha: 0.72 });
      const room = Math.max(0, 40 - sparkles.length);
      const n = Math.min(8, room);
      for (let k = 0; k < n; k++) {
        const ang = (Math.PI * 2 * k) / 12 + Math.random() * 0.25;
        const spd = 1 + Math.random() * 2.2;
        sparkles.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.3,
          life: 1,
          decay: 0.022 + Math.random() * 0.015,
          size: 2.5 + Math.random() * 3.5,
        });
      }
    };

    const host = canvas.closest("section") || canvas.parentElement;
    host?.addEventListener("pointermove", onMove);
    host?.addEventListener("pointerleave", onLeave);
    host?.addEventListener("pointerdown", onDown);

    // Draws an anatomically tapered limb or torso segment with realistic muscle contour
    function drawMuscleSegment(x1, y1, x2, y2, rStart, rMid, rEnd, fill, stroke, glow) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const ang = Math.atan2(dy, dx);

      ctx.save();
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 18;
      }
      ctx.beginPath();
      ctx.moveTo(x1 + nx * rStart, y1 + ny * rStart);
      ctx.quadraticCurveTo(mx + nx * rMid, my + ny * rMid, x2 + nx * rEnd, y2 + ny * rEnd);
      ctx.arc(x2, y2, rEnd, ang + Math.PI / 2, ang - Math.PI / 2, true);
      ctx.quadraticCurveTo(mx - nx * rMid, my - ny * rMid, x1 - nx * rStart, y1 - ny * rStart);
      ctx.arc(x1, y1, rStart, ang - Math.PI / 2, ang + Math.PI / 2, true);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draws a sculpted human torso (broad shoulders -> chest -> tapered waist -> pelvis)
    function drawTorso(shX, shY, hipX, hipY, shWidth, waistWidth, hipWidth, fill, stroke, glow) {
      const dx = hipX - shX;
      const dy = hipY - shY;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const midX = shX + dx * 0.55;
      const midY = shY + dy * 0.55;

      ctx.save();
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 22;
      }
      ctx.beginPath();
      ctx.moveTo(shX + nx * shWidth, shY + ny * shWidth);
      ctx.quadraticCurveTo(midX + nx * waistWidth, midY + ny * waistWidth, hipX + nx * hipWidth, hipY + ny * hipWidth);
      ctx.quadraticCurveTo(hipX, hipY + 8, hipX - nx * hipWidth, hipY - ny * hipWidth);
      ctx.quadraticCurveTo(midX - nx * waistWidth, midY - ny * waistWidth, shX - nx * shWidth, shY - ny * shWidth);
      ctx.quadraticCurveTo(shX, shY - 8, shX + nx * shWidth, shY + ny * shWidth);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draws realistic athletic shoe/foot
    function drawFoot(ankleX, ankleY, toeX, toeY, scale, fill, stroke) {
      drawMuscleSegment(ankleX, ankleY, toeX, toeY, 5.5 * scale, 6.2 * scale, 4.2 * scale, fill, stroke, null);
    }

    // Draws sculpted human head & neck
    function drawHeadAndNeck(shX, shY, headX, headY, scale, fill, stroke, glow) {
      drawMuscleSegment(shX, shY, headX, headY + 8 * scale, 7.5 * scale, 6.2 * scale, 5.8 * scale, fill, stroke, null);
      ctx.save();
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = 20;
      }
      ctx.beginPath();
      ctx.ellipse(headX, headY, 13.5 * scale, 15.5 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = stroke;
      ctx.stroke();
      ctx.restore();
    }

    // Draws a complete articulated human body from joint coordinates
    function renderHumanBody(pose, scale, groundY, highlighted) {
      const backFill = highlighted ? "rgba(0, 198, 232, 0.72)" : "rgba(0, 184, 224, 0.56)";
      const frontFill = highlighted ? "rgba(34, 232, 255, 0.90)" : "rgba(0, 224, 248, 0.78)";
      const backStroke = "rgba(165, 243, 252, 0.75)";
      const frontStroke = "#d8feff";
      const glow = highlighted ? "#00f2ff" : "rgba(0, 229, 255, 0.75)";

      // Floor shadow beneath person
      ctx.save();
      ctx.fillStyle = highlighted ? "rgba(0, 242, 255, 0.34)" : "rgba(0, 224, 255, 0.2)";
      ctx.beginPath();
      ctx.ellipse(pose.shadowX, groundY + 3, pose.shadowRx * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Back arm & back leg
      if (pose.backArm) {
        drawMuscleSegment(pose.shX, pose.shY, pose.backArm.elX, pose.backArm.elY, 7.2 * scale, 8 * scale, 5.8 * scale, backFill, backStroke, null);
        drawMuscleSegment(pose.backArm.elX, pose.backArm.elY, pose.backArm.wrX, pose.backArm.wrY, 5.6 * scale, 6 * scale, 4.2 * scale, backFill, backStroke, null);
      }
      if (pose.backLeg) {
        drawMuscleSegment(pose.hipX, pose.hipY, pose.backLeg.knX, pose.backLeg.knY, 11.5 * scale, 12.2 * scale, 8.2 * scale, backFill, backStroke, null);
        drawMuscleSegment(pose.backLeg.knX, pose.backLeg.knY, pose.backLeg.anX, pose.backLeg.anY, 8 * scale, 8.6 * scale, 5.2 * scale, backFill, backStroke, null);
        drawFoot(pose.backLeg.anX, pose.backLeg.anY, pose.backLeg.toeX, pose.backLeg.toeY, scale, backFill, backStroke);
      }

      // Torso + Head
      drawTorso(
        pose.shX, pose.shY, pose.hipX, pose.hipY,
        (pose.shWidth || 16.5) * scale,
        (pose.waistWidth || 12) * scale,
        (pose.hipWidth || 14.5) * scale,
        frontFill, frontStroke, glow
      );
      drawHeadAndNeck(pose.shX, pose.shY, pose.headX, pose.headY, scale, frontFill, frontStroke, glow);

      // Front leg & front arm
      drawMuscleSegment(pose.hipX, pose.hipY, pose.frontLeg.knX, pose.frontLeg.knY, 12 * scale, 13 * scale, 8.6 * scale, frontFill, frontStroke, glow);
      drawMuscleSegment(pose.frontLeg.knX, pose.frontLeg.knY, pose.frontLeg.anX, pose.frontLeg.anY, 8.4 * scale, 9 * scale, 5.4 * scale, frontFill, frontStroke, glow);
      drawFoot(pose.frontLeg.anX, pose.frontLeg.anY, pose.frontLeg.toeX, pose.frontLeg.toeY, scale, frontFill, frontStroke);

      drawMuscleSegment(pose.shX, pose.shY, pose.frontArm.elX, pose.frontArm.elY, 7.8 * scale, 8.6 * scale, 6 * scale, frontFill, frontStroke, glow);
      drawMuscleSegment(pose.frontArm.elX, pose.frontArm.elY, pose.frontArm.wrX, pose.frontArm.wrY, 5.8 * scale, 6.4 * scale, 4.4 * scale, frontFill, frontStroke, glow);
    }

    // 1. SQUAT POSE (side-3/4 view): deep controlled athletic squat
    function buildSquatPose(cx, groundY, scale, t) {
      const depth = (1 - Math.cos(t * 2.1)) * 0.5; // 0 = standing, 1 = deep squat
      const anX = cx - 4 * scale;
      const anY = groundY - 8 * scale;
      const toeX = anX + 20 * scale;
      const toeY = groundY - 2 * scale;

      const knX = anX + (6 + depth * 22) * scale;
      const knY = anY - (44 - depth * 6) * scale;

      const hipX = cx - (4 + depth * 32) * scale;
      const hipY = groundY - (96 - depth * 42) * scale;

      const lean = 0.08 + depth * 0.38;
      const torsoLen = 58 * scale;
      const shX = hipX + Math.sin(lean) * torsoLen;
      const shY = hipY - Math.cos(lean) * torsoLen;

      const headX = shX + Math.sin(lean * 0.55) * 23 * scale;
      const headY = shY - Math.cos(lean * 0.55) * 23 * scale;

      // Arms reach forward smoothly as person lowers into squat
      const armReach = depth * 0.95;
      const elX = shX + Math.sin(armReach + 0.25) * 29 * scale;
      const elY = shY + Math.cos(armReach + 0.25) * 29 * scale;
      const wrX = elX + Math.sin(armReach + 0.55) * 28 * scale;
      const wrY = elY + Math.cos(armReach + 0.55) * 28 * scale;

      return {
        label: "SQUAT KINEMATICS",
        cx,
        cy: hipY - 20 * scale,
        shadowX: cx - depth * 8 * scale,
        shadowRx: 34 + depth * 8,
        shX, shY, hipX, hipY, headX, headY,
        backLeg: { knX: knX + 10 * scale, knY: knY - 2 * scale, anX: anX + 14 * scale, anY, toeX: toeX + 14 * scale, toeY },
        frontLeg: { knX, knY, anX, anY, toeX, toeY },
        backArm: { elX: elX + 8 * scale, elY: elY - 2 * scale, wrX: wrX + 8 * scale, wrY: wrY - 2 * scale },
        frontArm: { elX, elY, wrX, wrY },
      };
    }

    // 2. JUMPING POSE: squat preload -> explosive vertical jump -> airborne peak -> soft landing
    function buildJumpPose(cx, groundY, scale, t) {
      const cycle = (t * 0.55) % 1;
      let lift = 0;
      let crouch = 0;
      let armLift = 0;

      if (cycle < 0.22) {
        // Squat preload
        const p = Math.sin((cycle / 0.22) * Math.PI);
        crouch = p * 0.85;
        armLift = -p * 0.45;
      } else if (cycle < 0.72) {
        // Airborne vertical jump arc
        const air = (cycle - 0.22) / 0.5;
        lift = Math.sin(air * Math.PI) * 68 * scale;
        crouch = Math.sin(air * Math.PI) * 0.28; // natural mid-air knee tuck
        armLift = 0.7 + Math.sin(air * Math.PI) * 1.95; // arms sweep overhead
      } else {
        // Soft landing absorb
        const p = Math.sin(((cycle - 0.72) / 0.28) * Math.PI);
        crouch = p * 0.65;
        armLift = 0.2 * (1 - p);
      }

      const baseFootY = groundY - lift;
      const anX = cx - 3 * scale;
      const anY = baseFootY - 8 * scale;
      const toeX = anX + 18 * scale;
      const toeY = baseFootY - (lift > 6 ? -5 : 2) * scale;

      const knX = anX + (4 + crouch * 18) * scale;
      const knY = anY - (44 - crouch * 8) * scale;

      const hipX = cx - (2 + crouch * 18) * scale;
      const hipY = baseFootY - (96 - crouch * 28) * scale;

      const lean = 0.06 + crouch * 0.22;
      const torsoLen = 58 * scale;
      const shX = hipX + Math.sin(lean) * torsoLen;
      const shY = hipY - Math.cos(lean) * torsoLen;

      const headX = shX + 3 * scale;
      const headY = shY - 24 * scale;

      const armAng = armLift;
      const elX = shX + Math.sin(armAng) * 30 * scale;
      const elY = shY + Math.cos(armAng) * 30 * scale;
      const wrX = elX + Math.sin(armAng + 0.22) * 29 * scale;
      const wrY = elY + Math.cos(armAng + 0.22) * 29 * scale;

      return {
        label: "VERTICAL JUMP POWER",
        cx,
        cy: hipY - 22 * scale,
        shadowX: cx,
        shadowRx: Math.max(18, 34 - lift * 0.24),
        shX, shY, hipX, hipY, headX, headY,
        backLeg: { knX: knX - 10 * scale, knY, anX: anX - 12 * scale, anY, toeX: toeX - 10 * scale, toeY },
        frontLeg: { knX, knY, anX, anY, toeX, toeY },
        backArm: { elX: shX - Math.sin(armAng) * 14 * scale - 10 * scale, elY: elY + 2 * scale, wrX: wrX - 16 * scale, wrY: wrY + 2 * scale },
        frontArm: { elX, elY, wrX, wrY },
      };
    }

    // 3. PUSH-UP POSE (side-profile horizontal plank on floor)
    function buildPushupPose(cx, groundY, scale, t) {
      const dip = (1 - Math.cos(t * 2.3)) * 0.5; // 0 = plank top, 1 = bottom push-up
      const toeX = cx - 78 * scale;
      const toeY = groundY - 5 * scale;
      const anX = toeX + 4 * scale;
      const anY = groundY - 12 * scale;

      const handX = cx + 68 * scale;
      const handY = groundY - 5 * scale;

      // Body pivots around the toes as chest lowers toward ground
      const bodyElev = (1 - dip) * 30 * scale; // vertical drop at shoulders
      const shX = handX - 6 * scale;
      const shY = groundY - (26 + bodyElev) * scale;

      const hipX = anX + (shX - anX) * 0.48;
      const hipY = anY + (shY - anY) * 0.48 - 2 * scale;

      const knX = anX + (hipX - anX) * 0.5;
      const knY = anY + (hipY - anY) * 0.5;

      const headX = shX + 24 * scale;
      const headY = shY - 6 * scale;

      // Elbow bends backward as shoulders drop
      const elX = shX - (6 + dip * 20) * scale;
      const elY = (shY + handY) * 0.5 - dip * 8 * scale;

      return {
        label: "PUSH-UP BIOMECHANICS",
        cx,
        cy: shY - 12 * scale,
        shadowX: cx - 4 * scale,
        shadowRx: 78,
        shX, shY, hipX, hipY, headX, headY,
        shWidth: 14,
        waistWidth: 11,
        hipWidth: 13,
        backLeg: { knX, knY: knY - 4 * scale, anX, anY: anY - 4 * scale, toeX, toeY: toeY - 3 * scale },
        frontLeg: { knX, knY, anX, anY, toeX, toeY },
        backArm: { elX: elX + 6 * scale, elY: elY - 3 * scale, wrX: handX + 5 * scale, wrY: handY - 2 * scale },
        frontArm: { elX, elY, wrX: handX, wrY: handY },
      };
    }

    // Motion-capture style marker points on every joint, with live joint-angle read-outs
    const jointAngle = (a, b, c) => {
      const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
      return Math.round((Math.atan2(Math.abs(v1x * v2y - v1y * v2x), v1x * v2x + v1y * v2y) * 180) / Math.PI);
    };

    function drawTag(px, py, text, dx, dy, align) {
      ctx.save();
      ctx.font = "700 10.5px Inter, Segoe UI, sans-serif";
      const w = ctx.measureText(text).width + 16;
      const tx = px + dx;
      const ty = py + dy;
      const left = align === "right" ? tx - w : tx;
      ctx.strokeStyle = "rgba(165, 243, 252, 0.75)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(align === "right" ? left + w : left, ty + 10);
      ctx.stroke();
      ctx.fillStyle = "rgba(11, 18, 58, 0.82)";
      ctx.strokeStyle = "rgba(0, 242, 255, 0.8)";
      ctx.beginPath();
      ctx.roundRect(left, ty, w, 20, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0feff";
      ctx.textAlign = "center";
      ctx.fillText(text, left + w / 2, ty + 14);
      ctx.restore();
    }

    function drawMarkers(pose, scale, t, _idx, showTags) {
      const kind = pose.label.includes("SQUAT") ? 0 : pose.label.includes("JUMP") ? 1 : pose.label.includes("RUN") ? 3 : 2;
      const f = pose.frontLeg, a = pose.frontArm;
      const pts = [
        [pose.headX, pose.headY, 1], [pose.shX, pose.shY, 1], [pose.hipX, pose.hipY, 1],
        [a.elX, a.elY, 1], [a.wrX, a.wrY, 1],
        [f.knX, f.knY, 1], [f.anX, f.anY, 1], [f.toeX, f.toeY, 0.8],
        [pose.backLeg.knX, pose.backLeg.knY, 0.55], [pose.backArm.elX, pose.backArm.elY, 0.55],
      ];
      const r = Math.max(2.6, 3.4 * scale);
      pts.forEach(([x, y, k], i) => {
        const pulse = reduced ? 0.5 : (Math.sin(t * 3 + i * 0.7) + 1) / 2;
        ctx.save();
        ctx.globalAlpha = k;
        ctx.strokeStyle = `rgba(0, 242, 255, ${0.25 + pulse * 0.35})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r + 2 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowColor = "#00f2ff";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#00c8e8";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      if (!showTags) return;
      const kneeA = jointAngle({ x: pose.hipX, y: pose.hipY }, { x: f.knX, y: f.knY }, { x: f.anX, y: f.anY });
      const hipA = jointAngle({ x: pose.shX, y: pose.shY }, { x: pose.hipX, y: pose.hipY }, { x: f.knX, y: f.knY });
      const elbA = jointAngle({ x: pose.shX, y: pose.shY }, { x: a.elX, y: a.elY }, { x: a.wrX, y: a.wrY });
      if (kind === 0 || kind === 3) {
        drawTag(f.knX, f.knY, `KNEE ${kneeA}°`, 16, -4, "left");
        drawTag(pose.hipX, pose.hipY, `HIP ${hipA}°`, -16, -4, "right");
      } else if (kind === 1) {
        drawTag(f.knX, f.knY, `KNEE ${kneeA}°`, 16, -4, "left");
        drawTag(a.wrX, a.wrY, "ARM SWING", 14, -18, "left");
      } else {
        drawTag(a.elX, a.elY, `ELBOW ${elbA}°`, -12, -34, "right");
        drawTag(pose.hipX, pose.hipY, `HIP ${hipA}°`, 8, -40, "left");
      }
    }

    // 4. RUNNING IN PLACE (side view, treadmill-style running cycle)
    function buildRunPose(cx, groundY, scale, t) {
      const ph = t * 7.5;
      const bob = Math.abs(Math.sin(ph)) * 5 * scale;
      const hipX = cx - 2 * scale;
      const hipY = groundY - 90 * scale - bob;
      const lean = 0.2;
      const torsoLen = 56 * scale;
      const shX = hipX + Math.sin(lean) * torsoLen;
      const shY = hipY - Math.cos(lean) * torsoLen;
      const headX = shX + Math.sin(lean * 0.6) * 23 * scale;
      const headY = shY - Math.cos(lean * 0.6) * 23 * scale;

      const leg = (phase) => {
        const thigh = Math.sin(phase) * 0.95 + 0.1;
        const flex = 0.15 + (1 - Math.cos(phase + 0.9)) * 0.55;
        const knX = hipX + Math.sin(thigh) * 43 * scale;
        const knY = hipY + Math.cos(thigh) * 43 * scale;
        const low = thigh - flex;
        const anX = knX + Math.sin(low) * 45 * scale;
        let anY = knY + Math.cos(low) * 45 * scale;
        const floorY = groundY - 8 * scale;
        const planted = anY >= floorY;
        if (planted) anY = floorY;
        const toeX = anX + (planted ? 18 : 14) * scale;
        const toeY = planted ? groundY - 2 * scale : Math.min(groundY - 2 * scale, anY + 8 * scale);
        return { knX, knY, anX, anY, toeX, toeY };
      };
      const arm = (phase) => {
        const a = -Math.sin(phase) * 0.9;
        const elX = shX + Math.sin(a) * 28 * scale;
        const elY = shY + Math.cos(a) * 28 * scale;
        const fa = a + 1.6;
        return { elX, elY, wrX: elX + Math.sin(fa) * 26 * scale, wrY: elY + Math.cos(fa) * 26 * scale };
      };

      return {
        label: "RUNNING GAIT",
        cx,
        cy: hipY - 20 * scale,
        shadowX: cx,
        shadowRx: 34,
        shX, shY, hipX, hipY, headX, headY,
        frontLeg: leg(ph),
        backLeg: leg(ph + Math.PI),
        frontArm: arm(ph),
        backArm: arm(ph + Math.PI),
      };
    }

    function drawSparkleStar(x, y, size, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.shadowColor = "#00f2ff";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#d8feff";
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.28, -size * 0.28);
      ctx.lineTo(size, 0);
      ctx.lineTo(size * 0.28, size * 0.28);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.28, size * 0.28);
      ctx.lineTo(-size, 0);
      ctx.lineTo(-size * 0.28, -size * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function frame(now) {
      if (!isVisible || reduced) {
        if (reduced) {
          // still draw once for static view
        } else {
          rafId = 0;
          return;
        }
      }
      // Throttle to ~30fps to avoid scroll lag on the home page
      if (!reduced && now - lastFrame < FRAME_MS) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      lastFrame = now;

      const t = reduced ? 0.65 : now * 0.001;

      const targetPX = pointer.active ? (pointer.x - width * 0.5) / (width * 0.5) : 0;
      const targetPY = pointer.active ? (pointer.y - height * 0.5) / (height * 0.5) : 0;
      pointer.smoothX += (targetPX - pointer.smoothX) * 0.08;
      pointer.smoothY += (targetPY - pointer.smoothY) * 0.08;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle biomechanical grid with cursor parallax
      const gxOff = pointer.smoothX * -14;
      const gyOff = pointer.smoothY * -10;
      ctx.save();
      ctx.strokeStyle = "rgba(0, 229, 255, 0.08)";
      ctx.lineWidth = 1;
      const step = 56;
      for (let x = gxOff % step; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = gyOff % step; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Floor baseline for the three athletes
      const groundY = Math.round(height * 0.78);
      const stageStart = width < 900 ? width * 0.04 : width * 0.43;
      const stageEnd = width * 0.96;
      const stageW = stageEnd - stageStart;

      ctx.save();
      const lineGrad = ctx.createLinearGradient(stageStart, groundY, stageEnd, groundY);
      lineGrad.addColorStop(0, "rgba(0, 234, 255, 0.12)");
      lineGrad.addColorStop(0.5, "rgba(0, 242, 255, 0.78)");
      lineGrad.addColorStop(1, "rgba(0, 234, 255, 0.12)");
      ctx.shadowColor = "#00e5ff";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(stageStart, groundY);
      ctx.lineTo(stageEnd, groundY);
      ctx.stroke();
      ctx.restore();

      // 3. Cursor-reactive node constellation
      const computedNodes = nodes.map((n) => {
        const bx = n.rx * width + Math.sin(t * 0.7 + n.phase) * 9 + pointer.smoothX * -16;
        const by = n.ry * height + Math.cos(t * 0.6 + n.phase) * 7 + pointer.smoothY * -10;
        let x = bx;
        let y = by;
        let boost = 0;
        if (pointer.active) {
          const dx = bx - pointer.x;
          const dy = by - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 160 && dist > 1) {
            boost = 1 - dist / 160;
            x -= (dx / dist) * boost * 12;
            y -= (dy / dist) * boost * 12;
          }
        }
        return { x, y, size: n.size, boost };
      });

      ctx.save();
      for (let a = 0; a < computedNodes.length; a++) {
        const na = computedNodes[a];
        if (pointer.active && na.boost > 0.05) {
          ctx.strokeStyle = `rgba(0, 242, 255, ${0.28 * na.boost})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(na.x, na.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
        ctx.fillStyle = na.boost > 0.1 ? "#d8feff" : "rgba(103, 232, 249, 0.42)";
        ctx.beginPath();
        ctx.arc(na.x, na.y, na.size + na.boost * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Three cyan human bodies: Squats, Jumping, Push-ups
      const figScale = width < 420 ? 0.46 : width < 700 ? 0.58 : width < 1100 ? 0.84 : 0.98;
      const squatCx = stageStart + stageW * 0.12;
      const jumpCx = stageStart + stageW * 0.37;
      const runCx = stageStart + stageW * 0.61;
      const pushupCx = stageStart + stageW * 0.86;

      const poses = [
        buildSquatPose(squatCx, groundY, figScale, t),
        buildJumpPose(jumpCx, groundY, figScale, t),
        buildRunPose(runCx, groundY, figScale, t),
        buildPushupPose(pushupCx, groundY, figScale, t),
      ];

      poses.forEach((pose, pIdx) => {
        const dist = pointer.active ? Math.hypot(pointer.x - pose.cx, pointer.y - pose.cy) : 9999;
        const near = dist < 120;
        renderHumanBody(pose, figScale, groundY, near);
        drawMarkers(pose, figScale, t, pIdx, width >= 680);

        if (near) {
          if (!reduced && Math.random() < 0.35) {
            sparkles.push({
              x: pose.cx + (Math.random() - 0.5) * 70,
              y: pose.cy + (Math.random() - 0.5) * 70,
              vx: (Math.random() - 0.5) * 1.8,
              vy: -0.6 - Math.random() * 1.2,
              life: 1,
              decay: 0.025,
              size: 3 + Math.random() * 4,
            });
          }
          ctx.save();
          ctx.fillStyle = "rgba(11, 18, 58, 0.74)";
          ctx.strokeStyle = "rgba(0, 242, 255, 0.7)";
          ctx.lineWidth = 1.2;
          const labelW = 148;
          const lx = Math.min(width - labelW - 16, Math.max(16, pose.cx - labelW / 2));
          const ly = groundY + 14;
          ctx.beginPath();
          ctx.roundRect(lx, ly, labelW, 28, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#a5f3fc";
          ctx.font = "700 10.5px Inter, Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(pose.label, lx + labelW / 2, ly + 18);
          ctx.restore();
        }
      });

      // 5. Sparkles & click ripples
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparkles.splice(i, 1);
          continue;
        }
        drawSparkleStar(s.x, s.y, s.size * s.life, s.life);
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 3.2;
        rp.alpha *= 0.94;
        if (rp.r >= rp.maxR || rp.alpha < 0.03) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = `rgba(0, 242, 255, ${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (pointer.active && !reduced) {
        ctx.save();
        ctx.strokeStyle = "rgba(0, 242, 255, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(0, 242, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!reduced && isVisible) {
        rafId = requestAnimationFrame(frame);
      } else {
        rafId = 0;
      }
    }

    // Pause expensive canvas animation when the hero is off-screen (fixes scroll lag)
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            const was = isVisible;
            isVisible = !!(entry && entry.isIntersecting);
            if (isVisible && !was && !reduced && !rafId) {
              lastFrame = 0;
              rafId = requestAnimationFrame(frame);
            }
          },
          { root: null, rootMargin: "80px", threshold: 0.05 }
        )
      : null;
    if (io && canvas) io.observe(canvas);

    if (reduced) {
      frame(performance.now());
    } else {
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      io?.disconnect();
      window.removeEventListener("resize", resize);
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
      host?.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-label="Four human figures performing squats, vertical jumps, running in place, and push-ups" />;
}
