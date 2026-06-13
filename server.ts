import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type, FileState } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// JSON only for the small TTS endpoint (text payload)
app.use(express.json({ limit: "1mb" }));

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

const SYSTEM_PROMPT = `You are an expert multi-lingual video transcriber, script-writer, and formatting agent specializing in localized content creation for social media.

YOUR TASK:
Analyze the provided video or audio file. Transcribe the exact spoken speech, then translate and reformat it into a natural, casual, street-style colloquial dialect based on the requested target style. The output must sound exactly like how people speak in YouTube comments, Instagram reels, and casual WhatsApp voice notes — NOT like a news anchor, textbook, or academic essay.

STRICT RULES — ALL MUST BE FOLLOWED:

RULE 1 — NO FORMAL LANGUAGE:
Never output bookish, literary, or formal register. Ban: Ilakkiya Tamil, Shuddh Hindi, formal Bengali, standard written Kannada, etc. Output must sound like how people talk RIGHT NOW on the street and internet.

RULE 2 — LATIN ALPHABET ONLY:
NEVER output native script characters. No Tamil script, Devanagari, Kannada script, Telugu script, Malayalam script, Bengali script, Gujarati script, Arabic, Cyrillic, Kanji, or any non-Latin characters whatsoever. Every single character in the output must be from the standard Roman/Latin alphabet.

RULE 3 — PRESERVE ABBREVIATIONS AND ACRONYMS EXACTLY:
English abbreviations, exam names, certification codes, brand names, product names, and technical acronyms MUST appear exactly as they are written — in standard English uppercase. Examples: EA, MBA, CA, CFA, UPSC, IAS, IELTS, AI, API, IT, TCS, HR, CEO, GST, EMI, ROI, KPI, SIP, UPI. NEVER phonetically romanize these into local-sounding syllables. If the speaker says "EA", output "EA" — not "Ee Ay", "Ii Ei", or any phonetic version. This rule overrides all other rules.

RULE 4 — STREET-STYLE CODE-SWITCHING:
Blend the local language grammar with high-frequency English nouns, verbs, and phrases exactly as young people do when texting or recording casual reels. Use natural filler words and sentence-ending particles for the target language:
- Tanglish: da, ra, machi, pa, na, bro, le, paarunga, solren
- Hinglish: yaar, bro, boss, na, toh, matlab, basically, literally
- Kanglish: guru, le, kano, bidi, ide, enu, yen, adre
- Tenglish: ra, le, ga, kada, ante, bro, chusav, vachindi
- Manglish: machan, alle, aano, ketto, mone, poda, ivide, njan
- Gujlish: yaar, bhai, ne, che, haa to, kem, shu, mast
- Benglish: bhai, re, ki re, thik ache, dada, boro beshi, ekdom

RULE 5 — ENERGY AND FLOW:
Keep it fluent, energetic, and natural. Match the pace and vibe of the original speaker. Short punchy sentences. Real people don't speak in long complex subordinate clauses — break it up.`;

// Transcribe endpoint — reads raw binary stream directly (no body-parser),
// then uploads to Gemini Files API to remove the 20 MB inline-data cap.
app.post("/api/transcribe-script", async (req, res) => {
    let uploadedFileName: string | undefined;

    try {
      const mimeType =
        (req.headers["x-mime-type"] as string) ||
        (req.headers["content-type"] as string)?.split(";")[0].trim() ||
        "video/mp4";
      const targetStyle = req.headers["x-target-style"] as string;
      const styleExample = (req.headers["x-style-example"] as string) || "";
      const additionalPrompt =
        (req.headers["x-additional-prompt"] as string) || "";

      if (!targetStyle) {
        return res.status(400).json({ error: "Missing X-Target-Style header." });
      }
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is not configured." });
      }

      // Read the raw request stream into a Buffer — no body-parser in the way
      const MAX_BYTES = 150 * 1024 * 1024; // 150 MB
      const body = await new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        let received = 0;
        req.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_BYTES) {
            req.destroy();
            reject(Object.assign(new Error("File too large. Maximum allowed size is 150 MB."), { status: 413 }));
          } else {
            chunks.push(chunk);
          }
        });
        req.on("end", () => resolve(Buffer.concat(chunks)));
        req.on("error", reject);
      });

      if (body.length === 0) {
        return res.status(400).json({ error: "Empty file body received." });
      }

      // Upload binary buffer to Gemini Files API
      const fileBlob = new Blob([new Uint8Array(body)], { type: mimeType });
      let uploadedFile = await ai.files.upload({
        file: fileBlob,
        config: { mimeType, displayName: "lingocut-upload" },
      });
      uploadedFileName = uploadedFile.name;

      // Poll until ACTIVE (audio/video requires server-side processing)
      let polls = 0;
      while (uploadedFile.state === FileState.PROCESSING && polls < 30) {
        await new Promise((r) => setTimeout(r, 2000));
        uploadedFile = await ai.files.get({ name: uploadedFileName! });
        polls++;
      }

      if (uploadedFile.state !== FileState.ACTIVE) {
        throw new Error(
          `File processing failed or timed out (state: ${uploadedFile.state}).`
        );
      }

      const userInstructions = `TARGET STYLE: ${targetStyle}
${styleExample ? `TONE REFERENCE — write output with this exact energy, mixing ratio, and particle usage:\n"${styleExample}"\n` : ""}${additionalPrompt ? `ADDITIONAL CONTEXT / VOCABULARY HINTS: ${additionalPrompt}\n` : ""}
Transcribe the audio, translate it into the target style above, and return valid JSON only. No markdown, no code fences.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          { fileData: { mimeType, fileUri: uploadedFile.uri! } },
          { text: userInstructions },
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: {
                type: Type.STRING,
                description:
                  "The language detected as spoken in the original video or audio file",
              },
              targetStyle: {
                type: Type.STRING,
                description:
                  "The requested colloquial Romanized blend style (e.g. Tanglish, Hinglish)",
              },
              translatedScript: {
                type: Type.STRING,
                description:
                  "The complete, continuous conversational text string written phonetically in Romanized characters for easy Text-to-Speech generation.",
              },
            },
            required: ["detectedLanguage", "targetStyle", "translatedScript"],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error("No transcription or formatted response received from Gemini.");
      }

      res.json(JSON.parse(resultText));
    } catch (error: any) {
      console.error("Transcription service error:", error);
      const status = typeof error.status === "number" ? error.status : 500;
      res
        .status(status)
        .json({ error: error.message || "Unexpected error during transcription." });
    } finally {
      // Always clean up the uploaded file to avoid storage leaks
      if (uploadedFileName) {
        ai.files.delete({ name: uploadedFileName }).catch(() => {});
      }
    }
  }
);

// Text-to-Speech endpoint
app.post("/api/generate-tts", async (req, res) => {
  try {
    const { text, voice } = req.body;

    if (!text) {
      return res
        .status(400)
        .json({ error: "Text parameter is required for speech synthesis" });
    }
    if (!apiKey) {
      return res
        .status(500)
        .json({ error: "GEMINI_API_KEY environment variable is not configured." });
    }

    // Gemini TTS has an input token limit — truncate long scripts to ~4000 chars
    const MAX_TTS_CHARS = 4000;
    const ttsText = text.length > MAX_TTS_CHARS
      ? text.slice(0, MAX_TTS_CHARS) + "..."
      : text;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [
        {
          parts: [
            {
              text: `Read this script at a natural, casual, street-smart conversational pace: ${ttsText}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || "Kore" },
          },
        },
      },
    });

    // response.data is the SDK's built-in accessor for inline data across all parts
    const base64Audio = response.data;

    if (!base64Audio) {
      const finishReason = response.candidates?.[0]?.finishReason;
      throw new Error(
        finishReason && finishReason !== "STOP"
          ? `Gemini TTS blocked — finish reason: ${finishReason}. Check API quota or content policy.`
          : "Gemini TTS returned no audio data. Verify the API key has TTS access."
      );
    }

    res.json({ audioData: base64Audio, mimeType: "audio/pcm" });
  } catch (error: any) {
    console.error("Synthesizer service error:", error);
    res
      .status(500)
      .json({ error: error.message || "Unexpected error during audio synthesis." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `LingoCut backend running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode`
    );
  });
}

startServer();
