import { useEffect, useState } from "react";
import { Laptop } from "lucide-react";

function isUsableUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return /^(https?:\/\/|\/)/i.test(trimmed);
}

export default function ProductImage({ src, alt, className = "h-44 w-full", iconSize = 40 }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!isUsableUrl(src) || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-lg bg-brand-tint text-brand-muted ${className}`}
        role="img"
        aria-label={alt || "Ảnh dự phòng sản phẩm"}
      >
        <Laptop size={iconSize} strokeWidth={1.5} />
        <span className="mt-1.5 text-xs font-medium text-brand-muted/80">Ảnh sản phẩm</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-lg bg-brand-tint/60 ${className}`}>
      <img
        src={src.trim()}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
