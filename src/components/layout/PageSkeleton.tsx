import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";

const FIELDS = ["a", "b", "c", "d"];

/**
 * The outline of a page, shown while the page reads the bank: the card keeps its size,
 * so nothing jumps when the page arrives, and a quick load reads as the page appearing.
 * Each page's own `loading.tsx` shows it: a navigation re-renders only below the layout two pages share.
 */
export function PageSkeleton() {
  return (
    <Box role="status" aria-label="Loading the page">
      <Box sx={{ mb: 4, pb: 2, borderBottom: 1, borderColor: "divider" }}>
        <Skeleton variant="text" sx={{ typography: "h5", width: 240 }} />
      </Box>
      <Grid container columnSpacing={8} rowSpacing={4}>
        {FIELDS.map((field) => (
          <Grid key={field} size={{ xs: 12, lg: 6 }}>
            <Skeleton variant="rounded" height={56} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
