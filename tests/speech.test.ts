import assert from "node:assert/strict";
import test from "node:test";
import type {
  SpeechOptions,
  SynthesisLike,
  UtteranceConstructor,
} from "../lib/speech";

const loadSpeech = () => import("../lib/speech");

function nativeSpeechCompatibilityProbe(
  speakText: typeof import("../lib/speech").speakText,
  synth: SpeechSynthesis,
  Utterance: typeof SpeechSynthesisUtterance,
): void {
  const compatible: SynthesisLike<SpeechSynthesisUtterance> = synth;
  const CompatibleUtterance: UtteranceConstructor<SpeechSynthesisUtterance> =
    Utterance;
  speakText("boat", { synth, Utterance });
  void compatible;
  void CompatibleUtterance;
}
void nativeSpeechCompatibilityProbe;

const unsafeSpeechOptions = (value: unknown): SpeechOptions<object> =>
  value as SpeechOptions<object>;

test("British voice wins, then another English voice", async () => {
  const { chooseEnglishVoice } = await loadSpeech();
  const us = { name: "US", lang: "en-US" };
  const prefixedBritish = { name: "UK Extended", lang: "EN-gb-x-test" };
  const exactBritish = { name: "UK", lang: "eN-Gb" };
  const voices = Object.freeze([us, prefixedBritish, exactBritish]);

  assert.strictEqual(chooseEnglishVoice(voices), exactBritish);
  assert.deepEqual(voices, [us, prefixedBritish, exactBritish]);
  assert.strictEqual(chooseEnglishVoice([us, prefixedBritish]), prefixedBritish);

  const australian = { name: "AU", lang: "en-AU" };
  const french = { name: "FR", lang: "fr-FR" };
  assert.strictEqual(
    chooseEnglishVoice([french, australian, us]),
    australian,
  );
  assert.equal(chooseEnglishVoice([french, { lang: 123 }, null]), null);
  assert.equal(chooseEnglishVoice([]), null);
  assert.equal(chooseEnglishVoice(null), null);
  assert.equal(chooseEnglishVoice({}), null);
  assert.equal(chooseEnglishVoice("en-GB"), null);

  const malformedBritish = { name: "Malformed UK", lang: "en-gbberish" };
  assert.strictEqual(chooseEnglishVoice([malformedBritish, us]), us);
  assert.equal(chooseEnglishVoice([malformedBritish]), null);
  const validBritishPrefix = { name: "UK Regional", lang: "en-GB-scotland" };
  assert.strictEqual(
    chooseEnglishVoice([malformedBritish, validBritishPrefix]),
    validBritishPrefix,
  );

  const malformedEnglish = { name: "Malformed English", lang: "english" };
  const genericEnglish = { name: "Generic English", lang: "EN" };
  assert.strictEqual(chooseEnglishVoice([malformedEnglish, us]), us);
  assert.strictEqual(chooseEnglishVoice([genericEnglish, us]), genericEnglish);

  const hostileVoice = {
    get lang(): never {
      throw new Error("LANG_FAILED");
    },
  };
  assert.strictEqual(chooseEnglishVoice([hostileVoice, us]), us);

  const sparseVoices: unknown[] = [];
  sparseVoices[2] = us;
  assert.strictEqual(chooseEnglishVoice(sparseVoices), us);
  assert.equal(sparseVoices.length, 3);
  assert.equal(0 in sparseVoices, false);

  function unreadableSlot(): never {
    throw new Error("VOICE_SLOT_FAILED");
  }
  const unreadableVoices: unknown[] = [null, exactBritish];
  Object.defineProperty(unreadableVoices, "0", {
    configurable: true,
    get: unreadableSlot,
  });
  assert.strictEqual(chooseEnglishVoice(unreadableVoices), exactBritish);
  assert.strictEqual(
    Object.getOwnPropertyDescriptor(unreadableVoices, "0")?.get,
    unreadableSlot,
  );

  const revokedVoices = Proxy.revocable<unknown[]>([], {});
  revokedVoices.revoke();
  assert.equal(chooseEnglishVoice(revokedVoices.proxy), null);

  const unreadableLengthVoices = new Proxy<unknown[]>([], {
    get(target, property, receiver) {
      if (property === "length") throw new Error("VOICE_LENGTH_FAILED");
      return Reflect.get(target, property, receiver);
    },
  });
  assert.equal(chooseEnglishVoice(unreadableLengthVoices), null);
});

test("speech invocation is injectable and reports its voice", async () => {
  const { speakText } = await loadSpeech();
  class FakeUtterance {
    readonly text: string;
    lang?: string;
    voice?: unknown;

    constructor(text: string) {
      this.text = text;
      utterances.push(this);
    }
  }
  const utterances: FakeUtterance[] = [];
  const uk = { name: "UK", lang: "en-GB" };
  const calls: string[] = [];
  const synth = {
    getVoices() {
      assert.strictEqual(this, synth);
      return [{ name: "US", lang: "en-US" }, uk];
    },
    cancel() {
      assert.strictEqual(this, synth);
      calls.push("cancel");
    },
    speak(utterance: FakeUtterance) {
      assert.strictEqual(this, synth);
      calls.push("speak");
      assert.strictEqual(utterance, utterances[0]);
    },
  };

  assert.deepEqual(speakText("boat", { synth, Utterance: FakeUtterance }), {
    ok: true,
    voiceName: "UK",
    language: "en-GB",
  });
  assert.equal(utterances[0].text, "boat");
  assert.equal(utterances[0].lang, "en-GB");
  assert.strictEqual(utterances[0].voice, uk);
  assert.deepEqual(calls, ["cancel", "speak"]);

  const sparseSynthVoices: unknown[] = [];
  sparseSynthVoices[2] = uk;
  let sparseVoiceUtterance: FakeUtterance | undefined;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => sparseSynthVoices,
        speak(utterance: FakeUtterance) {
          sparseVoiceUtterance = utterance;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: "UK", language: "en-GB" },
  );
  assert.strictEqual(sparseVoiceUtterance?.voice, uk);
  assert.equal(0 in sparseSynthVoices, false);

  const accessorUs = { name: "US Accessor", lang: "en-US" };
  const unreadableSynthVoices: unknown[] = [null, accessorUs];
  Object.defineProperty(unreadableSynthVoices, "0", {
    configurable: true,
    get(): never {
      throw new Error("SYNTH_VOICE_SLOT_FAILED");
    },
  });
  let unreadableVoiceUtterance: FakeUtterance | undefined;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => unreadableSynthVoices,
        speak(utterance: FakeUtterance) {
          unreadableVoiceUtterance = utterance;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: "US Accessor", language: "en-US" },
  );
  assert.strictEqual(unreadableVoiceUtterance?.voice, accessorUs);

  const noVoiceCalls: string[] = [];
  let noVoiceUtterance: FakeUtterance | undefined;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => [],
        cancel: () => noVoiceCalls.push("cancel"),
        speak(utterance: FakeUtterance) {
          noVoiceCalls.push("speak");
          noVoiceUtterance = utterance;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: null, language: "en-GB" },
  );
  assert.equal(noVoiceUtterance?.lang, "en-GB");
  assert.equal(noVoiceUtterance?.voice, undefined);
  assert.deepEqual(noVoiceCalls, ["cancel", "speak"]);

  const hostileNameVoice = {
    lang: "en-GB",
    get name(): never {
      throw new Error("VOICE_NAME_FAILED");
    },
  };
  let hostileNameSpeakCalls = 0;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => [hostileNameVoice],
        speak: () => {
          hostileNameSpeakCalls += 1;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: null, language: "en-GB" },
  );
  assert.equal(hostileNameSpeakCalls, 1);

  let unstableLanguageReads = 0;
  const unstableLanguageVoice = {
    name: "Unstable UK",
    get lang(): string {
      unstableLanguageReads += 1;
      if (unstableLanguageReads === 1) return "en-GB";
      return "fr-FR";
    },
  };
  const unstableLanguageCalls: string[] = [];
  let unstableLanguageUtterance: FakeUtterance | undefined;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => [unstableLanguageVoice],
        cancel: () => unstableLanguageCalls.push("cancel"),
        speak(utterance: FakeUtterance) {
          unstableLanguageCalls.push("speak");
          unstableLanguageUtterance = utterance;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: "Unstable UK", language: "en-GB" },
  );
  assert.equal(unstableLanguageReads, 1);
  assert.deepEqual(unstableLanguageCalls, ["cancel", "speak"]);
  assert.equal(unstableLanguageUtterance?.lang, "en-GB");
  assert.strictEqual(unstableLanguageUtterance?.voice, unstableLanguageVoice);

  let assignedLanguage: string | undefined;
  class WriteOnlyLanguageUtterance {
    readonly text: string;

    constructor(text: string) {
      this.text = text;
    }

    set lang(language: string) {
      assignedLanguage = language;
    }

    get lang(): never {
      throw new Error("LANG_READ_FAILED");
    }
  }
  let writeOnlySpeakCalls = 0;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        speak: () => {
          writeOnlySpeakCalls += 1;
        },
      },
      Utterance: WriteOnlyLanguageUtterance,
    }),
    { ok: true, voiceName: null, language: "en-GB" },
  );
  assert.equal(assignedLanguage, "en-GB");
  assert.equal(writeOnlySpeakCalls, 1);

  const revocableVoice = Proxy.revocable(
    { name: "Read Before Speak", lang: "en-GB" },
    {},
  );
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => [revocableVoice.proxy],
        speak: () => revocableVoice.revoke(),
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: "Read Before Speak", language: "en-GB" },
  );
});

test("missing speech APIs return a non-fatal result", async () => {
  const { speakInOrder, speakText } = await loadSpeech();
  const unavailable = { ok: false, reason: "AUDIO_UNAVAILABLE" };
  class FakeUtterance {
    readonly text: string;
    lang?: string;
    voice?: unknown;

    constructor(text: string) {
      this.text = text;
    }
  }

  const unavailableCases: unknown[] = [
    undefined,
    null,
    {},
    { synth: {}, Utterance: FakeUtterance },
    { synth: { speak: null }, Utterance: FakeUtterance },
    { synth: { speak() {} }, Utterance: null },
    { synth: { speak() {} }, Utterance: {} },
  ];
  for (const options of unavailableCases) {
    assert.deepEqual(
      speakText("boat", unsafeSpeechOptions(options)),
      unavailable,
    );
    assert.deepEqual(
      speakInOrder("A context.", "boat", unsafeSpeechOptions(options)),
      unavailable,
    );
  }

  function ThrowingUtterance(): never {
    throw new Error("CONSTRUCTION_FAILED");
  }
  assert.deepEqual(
    speakText(
      "boat",
      unsafeSpeechOptions({
        synth: { speak() {} },
        Utterance: ThrowingUtterance,
      }),
    ),
    unavailable,
  );
  assert.deepEqual(
    speakInOrder(
      "A context.",
      "boat",
      unsafeSpeechOptions({
        synth: { speak() {} },
        Utterance: ThrowingUtterance,
      }),
    ),
    unavailable,
  );
  assert.deepEqual(
    speakText("boat", {
      synth: {
        speak(): never {
          throw new Error("SPEAK_FAILED");
        },
      },
      Utterance: FakeUtterance,
    }),
    unavailable,
  );
  assert.deepEqual(
    speakInOrder("A context.", "boat", {
      synth: {
        speak(): never {
          throw new Error("SPEAK_FAILED");
        },
      },
      Utterance: FakeUtterance,
    }),
    unavailable,
  );

  let degradedUtterance: FakeUtterance | undefined;
  const degradedCalls: string[] = [];
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices(): never {
          throw new Error("VOICES_FAILED");
        },
        cancel(): never {
          degradedCalls.push("cancel");
          throw new Error("CANCEL_FAILED");
        },
        speak(utterance: FakeUtterance) {
          degradedCalls.push("speak");
          degradedUtterance = utterance;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: null, language: "en-GB" },
  );
  assert.equal(degradedUtterance?.lang, "en-GB");
  assert.deepEqual(degradedCalls, ["cancel", "speak"]);

  const revokedVoices = Proxy.revocable<unknown[]>([], {});
  revokedVoices.revoke();
  for (const voices of [{ name: "not an array" }, revokedVoices.proxy]) {
    let fallbackUtterance: FakeUtterance | undefined;
    assert.deepEqual(
      speakText("boat", {
        synth: {
          getVoices: () => voices,
          speak(utterance: FakeUtterance) {
            fallbackUtterance = utterance;
          },
        },
        Utterance: FakeUtterance,
      }),
      { ok: true, voiceName: null, language: "en-GB" },
    );
    assert.equal(fallbackUtterance?.lang, "en-GB");
  }

  const hostileOptions = Proxy.revocable({}, {});
  hostileOptions.revoke();
  assert.deepEqual(
    speakText("boat", unsafeSpeechOptions(hostileOptions.proxy)),
    unavailable,
  );
  assert.deepEqual(
    speakText(
      "boat",
      unsafeSpeechOptions({
        get synth(): never {
          throw new Error("OPTIONS_SYNTH_FAILED");
        },
      }),
    ),
    unavailable,
  );
  assert.deepEqual(
    speakText(
      "boat",
      unsafeSpeechOptions({
        synth: { speak() {} },
        get Utterance(): never {
          throw new Error("OPTIONS_UTTERANCE_FAILED");
        },
      }),
    ),
    unavailable,
  );

  const throwingSpeakAccessor = {
    get speak(): never {
      throw new Error("SPEAK_ACCESS_FAILED");
    },
  };
  assert.deepEqual(
    speakText(
      "boat",
      unsafeSpeechOptions({
        synth: throwingSpeakAccessor,
        Utterance: FakeUtterance,
      }),
    ),
    unavailable,
  );

  let accessorFallbackUtterance: FakeUtterance | undefined;
  assert.deepEqual(
    speakText("boat", {
      synth: {
        get getVoices(): never {
          throw new Error("GET_VOICES_ACCESS_FAILED");
        },
        get cancel(): never {
          throw new Error("CANCEL_ACCESS_FAILED");
        },
        speak(utterance: FakeUtterance) {
          accessorFallbackUtterance = utterance;
        },
      },
      Utterance: FakeUtterance,
    }),
    { ok: true, voiceName: null, language: "en-GB" },
  );
  assert.equal(accessorFallbackUtterance?.lang, "en-GB");

  const readOnlyLanguageCalls: string[] = [];
  class ReadOnlyLanguageUtterance {
    readonly text: string;

    constructor(text: string) {
      this.text = text;
      Object.defineProperty(this, "lang", { value: "", writable: false });
    }
  }
  assert.deepEqual(
    speakText("boat", {
      synth: {
        cancel: () => readOnlyLanguageCalls.push("cancel"),
        speak: () => readOnlyLanguageCalls.push("speak"),
      },
      Utterance: ReadOnlyLanguageUtterance,
    }),
    unavailable,
  );
  assert.deepEqual(readOnlyLanguageCalls, []);

  const readOnlyVoiceCalls: string[] = [];
  class ReadOnlyVoiceUtterance {
    readonly text: string;
    lang?: string;

    constructor(text: string) {
      this.text = text;
      Object.defineProperty(this, "voice", { value: null, writable: false });
    }
  }
  assert.deepEqual(
    speakText("boat", {
      synth: {
        getVoices: () => [{ name: "UK", lang: "en-GB" }],
        cancel: () => readOnlyVoiceCalls.push("cancel"),
        speak: () => readOnlyVoiceCalls.push("speak"),
      },
      Utterance: ReadOnlyVoiceUtterance,
    }),
    unavailable,
  );
  assert.deepEqual(readOnlyVoiceCalls, []);

  const firstFailure = speakText("boat", { synth: null, Utterance: null });
  const secondFailure = speakText("boat", { synth: null, Utterance: null });
  assert.notStrictEqual(firstFailure, secondFailure);
  Object.defineProperty(firstFailure, "ok", { value: true });
  Object.defineProperty(firstFailure, "reason", { value: "CORRUPTED" });
  assert.deepEqual(secondFailure, unavailable);
  assert.deepEqual(
    speakText("boat", { synth: null, Utterance: null }),
    unavailable,
  );
});

test("sequence reads context before word with the British voice", async () => {
  const { speakInOrder } = await loadSpeech();
  const utterances: SequenceUtterance[] = [];
  class SequenceUtterance {
    readonly text: string;
    lang = "";
    voice?: unknown;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor(text: string) {
      this.text = text;
      utterances.push(this);
    }
  }
  const britishVoice = { name: "UK", lang: "en-GB" };
  const calls: string[] = [];
  const synth = {
    getVoices: () => [{ name: "US", lang: "en-US" }, britishVoice],
    cancel: () => calls.push("cancel"),
    speak: (utterance: SequenceUtterance) =>
      calls.push(`speak:${utterance.text}`),
  };

  const result = speakInOrder(
    "Jesus got into the boat.",
    "boat",
    { synth, Utterance: SequenceUtterance },
  );

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(calls, ["cancel", "speak:Jesus got into the boat."]);
  assert.equal(utterances[0]?.lang, "en-GB");
  assert.strictEqual(utterances[0]?.voice, britishVoice);

  utterances[0]?.onend?.();

  assert.deepEqual(calls, [
    "cancel",
    "speak:Jesus got into the boat.",
    "speak:boat",
  ]);
  assert.equal(utterances[1]?.lang, "en-GB");
  assert.strictEqual(utterances[1]?.voice, britishVoice);
});

test("cancelled sequence ignores a late context end event", async () => {
  const { speakInOrder } = await loadSpeech();
  const utterances: SequenceUtterance[] = [];
  class SequenceUtterance {
    readonly text: string;
    lang = "";
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor(text: string) {
      this.text = text;
      utterances.push(this);
    }
  }
  const calls: string[] = [];
  const result = speakInOrder("A context.", "boat", {
    synth: {
      cancel: () => calls.push("cancel"),
      speak: (utterance: SequenceUtterance) =>
        calls.push(`speak:${utterance.text}`),
    },
    Utterance: SequenceUtterance,
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  result.sequence.cancel();
  utterances[0]?.onend?.();

  assert.deepEqual(calls, ["cancel", "speak:A context.", "cancel"]);
});

test("sequence starts its target word only once when context end repeats", async () => {
  const { speakInOrder } = await loadSpeech();
  const utterances: SequenceUtterance[] = [];
  class SequenceUtterance {
    readonly text: string;
    lang = "";
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;

    constructor(text: string) {
      this.text = text;
      utterances.push(this);
    }
  }
  const calls: string[] = [];
  const result = speakInOrder("A context.", "boat", {
    synth: {
      speak: (utterance: SequenceUtterance) =>
        calls.push(`speak:${utterance.text}`),
    },
    Utterance: SequenceUtterance,
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  utterances[0]?.onend?.();
  utterances[0]?.onend?.();

  assert.deepEqual(calls, ["speak:A context.", "speak:boat"]);
});
