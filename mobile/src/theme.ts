/** The colors and type in docs/ui.md. Only the colors differ between light and dark. */
import { useColorScheme } from "react-native";

const both = {
  accent: "#1B5FD9",
  onAccent: "#FFFFFF",
  /** White at 88%, for the quieter words on blue. */
  onAccentQuiet: "rgba(255,255,255,0.88)",
  /** The name field in a call. */
  strip: "rgba(0,0,0,0.2)",
  red: "#D13438",
  green: "#188A4B",
};

const light = {
  ...both,
  background: "#FFFFFF",
  text: "#101319",
  secondary: "#5C6370",
  field: "#F1F2F5",
  border: "#E3E5E9",
  link: "#174FB5",
  cancel: "#C22D31",
  dialog: "#FFFFFF",
  dialogField: "#F1F2F5",
  dialogBorder: "#E3E5E9",
  friend: "#5C6370",
  friendLetter: "#FFFFFF",
};

export type Colors = typeof light;

const dark: Colors = {
  ...both,
  background: "#0E1116",
  text: "#F2F4F7",
  secondary: "#9AA4B2",
  field: "#1A2029",
  border: "#29313C",
  link: "#A9C6FF",
  cancel: "#FF7A7D",
  dialog: "#1A2029",
  dialogField: "#29313C",
  dialogBorder: "#343D4A",
  friend: "#343D4A",
  friendLetter: "#F2F4F7",
};

/** For the receipt picture, which is light whatever the phone uses. */
export const lightColors = light;

export const useColors = () => (useColorScheme() === "dark" ? dark : light);

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
} as const;
