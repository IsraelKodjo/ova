import Image from "next/image";
import type { Asset } from "@/domain/records";
export function Field({
  label,
  value,
  onChange,
  readOnly,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  readOnly: boolean;
  multiline?: boolean;
}) {
  return (
    <label>
      {label}
      {multiline ? (
        <textarea
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
        />
      ) : (
        <input value={value} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
export function AssetPreview({ asset }: { asset?: Asset }) {
  return asset?.url ? (
    <div className="entity-preview">
      <Image src={asset.url} alt="Selected identity reference" fill sizes="320px" unoptimized />
    </div>
  ) : (
    <div className="reference-empty">No reference uploaded</div>
  );
}
