import type SvgIcon from "@mui/material/SvgIcon";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

interface SectionTitleProps {
  icon: typeof SvgIcon;
  children: ReactNode;
}

export function SectionTitle({ icon: Icon, children }: SectionTitleProps) {
  return (
    <Typography variant="h6" component="h2" sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
      <Icon color="primary" />
      {children}
    </Typography>
  );
}
