export const palette = [
  {
    name: "Purple",
    token: "purple",
    value: "#2E2640",
    role: "Marca · texto · ação primária",
    foreground: "#FFFFFF",
  },
  {
    name: "Coral",
    token: "coral",
    value: "#FF4545",
    role: "Destaques e acentos",
    foreground: "#2E2640",
  },
  {
    name: "Lavender",
    token: "lavender",
    value: "#90A5E5",
    role: "Apoio e visualização",
    foreground: "#2E2640",
  },
  {
    name: "Mint",
    token: "mint",
    value: "#89CEA5",
    role: "Apoio e visualização",
    foreground: "#2E2640",
  },
  { name: "Teal", token: "teal", value: "#066D73", role: "Sucesso e foco", foreground: "#FFFFFF" },
  {
    name: "White",
    token: "white",
    value: "#FFFFFF",
    role: "Superfície principal",
    foreground: "#2E2640",
  },
  {
    name: "Gray 100",
    token: "gray100",
    value: "#E6EAEB",
    role: "Superfície secundária",
    foreground: "#2E2640",
  },
  {
    name: "Gray 300",
    token: "gray300",
    value: "#CACED6",
    role: "Bordas e divisores",
    foreground: "#2E2640",
  },
  {
    name: "Gray 400",
    token: "gray400",
    value: "#B2B6BF",
    role: "Elementos de apoio",
    foreground: "#2E2640",
  },
] as const;

export const spacing = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96] as const;

export function contrast(first: string, second: string) {
  const luminance = (hex: string) => {
    const channels = hex
      .replace("#", "")
      .match(/.{2}/g)!
      .map((channel) => {
        const value = parseInt(channel, 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
