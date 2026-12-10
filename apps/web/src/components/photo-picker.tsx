"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { apiMode, resolveMediaUrl, uploadImage } from "@/lib/api";

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const MAX_DIMENSION = 1600;
const ACCEPTED_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

export interface PhotoPickerProps {
  photos: string[];
  onChange: (next: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  max?: number;
  label?: string;
  hint?: string;
  disabled?: boolean;
}

/** Chuẩn hoá tệp ảnh về PNG/JPEG/WebP ≤ 1600 px để luôn tương thích UploadsService (tối đa 5 MB). */
async function normalizeImageFile(file: File): Promise<File> {
  if (ACCEPTED_MIMES.has(file.type) && file.size <= MAX_UPLOAD_BYTES) {
    return file;
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Không đọc được tệp ảnh"));
      el.src = objectUrl;
    });
    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh");
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("Không nén được ảnh");
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được tệp ảnh"));
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Không đọc được dữ liệu ảnh"));
    };
    reader.readAsDataURL(file);
  });
}

/** Bộ chọn & chụp ảnh trực tiếp bằng camera trình duyệt (kèm fallback input file). */
export function PhotoPicker({ photos, onChange, onUploadingChange, max = 3, label = "Hình ảnh", hint, disabled = false }: PhotoPickerProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const closeCamera = () => {
    stopTracks();
    setStreamReady(false);
    setCameraError(null);
    setCameraOpen(false);
  };

  useEffect(() => {
    if (!cameraOpen) {
      stopTracks();
      return;
    }
    let active = true;

    const openCamera = async () => {
      if (typeof navigator === "undefined" || typeof navigator.mediaDevices?.getUserMedia !== "function") {
        setCameraError("Trình duyệt không hỗ trợ mở camera trực tiếp. Hãy dùng nút chụp/chọn tệp bên dưới.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraError(null);
        setStreamReady(true);
      } catch {
        if (!active) return;
        setStreamReady(false);
        setCameraError("Không truy cập được camera. Vui lòng cấp quyền camera hoặc dùng nút chọn ảnh từ máy.");
      }
    };

    void openCamera();
    return () => {
      active = false;
      stopTracks();
    };
  }, [cameraOpen, facing]);

  const handleFile = async (file: File) => {
    if (photos.length >= max) return;
    setError(null);
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const processed = await normalizeImageFile(file);
      if (apiMode) {
        if (!navigator.onLine) {
          throw new Error("Cần kết nối mạng để tải ảnh lên hệ thống.");
        }
        const up = await uploadImage(processed);
        onChange([...photos, up.url].slice(0, max));
      } else {
        const dataUrl = await fileToDataUrl(processed);
        onChange([...photos, dataUrl].slice(0, max));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được ảnh lên, vui lòng thử lại.");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  const onInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await handleFile(file);
  };

  const openCapture = () => {
    setError(null);
    if (typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function") {
      setCameraError(null);
      setStreamReady(false);
      setCameraOpen(true);
    } else {
      cameraInputRef.current?.click();
    }
  };

  const captureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    closeCamera();
    if (!blob) {
      setError("Không lưu được khung hình từ camera.");
      return;
    }
    const file = new File([blob], "camera-photo.jpg", { type: "image/jpeg" });
    await handleFile(file);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-ink">{label}</span>
        <span className="text-xs text-muted tabular-nums">
          {photos.length}/{max}
        </span>
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}

      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
        {photos.map((url, i) => (
          <div key={`${url}-${i}`} className="relative">
            <img src={resolveMediaUrl(url)} alt={`Ảnh đồ vật ${i + 1}`} className="h-[84px] w-[84px] rounded-xl border border-line object-cover" />
            <button
              type="button"
              aria-label={`Xoá ảnh ${i + 1}`}
              disabled={disabled || uploading}
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="hit-44 absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-muted shadow-sm hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ))}

        {photos.length < max && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || uploading}
              onClick={openCapture}
              className="min-h-11 gap-1.5 px-3"
            >
              <Camera className="h-4 w-4" aria-hidden />
              {uploading ? "Đang tải..." : "Chụp ảnh"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || uploading}
              onClick={() => {
                setError(null);
                galleryInputRef.current?.click();
              }}
              className="min-h-11 gap-1.5 px-3"
            >
              <ImagePlus className="h-4 w-4" aria-hidden />
              Chọn ảnh
            </Button>
          </div>
        )}
      </div>

      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onInputChange} />
      <input ref={galleryInputRef} type="file" accept="image/*" className="hidden" onChange={onInputChange} />

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}

      <Modal open={cameraOpen} onClose={closeCamera} label="Chụp ảnh đồ vật" title="Chụp ảnh đồ vật">
        {cameraError ? (
          <div className="rounded-control border border-line bg-canvas p-4 text-sm leading-relaxed text-muted">{cameraError}</div>
        ) : (
          <div className="overflow-hidden rounded-control border border-line bg-ink">
            <video ref={videoRef} autoPlay playsInline muted className="aspect-[4/3] w-full bg-ink object-cover" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {!cameraError && (
            <>
              <Button type="button" size="lg" className="flex-1" disabled={!streamReady || uploading} onClick={() => void captureFrame()}>
                <Camera className="h-4 w-4" aria-hidden />
                Chụp
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setStreamReady(false);
                  setCameraError(null);
                  setFacing((f) => (f === "environment" ? "user" : "environment"));
                }}
                aria-label="Đổi camera"
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                Đổi camera
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className={cameraError ? "w-full" : undefined}
            onClick={() => {
              closeCamera();
              cameraInputRef.current?.click();
            }}
          >
            Dùng camera hệ thống / chọn tệp
          </Button>
        </div>
      </Modal>
    </div>
  );
}
