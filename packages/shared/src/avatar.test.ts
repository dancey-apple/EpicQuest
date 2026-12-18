import { describe, expect, it } from "vitest";
import { AVATAR_PARTS, DEFAULT_RECIPE, decodeRecipe, encodeRecipe, randomRecipe, recipeLayers } from "./avatar";
import { avatarSchema } from "./schemas";

describe("avatar recipes", () => {
  it("round-trips and validates", () => {
    const s = encodeRecipe(DEFAULT_RECIPE);
    expect(decodeRecipe(s)).toEqual(DEFAULT_RECIPE);
    for (let i = 0; i < 50; i++) {
      const r = randomRecipe();
      expect(decodeRecipe(encodeRecipe(r))).toEqual(r);
    }
    expect(avatarSchema.safeParse(s).success).toBe(true);
    expect(avatarSchema.safeParse("🦊").success).toBe(true);
  });

  it("rejects parts that don't exist", () => {
    expect(decodeRecipe(encodeRecipe({ ...DEFAULT_RECIPE, eyes: "laser" }))).toBeNull();
    expect(decodeRecipe(encodeRecipe({ ...DEFAULT_RECIPE, outfitColour: null }))).toBeNull();
    expect(decodeRecipe(encodeRecipe({ ...DEFAULT_RECIPE, outfit: "sky-pirate", outfitColour: "red" }))).toBeNull();
    expect(avatarSchema.safeParse("r:nonsense").success).toBe(false);
  });

  it("hides hair under hats and trims the scalp", () => {
    const layers = recipeLayers({ ...DEFAULT_RECIPE, headwear: "beanie", headwearColour: "red" });
    expect(layers[0]).toEqual({ src: "back-hair/spiky-crop-brown.webp", erase: "hair-hide/beanie.webp" });
    expect(layers.at(-1)!.src).toBe("headwear/beanie-red.webp");
    expect(AVATAR_PARTS.hair.length).toBeGreaterThan(10);
  });
});
