import { extractProfile } from "./extract-profile";
import { generateFollowUps } from "./follow-up";
import { scoreIntent } from "./intent-score";
import { recommend } from "./recommend";
import type { PipelineInput, PipelineResult } from "./types";

export function runPipeline(input: PipelineInput): PipelineResult {
  const extraction = extractProfile(input.text);
  const intent = scoreIntent(extraction, input.contact);
  const recommendations = recommend(extraction.profile);
  const followUps = generateFollowUps(
    extraction.profile,
    recommendations,
    intent
  );

  return {
    extraction,
    intent,
    recommendations,
    followUps,
    engine: "mock-rules-v1",
  };
}
