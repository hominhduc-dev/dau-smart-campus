import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "DAU Smart Campus",
    short_name: "DAU Campus",
    description: "Hệ thống quản lí và tối ưu vận hành trường Đại học – Trường Đại học Kiến trúc Đà Nẵng",
    lang: "vi",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3f5f7",
    theme_color: "#1e40af",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Quét QR báo sự cố", url: "/scan", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Sự cố của tôi", url: "/incidents", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
