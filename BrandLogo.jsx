import logoImg from "./public/logo.png";

export function BrandLogo({ size = "md" }) {
  const sizes = {
    sm: "h-22",
    md: "h-16",
    lg: "h-18",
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