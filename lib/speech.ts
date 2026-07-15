export type VoiceLike = Readonly<{
  lang?: unknown;
  name?: unknown;
}>;

export type UtteranceLike = {
  lang: string;
  voice?: VoiceLike | null;
};

export type UtteranceConstructor<
  TUtterance extends object = UtteranceLike,
> = new (text: string) => TUtterance;

export type SynthesisLike<
  TUtterance extends object = UtteranceLike,
> = Readonly<{
  getVoices?: () => unknown;
  cancel?: () => unknown;
  speak?: (utterance: TUtterance) => unknown;
}>;

export type SpeechOptions<
  TUtterance extends object = UtteranceLike,
> = Readonly<{
  synth?: SynthesisLike<TUtterance> | null;
  Utterance?: UtteranceConstructor<TUtterance> | null;
}>;

export type AudioUnavailableResult = Readonly<{
  ok: false;
  reason: "AUDIO_UNAVAILABLE";
}>;

export type SpeakResult =
  | Readonly<{
      ok: true;
      voiceName: string | null;
      language: string;
    }>
  | AudioUnavailableResult;

export type SpeechSequence = Readonly<{
  cancel(): void;
}>;

export type SpeechSequenceResult =
  | Readonly<{
      ok: true;
      sequence: SpeechSequence;
    }>
  | AudioUnavailableResult;

type UnknownMethod = (...arguments_: unknown[]) => unknown;

function audioUnavailable(): AudioUnavailableResult {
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

type VoiceCandidate = Readonly<{
  voice: VoiceLike;
  language: string;
  normalizedLanguage: string;
}>;

function languageSnapshot(voice: unknown) {
  const language = readProperty(voice, "lang");
  return typeof language === "string"
    ? { language, normalizedLanguage: language.toLowerCase() }
    : { language: "", normalizedLanguage: "" };
}

function chooseEnglishVoiceCandidate(voices: unknown): VoiceCandidate | null {
  let collection: unknown[];
  let voiceCount: number;
  try {
    if (!Array.isArray(voices)) return null;
    collection = voices;
    voiceCount = collection.length;
  } catch {
    return null;
  }

  const candidates: VoiceCandidate[] = [];
  for (let index = 0; index < voiceCount; index += 1) {
    try {
      if (!Object.hasOwn(collection, index)) continue;
      const voice = collection[index];
      candidates.push({
        voice: voice as VoiceLike,
        ...languageSnapshot(voice),
      });
    } catch {
      // Ignore an unreadable voice slot and continue scanning.
    }
  }

  return (
    candidates.find(
      ({ normalizedLanguage }) => normalizedLanguage === "en-gb",
    ) ??
    candidates.find(({ normalizedLanguage }) =>
      normalizedLanguage.startsWith("en-gb-"),
    ) ??
    candidates.find(
      ({ normalizedLanguage }) =>
        (normalizedLanguage === "en" ||
          normalizedLanguage.startsWith("en-")) &&
        !normalizedLanguage.startsWith("en-gb"),
    ) ??
    null
  );
}

export function chooseEnglishVoice(voices: unknown): VoiceLike | null {
  return chooseEnglishVoiceCandidate(voices)?.voice ?? null;
}

export function speakText<TUtterance extends object = UtteranceLike>(
  text: string,
  options: SpeechOptions<TUtterance> = {},
): SpeakResult {
  const synth = readProperty(options, "synth");
  const Utterance = readProperty(options, "Utterance");
  const speak = readProperty(synth, "speak");
  if (typeof speak !== "function" || typeof Utterance !== "function") {
    return audioUnavailable();
  }

  let utterance: TUtterance;
  try {
    const Constructor = Utterance as UtteranceConstructor<TUtterance>;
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

  const voiceCandidate = chooseEnglishVoiceCandidate(voices);
  const voice = voiceCandidate?.voice ?? null;
  const language = voiceCandidate?.language ?? "en-GB";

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

export function speakInOrder<TUtterance extends object = UtteranceLike>(
  firstText: string,
  secondText: string,
  options: SpeechOptions<TUtterance> = {},
  onError?: () => void,
): SpeechSequenceResult {
  const synth = readProperty(options, "synth");
  const Utterance = readProperty(options, "Utterance");
  const speak = readProperty(synth, "speak");
  if (typeof speak !== "function" || typeof Utterance !== "function") {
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
  const voiceCandidate = chooseEnglishVoiceCandidate(voices);
  const voice = voiceCandidate?.voice ?? null;
  const language = voiceCandidate?.language ?? "en-GB";

  function createUtterance(text: string): TUtterance | null {
    let utterance: TUtterance;
    try {
      const Constructor = Utterance as UtteranceConstructor<TUtterance>;
      utterance = new Constructor(text);
    } catch {
      return null;
    }
    if (!writeProperty(utterance, "lang", language)) return null;
    if (voice !== null && !writeProperty(utterance, "voice", voice)) {
      return null;
    }
    return utterance;
  }

  const firstUtterance = createUtterance(firstText);
  if (firstUtterance === null) return audioUnavailable();

  let active = true;
  let firstEnded = false;
  const notifyError = () => {
    if (!active) return;
    active = false;
    try {
      onError?.();
    } catch {
      // A notification callback must not escape the audio boundary.
    }
  };
  const speakSecond = () => {
    if (!active || firstEnded) return;
    firstEnded = true;
    const secondUtterance = createUtterance(secondText);
    if (
      secondUtterance === null ||
      !writeProperty(secondUtterance, "onerror", notifyError)
    ) {
      notifyError();
      return;
    }
    try {
      (speak as UnknownMethod).call(synth, secondUtterance);
    } catch {
      notifyError();
    }
  };

  if (
    !writeProperty(firstUtterance, "onend", speakSecond) ||
    !writeProperty(firstUtterance, "onerror", notifyError)
  ) {
    return audioUnavailable();
  }

  const cancel = readProperty(synth, "cancel");
  if (typeof cancel === "function") {
    try {
      (cancel as UnknownMethod).call(synth);
    } catch {
      // A stale queue is preferable to losing the current sequence.
    }
  }

  try {
    (speak as UnknownMethod).call(synth, firstUtterance);
  } catch {
    active = false;
    return audioUnavailable();
  }

  return {
    ok: true,
    sequence: {
      cancel() {
        if (!active) return;
        active = false;
        if (typeof cancel === "function") {
          try {
            (cancel as UnknownMethod).call(synth);
          } catch {
            // The active token still prevents a late callback from continuing.
          }
        }
      },
    },
  };
}
