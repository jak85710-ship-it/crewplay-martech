import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CrewPlay Demo",
  description: "CrewPlay 運動媒合平台 Demo 展示",
};

export default function DemoPublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
