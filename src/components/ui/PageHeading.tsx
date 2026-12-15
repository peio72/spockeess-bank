import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

interface PageHeadingProps {
  children: ReactNode;
  /** What can be done with the whole page: on the line of its heading, where it stays in view above long content. */
  actions?: ReactNode;
}

/** The heading of a page (h1): the first and loudest text of its content. */
export function PageHeading({ children, actions }: PageHeadingProps) {
  return (
    <Box
      sx={{
        mb: 4,
        pb: 2,
        borderBottom: 1,
        borderColor: "divider",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
      }}
    >
      <Typography component="h1" variant="h5">
        {children}
      </Typography>
      {actions && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            width: { xs: "100%", sm: "auto" },
            "& > *": { flexGrow: { xs: 1, sm: 0 } },
          }}
        >
          {actions}
        </Box>
      )}
    </Box>
  );
}
