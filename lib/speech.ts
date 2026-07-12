export type VoiceLike = Readonly<{
  lang?: unknown;
  name?: unknown;
}>;

export type UtteranceLike = {
  lang: string;
  voice?: VoiceLike | null;
};

export type UtteranceConstructor = new (text: string) => UtteranceLike;

export type SynthesisLike = Readonly<{
  getVoices?: () => unknown;
  cancel?: () => unknown;
  speak?: (utterance: UtteranceLike) => unknown;
}>;

export type SpeakResult =
  | Readonly<{
      ok: true;
      voiceName: string | null;
      language: string;
    }>
  | Readonly<{
      ok: false;
      reason: "AUDIO_UNAVAILABLE";
    }>;

type UnknownMethod = (...arguments_: unknown[]) => unknown;

function audioUnavailable(): SpeakResult {
  return { ok: false, reason: "AUDIO_UNAVAILABLE" };
}

function readProperty(target: unknown, property: PropertyKey): unknown {
  try {
    if (
      (typeof target !== "object" || target === null) &&
      typeof target !== "function"
    ) {
      return undefined;
    }
    return Reflect.get(target, property);
  } catch {
    return undefined;
  }
}

function writeProperty(
  target: unknown,
  property: PropertyKey,
  value: unknown,
): boolean {
  try {
    if (
      (typeof target !== "object" || target === null) &&
      typeof target !== "function"
    ) {
      return false;
    }
    return Reflect.set(target, property, value);
  } catch {
    return false;
  }
}

function normalizedLanguage(voice: unknown): string {
  const language = readProperty(voice, "lang");
  return typeof language === "string" ? language.toLowerCase() : "";
}

export function chooseEnglishVoice(voices: unknown): VoiceLike | null {
  let collection: unknown[];
  let voiceCount: number;
  try {
    if (!Array.isArray(voices)) return null;
    collection = voices;
    voiceCount = collection.length;
  } catch {
    return null;
  }

  const candidates: Array<Readonly<{ voice: VoiceLike; language: string }>> = [];
  for (let index = 0; index < voiceCount; index += 1) {
    try {
      if (!Object.hasOwn(collection, index)) continue;
      const voice = collection[index];
      candidates.push({
        voice: voice as VoiceLike,
        language: normalizedLanguage(voice),
      });
    } catch {
      // Ignore an unreadable voice slot and continue scanning.
    }
  }

  return (
    candidates.find(({ language }) => language === "en-gb")?.voice ??
    candidates.find(({ language }) => language.startsWith("en-gb-"))?.voice ??
    candidates.find(
      ({ language }) =>
        (language === "en" || language.startsWith("en-")) &&
        !language.startsWith("en-gb"),
    )?.voice ??
    null
  );
}

export function speakText(text: string, options: unknown = {}): SpeakResult {
  const synth = readProperty(options, "synth");
  const Utterance = readProperty(options, "Utterance");
  const speak = readProperty(synth, "speak");
  if (typeof speak !== "function" || typeof Utterance !== "function") {
    return audioUnavailable();
  }

  let utterance: UtteranceLike;
  try {
    const Constructor = Utterance as UtteranceConstructor;
    utterance = new Constructor(text);
  } catch {
    return audioUnavailable();
  }

  let voices: unknown = [];
  const getVoices = readProperty(synth, "getVoices");
  if (typeof getVoices === "function") {
    try {
      voices = (getVoices as UnknownMethod).call(synth);
    } catch {
      voices = [];
    }
  }

  const voice = chooseEnglishVoice(voices);
  let language = "en-GB";
  if (voice !== null) {
    const voiceLanguage = readProperty(voice, "lang");
    if (typeof voiceLanguage !== "string") return audioUnavailable();
    language = voiceLanguage;
  }

  if (!writeProperty(utterance, "lang", language)) {
    return audioUnavailable();
  }
  if (voice !== null && !writeProperty(utterance, "voice", voice)) {
    return audioUnavailable();
  }

  const voiceNameValue = readProperty(voice, "name");
  const voiceName = typeof voiceNameValue === "string" ? voiceNameValue : null;

  const cancel = readProperty(synth, "cancel");
  if (typeof cancel === "function") {
    try {
      (cancel as UnknownMethod).call(synth);
    } catch {
      // A stale queue is preferable to losing word audio entirely.
    }
  }

  try {
    (speak as UnknownMethod).call(synth, utterance);
  } catch {
    return audioUnavailable();
  }

  return { ok: true, voiceName, language };
}
