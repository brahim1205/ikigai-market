// Script pour vérifier les ratios de contraste WCAG

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

function getLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrastRatio(color1, color2) {
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  if (!rgb1 || !rgb2) return null;

  const lum1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
  const lum2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);

  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);

  return (brightest + 0.05) / (darkest + 0.05);
}

// Couleurs utilisées dans l'application
const colors = {
  white: "#ffffff",
  gray50: "#f9fafb",
  gray100: "#f3f4f6",
  gray200: "#e5e7eb",
  gray300: "#d1d5db",
  gray400: "#9ca3af",
  gray500: "#6b7280",
  gray600: "#4b5563",
  gray700: "#374151",
  gray800: "#1f2937",
  gray900: "#111827",
  orange: "#FF6B35",
  orangeAlt: "#FE7C04",
  orangeHover: "#E56F03",
  red500: "#ef4444",
  red600: "#dc2626",
  green600: "#16a34a",
  blue600: "#2563eb",
  purple600: "#9333ea",
  yellow400: "#fbbf24",
};

// Paires à vérifier
const pairs = [
  { fg: colors.gray900, bg: colors.white, desc: "text-gray-900 on bg-white" },
  { fg: colors.gray800, bg: colors.white, desc: "text-gray-800 on bg-white" },
  { fg: colors.gray700, bg: colors.white, desc: "text-gray-700 on bg-white" },
  { fg: colors.gray600, bg: colors.white, desc: "text-gray-600 on bg-white" },
  { fg: colors.gray500, bg: colors.white, desc: "text-gray-500 on bg-white" },
  { fg: colors.white, bg: colors.orange, desc: "text-white on bg-[#FF6B35]" },
  {
    fg: colors.white,
    bg: colors.orangeAlt,
    desc: "text-white on bg-[#FE7C04]",
  },
  {
    fg: colors.white,
    bg: colors.orangeHover,
    desc: "text-white on bg-[#E56F03]",
  },
  {
    fg: colors.gray600,
    bg: colors.gray50,
    desc: "text-gray-600 on bg-gray-50",
  },
  {
    fg: colors.gray700,
    bg: colors.gray50,
    desc: "text-gray-700 on bg-gray-50",
  },
  {
    fg: colors.gray800,
    bg: colors.gray50,
    desc: "text-gray-800 on bg-gray-50",
  },
  { fg: colors.red600, bg: colors.white, desc: "text-red-600 on bg-white" },
  { fg: colors.green600, bg: colors.white, desc: "text-green-600 on bg-white" },
  { fg: colors.blue600, bg: colors.white, desc: "text-blue-600 on bg-white" },
  {
    fg: colors.purple600,
    bg: colors.white,
    desc: "text-purple-600 on bg-white",
  },
  {
    fg: colors.yellow400,
    bg: colors.gray900,
    desc: "text-yellow-400 on bg-gray-900",
  },
  {
    fg: colors.gray400,
    bg: colors.gray700,
    desc: "text-gray-400 on bg-gray-700",
  },
  {
    fg: colors.gray500,
    bg: colors.gray100,
    desc: "text-gray-500 on bg-gray-100",
  },
];

console.log("Vérification des ratios de contraste WCAG");
console.log(
  "Ratio minimum requis: 4.5:1 pour texte normal, 3:1 pour texte large"
);
console.log("============================================================");

pairs.forEach((pair) => {
  const ratio = getContrastRatio(pair.fg, pair.bg);
  const passes = ratio >= 4.5;
  const passesLarge = ratio >= 3;
  console.log(
    `${pair.desc}: ${ratio.toFixed(2)}:1 ${
      passes ? "✓" : passesLarge ? "~ (OK pour texte large)" : "✗"
    }`
  );
});
