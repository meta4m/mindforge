import { defineConfig } from "vite";

// base: "./" so the built app works from any sub-path when served
// to multiple users in the next phase.
export default defineConfig({
  base: "./",
});
