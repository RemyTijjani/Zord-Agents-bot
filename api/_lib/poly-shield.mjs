const toxicityPatterns = [
  /\bkill yourself\b/i,
  /\bgo die\b/i,
  /\byou are worthless\b/i,
  /\bvete a morir\b/i,
  /\bmuérete\b/i,
  /\bferme ta gueule\b/i,
  /\bva te faire\b/i,
  /اذهب للموت/,
  /سأقتلك/,
];

const protectiveOrEducationalContext = /\b(?:don't|do not|never|avoid|stop|should not|the phrase|an example of|quoted text|moderation policy|toxic language|report|moderators|moderation)\b.{0,100}\b(?:say|write|use|tell|call|phrase|example|quoted|language|kill yourself|go die|worthless)\b/i;
const directTarget = /\b(?:you|your|u|@[\w_]+)\b/i;

function normalized(value) {
  return typeof value === "string"
    ? value.normalize("NFKC").toLocaleLowerCase()
    : "";
}

function isCommunityEducationalUse(text, profile) {
  if (!profile || typeof profile !== "object") return false;
  const contextFields = [
    profile.topic,
    profile.description,
    ...(Array.isArray(profile.focus_topics) ? profile.focus_topics : []),
    profile.content_preferences,
  ];
  const context = contextFields.filter((value) => typeof value === "string").join(" ").toLocaleLowerCase();
  if (!context) return false;

  // A phrase being mentioned in a community's subject is not enough to excuse
  // abuse. Only treat it as educational when the message itself signals
  // explanation, quotation, reporting or moderation.
  const educationalSignal = /\b(?:example|quoted|quote|explain|meaning|moderation|report|awareness|education|discussion)\b/i.test(text);
  return educationalSignal && toxicityPatterns.some((pattern) => pattern.test(text));
}

export function detectPolyShieldToxicity(input, profile = null) {
  const text = typeof input === "string" ? input.normalize("NFC").slice(0, 4000) : "";
  if (!text.trim() || protectiveOrEducationalContext.test(text)) return false;
  if (isCommunityEducationalUse(text, profile)) return false;

  const match = toxicityPatterns.some((pattern) => pattern.test(text));
  if (!match) return false;

  // Keep explicit threats and abuse detectable even without a named target;
  // this is a conservative local fallback, with the AI classifier providing
  // the richer language, audience and community-norm interpretation.
  return true;
}
