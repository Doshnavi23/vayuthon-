export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const heightClass = size === "sm" ? "h-9" : size === "lg" ? "h-16" : "h-[56px]";
  return (
    <div className="inline-flex items-center">
      <img
        src="/yuva.png"
        alt="YUVA BHARATH — Empowering Tomorrow"
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );
}
