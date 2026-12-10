import logoImg from "./logo.png";

export function BrandLogo({ size = "md" }) {
  const sizes = {
    sm: "h-15",
    md: "h-22",
    lg: "h-16",
  };

  const height = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center select-none">
      <img
        src={logoImg}
        alt="S-Stage"
        className={`${height} w-auto max-w-full object-contain`}
      />
    </div>
  );
}
