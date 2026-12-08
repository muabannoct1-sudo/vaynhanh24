import type { ReactNode } from "react";

export function Panel({
  title,
  subtitle,
  icon,
  iconTone = "blue",
  badge,
  badgeTone = "default",
  home,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  iconTone?: "blue" | "amber" | "emerald";
  badge?: string;
  badgeTone?: "default" | "emerald";
  home?: boolean;
  children: ReactNode;
}) {
  const iconClass = iconTone === "blue" ? "section-icon" : `section-icon ${iconTone}`;
  const badgeClass = badgeTone === "emerald" ? "panel-badge emerald" : "panel-badge";

  return (
    <section className={home ? "panel home-panel stack" : "panel stack"}>
      <div className={home ? "panel-header plain" : "panel-header"}>
        <h2 className="section-title">
          {icon && <span className={iconClass}>{icon}</span>}
          <span>{title}</span>
        </h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
        {badge && <span className={badgeClass}>{badge}</span>}
      </div>
      {children}
    </section>
  );
}
