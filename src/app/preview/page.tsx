"use client";

import { useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Sparkles, Film, Layers, Palette } from "lucide-react";
import template from "../../../examples/nere.project.json";
import { productionSchema } from "@/domain/production";
import { Workbench } from "@/components/workbench";

const production = productionSchema.parse(template);

export default function PreviewDynamic() {
  const [entered, setEntered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 300, damping: 40 });
  const mouseYSpring = useSpring(y, { stiffness: 300, damping: 40 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["15deg", "-15deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-15deg", "15deg"]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  if (entered) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <Workbench preview={production} />
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      exit={{ opacity: 0, scale: 1.1, filter: "blur(20px)" }}
      transition={{ duration: 0.6 }}
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "radial-gradient(circle at center, #1a1a1f 0%, #0a0a0c 100%)",
        color: "var(--ink)",
        overflow: "hidden",
        position: "relative",
        perspective: "1200px",
      }}
    >
      {/* Dynamic Background */}
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.15, 0.2, 0.15],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute",
          width: "70vw",
          height: "70vw",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(225,91,58,0.2) 0%, transparent 60%)",
          top: "-15%",
          left: "-15%",
          filter: "blur(80px)",
          pointerEvents: "none",
        }}
      />

      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.1, 0.15, 0.1],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        style={{
          position: "absolute",
          width: "60vw",
          height: "60vw",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(160,160,170,0.1) 0%, transparent 60%)",
          bottom: "-20%",
          right: "-10%",
          filter: "blur(80px)",
          pointerEvents: "none",
        }}
      />

      {/* Main 3D Card */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: "rgba(19, 19, 22, 0.6)",
            border: "1px solid rgba(255, 255, 255, 0.05)",
            padding: "70px",
            borderRadius: "32px",
            backdropFilter: "blur(30px)",
            textAlign: "center",
            maxWidth: "640px",
            boxShadow: "0 30px 60px -12px rgba(0, 0, 0, 0.8), 0 0 40px rgba(225,91,58,0.1)",
            transform: "translateZ(60px)",
          }}
        >
          <motion.div
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", damping: 15, stiffness: 100, delay: 0.6 }}
            style={{
              marginBottom: "24px",
              display: "inline-block",
              padding: "16px",
              background: "rgba(225,91,58,0.1)",
              borderRadius: "20px",
            }}
          >
            <Sparkles size={36} color="var(--accent)" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            style={{
              fontFamily: "var(--font-playfair)",
              fontSize: "72px",
              margin: "0 0 12px 0",
              lineHeight: 1.1,
              letterSpacing: "-3px",
              background: "linear-gradient(to bottom right, #ffffff, #a1a1aa)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              textShadow: "0 10px 30px rgba(0,0,0,0.5)",
            }}
          >
            NÉRÉ
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1 }}
            style={{
              fontSize: "20px",
              color: "var(--muted)",
              fontWeight: 300,
              marginBottom: "48px",
              maxWidth: "400px",
              margin: "0 auto 48px auto",
            }}
          >
            A visionary cosmetic campaign, crafted frame by frame.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            style={{ display: "flex", gap: "32px", justifyContent: "center", marginBottom: "48px" }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                color: "var(--ink)",
              }}
            >
              <div
                style={{
                  padding: "12px",
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: "12px",
                }}
              >
                <Film size={20} color="var(--accent)" />
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 500,
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                }}
              >
                Cinematic
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                color: "var(--ink)",
              }}
            >
              <div
                style={{
                  padding: "12px",
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: "12px",
                }}
              >
                <Layers size={20} color="var(--accent)" />
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 500,
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                }}
              >
                3 Shots
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                color: "var(--ink)",
              }}
            >
              <div
                style={{
                  padding: "12px",
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: "12px",
                }}
              >
                <Palette size={20} color="var(--accent)" />
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 500,
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                }}
              >
                Styled
              </span>
            </div>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 1.4 }}
            whileHover={{
              scale: 1.05,
              background: "#c74b2b",
              boxShadow: "0 0 30px rgba(225,91,58,0.4)",
            }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setEntered(true)}
            style={{
              background: "var(--accent)",
              color: "#fff",
              border: "none",
              padding: "18px 40px",
              borderRadius: "100px",
              fontSize: "15px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "12px",
              boxShadow: "0 15px 30px -10px rgba(225,91,58,0.5)",
              transition: "box-shadow 0.3s, background 0.3s",
            }}
          >
            Enter Studio <ArrowRight size={18} />
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Footer text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 1.5 }}
        style={{
          position: "absolute",
          bottom: "40px",
          color: "rgba(255,255,255,0.3)",
          fontSize: "11px",
          letterSpacing: "3px",
          textTransform: "uppercase",
          display: "flex",
          alignItems: "center",
          gap: "15px",
        }}
      >
        <span>OVA</span>
        <span
          style={{ width: "4px", height: "4px", background: "var(--accent)", borderRadius: "50%" }}
        ></span>
        <span>Premium Designer Preview</span>
      </motion.div>
    </motion.div>
  );
}
