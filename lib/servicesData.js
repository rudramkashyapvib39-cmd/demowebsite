// Default laboratory service catalogue (also seeded into PostgreSQL `services` table).
// Replace dummy images in public/images/services/ and prices in DB/admin when ready.
export const defaultServices = [
  {
    id: 1,
    slug: "gait-motion-analysis",
    name: "3D Gait & Motion Analysis",
    fee_paise: 150000, // ₹1,500
    duration: "60 mins",
    photo: "/images/services/gait-analysis.jpg",
    description:
      "Full-body optical motion capture session evaluating walking/running kinematics, joint angles, stride symmetry, and spatiotemporal gait parameters with an instrumented biomechanics report.",
    preparation: "Wear fitted athletic clothing; reflective markers are placed on anatomical landmarks.",
  },
  {
    id: 2,
    slug: "sports-biomechanics",
    name: "Sports Biomechanics Assessment",
    fee_paise: 250000, // ₹2,500
    duration: "90 mins",
    photo: "/images/services/sports-biomechanics.jpg",
    description:
      "Comprehensive athletic movement profiling for jump power, squat mechanics, agility, and injury-risk screening using synchronized high-speed cameras and wearable IMU sensors.",
    preparation: "Bring sport-specific footwear and medical clearance if recovering from injury.",
  },
  {
    id: 3,
    slug: "force-plate-balance",
    name: "Force Plate & Balance Testing",
    fee_paise: 100000, // ₹1,000
    duration: "45 mins",
    photo: "/images/services/force-plate.jpg",
    description:
      "High-frequency ground reaction force (GRF), center-of-pressure sway, postural stability, and bilateral weight-distribution assessment on precision triaxial force plates.",
    preparation: "No special gear required; testing is performed barefoot and/or in trainers.",
  },
  {
    id: 4,
    slug: "ergonomic-consultation",
    name: "Posture & Ergonomic Consultation",
    fee_paise: 50000, // ₹500
    duration: "30 mins",
    photo: "/images/services/ergonomics.jpg",
    description:
      "Targeted spinal posture, lifting mechanics, and workstation ergonomics evaluation designed for students, researchers, and industry professionals.",
    preparation: "Optional: bring photos or measurements of your daily workstation setup.",
  },
  {
    id: 5,
    slug: "academic-collaboration",
    name: "Academic Research & Lab Visit",
    fee_paise: 0, // Free
    duration: "45 mins",
    photo: "/images/services/gait-analysis.jpg",
    description:
      "Guided laboratory demonstration and faculty consultation for approved academic collaborations, student project reviews, and institutional visits at VIT Chennai.",
    preparation: "Requires prior approval and valid institutional ID card at check-in.",
  },
];

export function formatInr(feePaise) {
  if (!feePaise) return "Free";
  return `₹${(feePaise / 100).toLocaleString("en-IN")}`;
}
