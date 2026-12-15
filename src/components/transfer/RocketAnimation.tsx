import Box from "@mui/material/Box";
import { LottieLight } from "lottie-react";
import rocket from "@/assets/animations/rocket.json";

/**
 * The Lottie player and its animation data weigh a few hundred kilobytes:
 * this module is loaded on demand, once a transfer is up for review.
 */
export default function RocketAnimation() {
  return (
    <Box
      // The rocket's only fill is a fixed navy, lost on a dark surface: it takes the primary colour of the scheme instead.
      sx={(theme) => ({ "& svg [fill^='rgb']": { fill: (theme.vars ?? theme).palette.primary.main } })}
    >
      <LottieLight src={rocket} autoplay loop aria-hidden style={{ width: 280, height: 280 }} />
    </Box>
  );
}
