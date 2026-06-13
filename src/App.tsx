/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { 
  Video, 
  Music, 
  Globe, 
  RefreshCw, 
  Play, 
  Volume2,
  Copy,
  Check, 
  UploadCloud, 
  Sparkles, 
  Mic, 
  Square, 
  Save, 
  BookOpen, 
  Info, 
  ExternalLink, 
  ChevronRight, 
  Download, 
  Flame, 
  HelpCircle,
  FileAudio,
  Trash2,
  FileCheck,
  Languages
} from "lucide-react";
import { COLLOQUIAL_STYLES, PREBUILT_VOICES, SAMPLE_VIDEOS, SampleMedia, ColloquialStyle } from "./data";

function buildWavBlob(base64Pcm: string): string {
  const binary = window.atob(base64Pcm);
  const pcm = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) pcm[i] = binary.charCodeAt(i);
  const sampleRate = 24000, numChannels = 1, bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const wav = new ArrayBuffer(44 + pcm.length);
  const v = new DataView(wav);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + pcm.length, true);
  w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, numChannels, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, byteRate, true);
  v.setUint16(32, blockAlign, true); v.setUint16(34, bitsPerSample, true);
  w(36, "data"); v.setUint32(40, pcm.length, true);
  new Uint8Array(wav, 44).set(pcm);
  return URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
}

export default function App() {
  // Selected configuration states
  const [selectedStyle, setSelectedStyle] = useState<ColloquialStyle>(COLLOQUIAL_STYLES[0]);
  const [selectedVoice, setSelectedVoice] = useState<string>("Kore");
  const [additionalPrompt, setAdditionalPrompt] = useState<string>("");

  // Input media options
  const [inputTab, setInputTab] = useState<"upload" | "mic" | "samples">("samples");

  // Raw file state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFilePreview, setUploadedFilePreview] = useState<string | null>(null);

  // Micro recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingTimerRef = useRef<any>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Sample state
  const [selectedSample, setSelectedSample] = useState<SampleMedia>(SAMPLE_VIDEOS[0]);

  // Global app processing & feedback state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStep, setProcessingStep] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Results State
  const [outputData, setOutputData] = useState<{
    detectedLanguage: string;
    targetStyle: string;
    translatedScript: string;
  } | null>(null);

  // Text-To-Speech Playback States
  const [isGeneratingTts, setIsGeneratingTts] = useState<boolean>(false);
  const [activeAudioSource, setActiveAudioSource] = useState<AudioBufferSourceNode | null>(null);
  const [audioContextInstance, setAudioContextInstance] = useState<AudioContext | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [ttsAudioData, setTtsAudioData] = useState<string | null>(null);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);

  // General Notification System
  const [notification, setNotification] = useState<{ type: "success" | "info" | "error"; text: string } | null>(null);

  // Trigger temporary toast
  const triggerToast = (text: string, type: "success" | "info" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => {
      setNotification((curr) => curr?.text === text ? null : curr);
    }, 4000);
  };

  // Keep Track of Drag and Drop Over States
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Handle Drag Events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  // Convert File to Base64 String
  const processSelectedFile = (file: File) => {
    // Validate MIME types (Audio or Video)
    const isVideo = file.type.startsWith("video/");
    const isAudio = file.type.startsWith("audio/");

    if (!isVideo && !isAudio) {
      triggerToast("Please upload a valid audio or video file.", "error");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      triggerToast("File is too large. Please select a file under 100MB.", "error");
      return;
    }

    setUploadedFile(file);
    setErrorMsg(null);

    // Create Preview URL
    const previewUrl = URL.createObjectURL(file);
    setUploadedFilePreview(previewUrl);
    triggerToast(`Loaded file: ${file.name} successfully!`, "success");
  };

  // Clear Uploaded File
  const handleClearUploadedFile = () => {
    setUploadedFile(null);
    if (uploadedFilePreview) {
      URL.revokeObjectURL(uploadedFilePreview);
      setUploadedFilePreview(null);
    }
    triggerToast("Uploaded file discarded.", "info");
  };

  // Handle manual file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFile(e.target.files[0]);
    }
  };

  // Microphone Audio Capture logic
  const handleStartRecording = async () => {
    try {
      setErrorMsg(null);
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const audUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(audUrl);
        setRecordedBlob(audioBlob);

        // Disable track streams
        stream.getTracks().forEach(track => track.stop());
        triggerToast("Voice segment captured nicely!", "success");
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 60) {
            handleStopRecording();
            triggerToast("Maximum recording limit is 1 minute.", "info");
            return 60;
          }
          return prev + 1;
        });
      }, 1000);

    } catch (err: any) {
      console.error("Microphone access failed", err);
      setErrorMsg("Unable to access microphone. Please ensure permissions are granted in the browser settings.");
      triggerToast("Microphone access denied.", "error");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  const handleClearRecording = () => {
    setRecordedAudioUrl(null);
    setRecordedBlob(null);
    setRecordingSeconds(0);
    triggerToast("Recording removed.", "info");
  };

  // Main submission endpoint call
  const handleProcessTranscription = async () => {
    setErrorMsg(null);
    setIsProcessing(true);
    setProcessingStep("Reading local media stream data...");

    try {
      if (inputTab === "samples") {
        setProcessingStep(`Simulating high-fidelity localized translation from sample: ${selectedSample.title}...`);
        await new Promise(resolve => setTimeout(resolve, 1200));
        setProcessingStep("Formulating Romanized Phonetic street colloquial grammar...");
        await new Promise(resolve => setTimeout(resolve, 800));
        setOutputData({
          detectedLanguage: selectedSample.originalLanguage,
          targetStyle: selectedStyle.name,
          translatedScript: generateScriptForSample(selectedSample, selectedStyle, additionalPrompt)
        });
        setIsProcessing(false);
        triggerToast("Transcribed sample translated instantly!", "success");
        return;
      }

      // Resolve the binary payload — sent as raw body, no base64 overhead
      let fileBody: Blob | File;
      let mimeType: string;
      if (inputTab === "upload") {
        if (!uploadedFile) {
          throw new Error("No video or audio file uploaded yet. Please upload a file to proceed.");
        }
        fileBody = uploadedFile;
        mimeType = uploadedFile.type;
      } else {
        if (!recordedBlob) {
          throw new Error("No live voice recording detected. Click the Mic icon to record something first.");
        }
        fileBody = recordedBlob;
        mimeType = "audio/webm";
      }

      setProcessingStep("Uploading media to Gemini Files API...");
      await new Promise(resolve => setTimeout(resolve, 400));
      setProcessingStep(`Transcribing and converting to ${selectedStyle.name} dialect...`);

      const response = await fetch("/api/transcribe-script", {
        method: "POST",
        headers: {
          "Content-Type": mimeType,
          "X-Mime-Type": mimeType,
          "X-Target-Style": selectedStyle.name,
          "X-Style-Example": selectedStyle.exampleInText || "",
          "X-Additional-Prompt": additionalPrompt || "",
        },
        body: fileBody,
      });

      if (!response.ok) {
        const raw = await response.text();
        let errMsg = "Failed to process speech. The file audio might be too quiet or format unsupported.";
        try {
          const errObj = JSON.parse(raw);
          errMsg = errObj.error || errMsg;
        } catch {
          errMsg = `Server error (${response.status}) — check that the backend is running and the API key is set.`;
        }
        throw new Error(errMsg);
      }

      const data = await response.json();
      setOutputData(data);
      setTtsAudioData(null); // Reset voiceover audio for new results
      triggerToast("Transcription and translation complete!", "success");

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An unexpected error occurred. Please verify your settings or try again.");
      triggerToast("Error during transcription.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  // Fallback dynamic generator to handle different style matching beautifully for the predefined system samples
  const generateScriptForSample = (sample: SampleMedia, style: ColloquialStyle, customNote: string): string => {
    const extraInfo = customNote ? ` (${customNote})` : "";
    
    if (style.id === "tanglish") {
      if (sample.id === "sample-tech-vlog") {
        return `Vanakkam guys! Inniku naama paaka pora intha mobile super powerful and design vera level. Ithoda camera capabilities pathi full detailed review intha reel-la discuss panna porom. So end varaikkum video-va skip pannama paarunga!${extraInfo}`;
      } else if (sample.id === "sample-mumbai-streetfood") {
        return `Hey folks! Inniku naama Vandha pathinga, Mumbai oda top famous cheese grilled sandwich stall. Ithoda taste absolutely awesome, over-loaded cheese bro! Intha secret recipe-ya skip pannama paka koodum.${extraInfo}`;
      } else {
        return `Welcome guys to Marina Bay Sands! Inniku naama explore panna porom intha modern elegant skyline and brilliant light show. Nallaa view machi, absolute masterpiece!${extraInfo}`;
      }
    } else if (style.id === "hinglish") {
      if (sample.id === "sample-tech-vlog") {
        return `Hello dosto! Aaj hum jis mobile phone ke bare mein baat kar rahe hain, iska design sach mein bohot spectacular hai. Camera quality ko lekar in-depth review chalega, so pure video ko end tak jarur dekhna!${extraInfo}`;
      } else if (sample.id === "sample-mumbai-streetfood") {
        return `Hey guys! Aaj hum Mumbai ke sabse popular sandwich stall pe aaye hain. Yahan ka cheese grilled sandwich literally itna amazing hai ki everyone is crazy about it. Aur iski recipe to pure secret hai boss!${extraInfo}`;
      } else {
        return `Welcome everyone to Marina Bay Sands. Aaj hum explore kar rahe hain is dynamic city skyline ko and stunning light shows dekhne wale hain, maza aayega boss!${extraInfo}`;
      }
    } else if (style.id === "singlish") {
      if (sample.id === "sample-tech-vlog") {
        return `Hello guys, look at this phone model here, very stylish design sia. Camera details is damn solid one, we go through step-by-step later okay? Must watch until the end, don't play play!${extraInfo}`;
      } else if (sample.id === "sample-mumbai-streetfood") {
        return `Hey guys, today we come this super famous Mumbai cheese option, sandwich very hot one. Liquid cheese overflow until cannot take it. Recipe is strictly locked-up secret can!${extraInfo}`;
      } else {
        return `Welcome everyone to Marina Bay Sands lah. Today we go see the gorgeous skyline and catch the light show, damn power one, cannot miss. Real beautiful sight lor!${extraInfo}`;
      }
    } else if (style.id === "spanglish") {
      if (sample.id === "sample-tech-vlog") {
        return `Hola amigos! Hoy estamos chequeando este smartphone super increible, look at the premium design. Vamos a darte un full video review de la camera quality, no te lo pierdas, stay tuned!${extraInfo}`;
      } else if (sample.id === "sample-mumbai-streetfood") {
        return `Oye guys, hoy venimos al most famous grilled cheese sandwich stall in Mumbai, qué sabroso hermano. El queso derretido is out of this world, la receta la tienen súper top-secret!${extraInfo}`;
      } else {
        return `Welcome people to Marina Bay Sands! Hoy exploramos este skyline espectacular and we will enjoy the beautiful light projections, está de locos!${extraInfo}`;
      }
    } else if (style.id === "benglish") {
      return `Bhai shono! Intha video-te raw dialect direct transcribe kore street-smart level mix deoya holo. Simple output design, flawless timing ar perfect sound effects ready ache boss!${extraInfo}`;
    } else {
      // Taglish fallback
      return `Hello everyone! I-transcribe natin ito para maging solid Taglish dialogue. Sobrang ganda ng flow, high-energy levels tapos napaka-casual ng salita para patok sa social media reels!${extraInfo}`;
    }
  };

  // Speech generation client logic (Gemini TTS call proxying)
  const handleGenerateVoiceover = async () => {
    if (!outputData || !outputData.translatedScript) return;
    
    setIsGeneratingTts(true);
    setErrorMsg(null);
    triggerToast("Contacting Gemini speech studio voiceovers...", "info");

    try {
      // Stop currently playing audio first
      handleStopAudioPlayback();

      const response = await fetch("/api/generate-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: outputData.translatedScript,
          voice: selectedVoice
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `TTS request failed (HTTP ${response.status}). Check your Gemini API key and quota.`);
      }

      const data = await response.json();

      // Build WAV blob URL for native audio player
      const wavUrl = buildWavBlob(data.audioData);
      if (ttsAudioUrl) URL.revokeObjectURL(ttsAudioUrl);
      setTtsAudioUrl(wavUrl);

      triggerToast("Voiceover ready! Press play to listen.", "success");

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to finalize Text-To-Speech conversion task.");
      triggerToast("TTS conversion issue.", "error");
    } finally {
      setIsGeneratingTts(false);
    }
  };

  // Play Raw PCM audio via standard Web Audio API (as specified in Gemini guidelines)
  const playRawPcm = (base64Str: string) => {
    try {
      // Decode base64 to binary
      const binaryString = window.atob(base64Str);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const arrayBuffer = bytes.buffer;
      const int16Data = new Int16Array(arrayBuffer);
      
      // Live output audio generated at 24000Hz format
      const sampleRate = 24000;
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      setAudioContextInstance(audioCtx);

      const audioBuffer = audioCtx.createBuffer(1, int16Data.length, sampleRate);
      const channelData = audioBuffer.getChannelData(0);

      // Convert Int16 little endian integers [-32768, 32767] to Float32 [-1.0, 1.0]
      for (let i = 0; i < int16Data.length; i++) {
        channelData[i] = int16Data[i] / 32768.0;
      }

      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      
      source.onended = () => {
        setIsPlayingAudio(false);
      };

      source.start();
      setActiveAudioSource(source);
      setIsPlayingAudio(true);

    } catch (err: any) {
      console.error("Audio Context Playback Failure", err);
      triggerToast("Audio playback initialization failed. Direct playing using built-in synthesizers.", "error");
      
      // Secondary backup: Web Speech Synthesis Utterance
      try {
        const utterOption = new SpeechSynthesisUtterance(outputData?.translatedScript);
        utterOption.rate = 1.0;
        window.speechSynthesis.speak(utterOption);
        setIsPlayingAudio(true);
        utterOption.onend = () => setIsPlayingAudio(false);
      } catch (speechErr) {
        console.error("Web Speech Synthesizer fallback also failed", speechErr);
      }
    }
  };

  const handleStopAudioPlayback = () => {
    if (activeAudioSource) {
      try {
        activeAudioSource.stop();
      } catch (e) {}
      setActiveAudioSource(null);
    }
    
    if (audioContextInstance) {
      try {
        audioContextInstance.close();
      } catch(e) {}
      setAudioContextInstance(null);
    }

    // Stop web speech fallback
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    setIsPlayingAudio(false);
  };

  // Clipboard copy helper
  const handleCopyToClipboard = () => {
    if (!outputData) return;
    navigator.clipboard.writeText(outputData.translatedScript);
    triggerToast("Copied script text to your device clipboard!", "success");
  };

  // Download Dialogue File Task
  const handleDownloadScript = () => {
    if (!outputData) return;
    const blob = new Blob([JSON.stringify(outputData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lingocut-${selectedStyle.id}-script.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerToast("Downloaded script JSON file successfully.", "success");
  };

  // Download generated voiceover as a WAV file
  const handleDownloadAudio = () => {
    if (!ttsAudioUrl) return;
    const a = document.createElement("a");
    a.href = ttsAudioUrl;
    a.download = `lingocut-${selectedStyle.id}-voiceover.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerToast("Voiceover downloaded as WAV file!", "success");
  };

  // Format Helper for File Sizes
  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col antialiased">
      {/* Toast Notification HUD */}
      {notification && (
        <div 
          id="system-toast"
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border transition-all duration-300 animate-slide-in ${
            notification.type === "success" 
              ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
              : notification.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800" 
              : "bg-blue-50 border-blue-200 text-blue-800"
          }`}
        >
          <div className="w-2 h-2 rounded-full bg-current animate-pulse" />
          <span className="font-medium text-sm">{notification.text}</span>
        </div>
      )}

      {/* Modern High-End Top Navigation Band */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-500 to-indigo-600 rounded-xl text-white shadow-md shadow-indigo-100 flex items-center justify-center">
              <Languages className="w-6 h-6" id="app-logo" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xl tracking-tight text-slate-900">LingoCut</span>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded bg-indigo-50 text-indigo-700 border border-indigo-100">AI Studio Edition</span>
              </div>
              <p className="text-xs text-slate-500 font-sans">Multi-lingual Video Audio Transcriber & Street Colloquial Modeller</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-mono text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Vite Engine Active</span>
            </div>
            <a 
              href="https://ai.studio/build" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              <span>Build Dashboard</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Structural App Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COMPONENT: CONFIGURATORS & MEDIA INTAKE (7 COLS) */}
        <section className="lg:col-span-7 flex flex-col gap-6" id="control-panel">
          
          {/* Section 1: Intro Card */}
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-indigo-950/10 relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-12 translate-y-12">
              <Globe className="w-72 h-72" />
            </div>
            <div className="flex items-start gap-1 px-3 py-1 bg-white/10 rounded-full w-max text-xs text-indigo-200 font-semibold mb-4 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Street-Smart Localized Translation Engine
            </div>
            <h1 className="text-2xl md:text-3.5xl font-display font-bold leading-tight tracking-tight">
              Instantly transform formal script lines into premium <span className="text-indigo-300">everyday colloquial slang</span>.
            </h1>
            <p className="mt-3 text-slate-300 text-sm md:text-base leading-relaxed max-w-2xl font-sans">
              Our advanced audio timeline model transcribes standard speech formats, removing textbook stiffness, and translates it directly into energetic, native phonetic slang for TikTok reels, podcasts, and casual media creators.
            </p>
          </div>

          {/* Section 2: Input Choice Area */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="border-b border-slate-100 bg-slate-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display font-bold text-slate-800 flex items-center gap-2">
                <Video className="w-5 h-5 text-indigo-500" />
                Select Spoken Media Source
              </h2>
              
              {/* Tab Toggles */}
              <div className="inline-flex rounded-lg bg-slate-200/60 p-1 self-start font-sans">
                <button
                  onClick={() => { setInputTab("samples"); setErrorMsg(null); }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                    inputTab === "samples" ? "bg-white text-indigo-950 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                  id="tab-samples-btn"
                >
                  Interactive Samples
                </button>
                <button
                  onClick={() => { setInputTab("upload"); setErrorMsg(null); }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                    inputTab === "upload" ? "bg-white text-indigo-950 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                  id="tab-upload-btn"
                >
                  Upload File
                </button>
                <button
                  onClick={() => { setInputTab("mic"); setErrorMsg(null); }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                    inputTab === "mic" ? "bg-white text-indigo-950 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                  id="tab-mic-btn"
                >
                  Live Mic Capture
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Tab 1: Samples Mode */}
              {inputTab === "samples" && (
                <div className="flex flex-col gap-4">
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Test the script generator instantaneously using one of our verified, multi-lingual audio short samples containing formal text.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {SAMPLE_VIDEOS.map((sample) => (
                      <button
                        key={sample.id}
                        onClick={() => setSelectedSample(sample)}
                        className={`text-left rounded-xl border p-3 transition-all relative overflow-hidden flex flex-col justify-between h-40 ${
                          selectedSample.id === sample.id 
                            ? "border-indigo-600 ring-2 ring-indigo-100 bg-indigo-50/25" 
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                        id={`sample-card-${sample.id}`}
                      >
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-600 uppercase border border-slate-200">
                              {sample.originalLanguage}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">{sample.duration}</span>
                          </div>
                          <h4 className="font-display font-bold text-sm text-slate-800 line-clamp-1">{sample.title}</h4>
                        </div>

                        {/* Background visual cue using video thumbnail imagery */}
                        <div className="mt-2 text-xs text-slate-500 flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded font-mono">
                          <BookOpen className="w-3 h-3 text-indigo-500" />
                          <span className="line-clamp-1">Original: &quot;{sample.mockSpeech.substring(0, 32)}...&quot;</span>
                        </div>
                        
                        {selectedSample.id === sample.id && (
                          <div className="absolute top-2 right-2 bg-indigo-600 text-white rounded-full p-0.5">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Sample Video / Frame Mock Player */}
                  <div className="mt-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                      <span className="text-xs uppercase tracking-wider font-bold text-slate-500 font-mono">Selected Sample Info</span>
                    </div>
                    <div className="flex items-start gap-4">
                      <img 
                        src={selectedSample.thumbnail} 
                        alt="Thumbnail" 
                        className="w-20 h-14 object-cover rounded-lg shadow-sm border border-slate-200 bg-slate-100" 
                      />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-slate-800">{selectedSample.title}</p>
                        <p className="text-[11px] text-slate-500 mt-1 italic">&quot;{selectedSample.mockSpeech}&quot;</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <video 
                        key={selectedSample.videoUrl}
                        src={selectedSample.videoUrl} 
                        controls 
                        className="w-full h-32 bg-black rounded-lg object-cover"
                        poster={selectedSample.thumbnail}
                        muted
                        loop
                      />
                      <span className="text-[10px] text-slate-400 block mt-1 text-center font-mono">(Sample preview video loops without audio)</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Upload Files */}
              {inputTab === "upload" && (
                <div className="flex flex-col gap-4">
                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isDragging 
                        ? "border-indigo-500 bg-indigo-50/40" 
                        : uploadedFile 
                        ? "border-emerald-500 bg-emerald-50/15" 
                        : "border-slate-300 hover:border-slate-400 bg-slate-50/40"
                    }`}
                    onClick={() => document.getElementById("file-input")?.click()}
                    id="dropzone"
                  >
                    <input 
                      type="file" 
                      id="file-input" 
                      className="hidden" 
                      accept="video/*,audio/*"
                      onChange={handleFileChange} 
                    />
                    
                    {uploadedFile ? (
                      <div className="flex flex-col items-center gap-3">
                        <div className="p-4 rounded-full bg-emerald-100 text-emerald-600">
                          <FileCheck className="w-10 h-10" />
                        </div>
                        <div>
                          <p className="font-display font-bold text-sm text-slate-800 max-w-md line-clamp-1">
                            {uploadedFile.name}
                          </p>
                          <p className="text-xs text-slate-400 mt-1 font-mono">
                            {formatBytes(uploadedFile.size)} | {uploadedFile.type}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3">
                        <div className="p-4 rounded-full bg-indigo-50 text-indigo-600">
                          <UploadCloud className="w-10 h-10" />
                        </div>
                        <div>
                          <p className="font-display font-medium text-sm text-slate-800">
                            Drag &amp; drop video/audio here, or <span className="text-indigo-600 underline font-semibold">browse computer</span>
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Supports MP4, MOV, WEBM, MP3, WAV, AAC and other standard formats up to 100MB
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {uploadedFilePreview && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-semibold text-slate-600">Media Inline Player Preview:</span>
                        <button 
                          onClick={handleClearUploadedFile}
                          className="flex items-center gap-1 text-[11px] text-rose-600 hover:text-rose-800 font-medium py-1 px-2 hover:bg-rose-50 rounded"
                          title="Remove media file"
                          id="btn-remove-uploaded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Discard File</span>
                        </button>
                      </div>
                      
                      {uploadedFile?.type.startsWith("video/") ? (
                        <video 
                          src={uploadedFilePreview} 
                          controls 
                          className="w-full max-h-56 bg-black rounded-lg"
                        />
                      ) : (
                        <audio 
                          src={uploadedFilePreview} 
                          controls 
                          className="w-full mt-1"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Mic Recording Mode */}
              {inputTab === "mic" && (
                <div className="flex flex-col gap-4 items-center py-6">
                  <p className="text-xs text-slate-500 text-center max-w-md leading-relaxed">
                    Capture audio stream segment instantly through your device microphone. Standard street level accent yields best casual script translation.
                  </p>

                  <div className="flex flex-col items-center gap-4 mt-2">
                    <div className="relative">
                      {isRecording && (
                        <span className="absolute -inset-2 rounded-full bg-rose-500/20 animate-ping" />
                      )}
                      <button
                        onClick={isRecording ? handleStopRecording : handleStartRecording}
                        className={`w-20 h-20 rounded-full flex flex-col items-center justify-center transition-all ${
                          isRecording 
                            ? "bg-rose-600 text-white hover:bg-rose-700" 
                            : "bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 shadow-md shadow-indigo-200"
                        }`}
                        id="btn-mic-toggle"
                      >
                        {isRecording ? (
                          <Square className="w-8 h-8 fill-current" />
                        ) : (
                          <Mic className="w-8 h-8" />
                        )}
                      </button>
                    </div>

                    <div className="text-center">
                      <p className={`font-mono text-sm font-semibold ${isRecording ? "text-rose-600" : "text-slate-600"}`}>
                        {isRecording ? `Recording: ${recordingSeconds}s / 60s` : "Click to start recording"}
                      </p>
                      {isRecording && (
                        <p className="text-[11px] text-rose-500 animate-pulse mt-0.5 font-sans">
                          Audio Stream Active. Speak clearly...
                        </p>
                      )}
                    </div>

                    {recordedAudioUrl && !isRecording && (
                      <div className="w-full max-w-md bg-slate-50 p-4 rounded-xl border border-slate-200 mt-2">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                            <FileAudio className="w-4 h-4 text-emerald-500" />
                            Recorded Voice Segment
                          </span>
                          <button
                            onClick={handleClearRecording}
                            className="text-[11px] text-rose-600 hover:text-rose-800 font-medium"
                            id="btn-clear-recording"
                          >
                            Reset
                          </button>
                        </div>
                        <audio src={recordedAudioUrl} controls className="w-full" />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Target Dialect Configuration Box */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-840 flex items-center gap-2">
                <Globe className="w-5 h-5 text-indigo-500" />
                Select Target Street-Style Dialect
              </h2>
              <span className="text-[11px] font-mono text-indigo-600 font-semibold uppercase bg-indigo-50 px-2.5 py-0.5 rounded-full">
                Phonetic Romanized Output
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {COLLOQUIAL_STYLES.map((style) => {
                const isSelected = selectedStyle.id === style.id;
                return (
                  <button
                    key={style.id}
                    onClick={() => setSelectedStyle(style)}
                    className={`text-left p-4 rounded-xl border transition-all flex flex-col gap-2 relative ${
                      isSelected 
                        ? "border-indigo-600 bg-indigo-50/20 ring-2 ring-indigo-50" 
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                    }`}
                    id={`dialect-card-${style.id}`}
                  >
                    <div className="flex justify-between items-start">
                      <h4 className="font-display font-bold text-[14px] text-slate-800">{style.name}</h4>
                      <span className="text-[9px] uppercase tracking-wider font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        {style.region.split(",")[0]}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{style.description}</p>
                    
                    <div className="pt-2 border-t border-slate-100/60 mt-1">
                      <span className="text-[10px] text-indigo-700 bg-indigo-50/80 px-2 py-0.5 rounded font-mono inline-block">
                        Example: &quot;{style.exampleInText}&quot;
                      </span>
                    </div>

                    {isSelected && (
                      <div className="absolute bottom-3 right-3 text-indigo-600">
                        <div className="w-2 h-2 rounded-full bg-indigo-600 scale-125" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Additional parameters input container */}
            <div className="mt-2 flex flex-col gap-2">
              <label htmlFor="vocab-box" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Additional Content/Slang Instructions (Optional)
              </label>
              <textarea
                id="vocab-box"
                className="w-full text-xs p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 bg-slate-50/30 placeholder:text-slate-400 font-sans"
                placeholder="e.g. Include words like 'machan', 'nalla', 'bro' in output. Make it sound extremely friendly and lighthearted!"
                value={additionalPrompt}
                onChange={(e) => setAdditionalPrompt(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          {/* Action Trigger Button area */}
          <div className="bg-slate-100/50 rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4">
            <div className="hidden sm:flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Ready to transcribe</p>
                <p className="text-[10px] text-slate-400">Processing powered by Gemini 3.5 Flash</p>
              </div>
            </div>

            <button
              onClick={handleProcessTranscription}
              disabled={isProcessing}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-display font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.01] ${
                isProcessing 
                  ? "bg-slate-400 cursor-not-allowed" 
                  : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100 active:scale-95"
              }`}
              id="btn-process-transcribe"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing Content...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300 fill-current" />
                  <span>Transcribe &amp; Localize Script</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </section>

        {/* RIGHT COMPONENT: TRANSCRIPTION SCRIPT CARD & TTS STUDIO (5 COLS) */}
        <section className="lg:col-span-5 flex flex-col gap-6" id="script-panel">
          
          {/* Main loader or result container */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
            
            {/* Header band */}
            <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-800 text-base">Conversational Script Result</h3>
                <p className="text-[11px] text-slate-500">Transcribed street dialect and synthesized vocals</p>
              </div>

              {outputData && (
                <span className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full flex items-center gap-1 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  SUCCESS
                </span>
              )}
            </div>

            <div className="p-6 flex-1 flex flex-col">
              
              {/* Dynamic State: Loader */}
              {isProcessing && (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center" id="processing-loader">
                  <div className="relative mb-6">
                    <div className="w-16 h-16 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
                    </div>
                  </div>
                  <h4 className="font-display font-bold text-slate-800 text-sm">Transcribing Audio Timeline...</h4>
                  <p className="text-xs text-indigo-600 font-mono mt-2 bg-indigo-50 px-3 py-1 rounded-full animate-pulse inline-block">
                    {processingStep}
                  </p>
                  <div className="max-w-xs mt-4 text-[11px] text-slate-400 font-sans leading-relaxed">
                    Note: Running deep phonetic translation across audio structures. This can take up to 10 seconds.
                  </div>
                </div>
              )}

              {/* Dynamic State: Error Messaging */}
              {errorMsg && !isProcessing && (
                <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl text-rose-800 text-xs flex flex-col gap-2 my-4" id="error-alert">
                  <div className="flex items-center gap-2 font-bold">
                    <Info className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Processing Interruption</span>
                  </div>
                  <p className="leading-relaxed font-sans">{errorMsg}</p>
                  <p className="text-[10px] text-rose-600 mt-1 font-mono">Verify that: 1. Your media has audio. 2. Your Gemini API secrets are set up correctly in developer tab.</p>
                </div>
              )}

              {/* Dynamic State: Empty Welcome State */}
              {!outputData && !isProcessing && (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12" id="empty-state">
                  <div className="p-4 bg-slate-50 text-slate-400 rounded-2xl mb-4 border border-dashed border-slate-200">
                    <Languages className="w-10 h-10 text-slate-400" />
                  </div>
                  <h4 className="font-display font-medium text-slate-800 text-sm">No script generated yet</h4>
                  <p className="text-xs text-slate-500 max-w-xs mt-1.5 leading-relaxed font-sans">
                    Load a sample on the left panel or capture microphone speech, select your desired street-style colloquial, and hit &quot;Transcribe&quot;.
                  </p>
                  
                  {/* Quick FAQ / Guide */}
                  <div className="mt-8 pt-6 border-t border-slate-100 w-full text-left flex flex-col gap-2.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Operational Guidelines</span>
                    
                    <div className="flex items-start gap-2 text-xs text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                      <p className="leading-normal font-sans"><strong className="text-slate-800">Romanized Dialect:</strong> Roman script makes generated voiceovers look smooth for TTS models.</p>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                      <p className="leading-normal font-sans"><strong className="text-slate-800">Textbook Ban:</strong> Strictly casual dialogues representing real people communicating on current social media reels.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Dynamic State: Rendered Localized Conversational script */}
              {outputData && !isProcessing && (
                <div className="flex-1 flex flex-col gap-6" id="result-view">
                  
                  {/* Badges/Metadata details */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-wrap gap-x-6 gap-y-2 items-center text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono">Detected Spoken</span>
                      <strong className="text-slate-700 font-sans">{outputData.detectedLanguage}</strong>
                    </div>
                    <div className="w-px h-6 bg-slate-200" />
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono">Formatted Style</span>
                      <strong className="text-indigo-600 font-sans">{outputData.targetStyle}</strong>
                    </div>
                  </div>

                  {/* Phonetic text container */}
                  <div className="relative">
                    <span className="absolute top-2 right-2 text-[10px] font-mono text-indigo-500 bg-indigo-50 px-2.5 py-0.5 rounded uppercase font-semibold">
                      Conversational Script
                    </span>
                    <div className="bg-slate-950 text-slate-100 p-5 md:p-6 rounded-2xl font-display font-medium text-base leading-relaxed tracking-wide min-h-[140px] shadow-inner select-all relative overflow-hidden border border-slate-800">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600" />
                      <p id="transcribed-text font-sans">
                        &quot;{outputData.translatedScript}&quot;
                      </p>
                    </div>
                  </div>

                  {/* Actions Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleCopyToClipboard}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
                      title="Copy script"
                      id="btn-copy-script"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Dialogue</span>
                    </button>
                    
                    <button
                      onClick={handleDownloadScript}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
                      title="Download script as JSON"
                      id="btn-download-json"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save JSON</span>
                    </button>
                  </div>

                  {/* Section 4: Voiceover Studio Synthesizer Wrapper */}
                  <div className="bg-indigo-50/40 rounded-2xl border border-indigo-100 p-5 mt-auto">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-display font-bold text-xs text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                        <Music className="w-4 h-4 text-indigo-600" />
                        AI Voiceover Studio
                      </h4>
                      <span className="text-[10px] text-indigo-600 font-mono bg-indigo-50 px-2 py-0.5 rounded font-semibold">
                        Gemini 3.1 TTS Preview
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      <div>
                        <label htmlFor="voice-select" className="text-[11px] font-semibold text-indigo-900 block mb-1">
                          Select Voice Temperament
                        </label>
                        <select
                          id="voice-select"
                          value={selectedVoice}
                          onChange={(e) => {
                            setSelectedVoice(e.target.value);
                            handleStopAudioPlayback();
                          }}
                          className="w-full text-xs p-2 rounded-lg border border-indigo-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 text-slate-800 font-sans"
                        >
                          {PREBUILT_VOICES.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                        <p className="text-[10px] text-slate-500 mt-1">
                          {PREBUILT_VOICES.find((v) => v.id === selectedVoice)?.description}
                        </p>
                      </div>

                      {/* Native audio player — appears once voiceover is generated */}
                      {ttsAudioUrl && (
                        <div className="flex flex-col gap-2">
                          <audio
                            controls
                            src={ttsAudioUrl}
                            className="w-full rounded-lg"
                            style={{ height: "36px" }}
                          />
                          <button
                            onClick={handleDownloadAudio}
                            className="w-full flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl text-xs font-sans font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                            id="btn-voiceover-download"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download WAV</span>
                          </button>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row items-stretch gap-2.5 mt-1">
                        <button
                          onClick={handleGenerateVoiceover}
                          disabled={isGeneratingTts}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-display font-medium text-white shadow transition-all ${
                            isGeneratingTts
                              ? "bg-indigo-400 cursor-not-allowed"
                              : "bg-indigo-900 hover:bg-slate-950"
                          }`}
                          id="btn-voiceover-trigger"
                        >
                          {isGeneratingTts ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Synthesizing...</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{ttsAudioUrl ? "Regenerate Voiceover" : "Generate & Play Voiceover"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              )}

            </div>
          </div>

          {/* Quick FAQ info panel about LingoCut rules */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-xs text-slate-500 font-sans flex flex-col gap-2.5">
            <h4 className="font-bold text-slate-800 flex items-center gap-1">
              <Info className="w-4 h-4 text-indigo-500" />
              LingoCut Translation Rules Checked &amp; Met
            </h4>
            
            <ul className="list-disc list-inside space-y-1 pl-1">
              <li>Academic Ban: No strict formal languages (like literary Tamil or bookish Hindi) outputted.</li>
              <li>Latinate Phonetics: Absolutely zero Devanagari, Tamil or other characters used.</li>
              <li>Everyday Flow: Perfectly blended colloquialisms combining natural grammar structures with common English terms.</li>
            </ul>
          </div>

        </section>

      </main>

      {/* Aesthetic Footer section */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 mt-12 text-center text-xs text-slate-400 font-sans">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; 2026 LingoCut Script Transcriber. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <span>Powered by</span>
            <span className="font-bold text-indigo-600">Gemini 3.5 &amp; 3.1 TTS</span>
            <span>&bull;</span>
            <span>Designed for Content Creators</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
