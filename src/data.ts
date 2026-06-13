export interface ColloquialStyle {
  id: string;
  name: string;
  region: string;
  description: string;
  exampleInText: string;
}

export interface SampleMedia {
  id: string;
  title: string;
  duration: string;
  originalLanguage: string;
  targetStyle: string;
  thumbnail: string;
  videoUrl: string;
  mockSpeech: string;
  mockOutput: {
    detectedLanguage: string;
    targetStyle: string;
    translatedScript: string;
  };
}

export const COLLOQUIAL_STYLES: ColloquialStyle[] = [
  {
    id: "tanglish",
    name: "Tanglish (Tamil + English)",
    region: "Chennai & Tamil Nadu street-style",
    description: "Tamil grammar structure blended with English business, tech, and social media terms. Signature tags: 'da', 'ra', 'machi', 'bro', 'pa', 'na'.",
    exampleInText: "Da, seriously EA exam 4 months la mudikka try panriya? Some coaching la 4 to 6 months solranga, but full time study panna realistic-a 8 to 10 months aagalaam ra. Work panna parallela pottana, oru varusham plus kooda aagalaam da. Fast track promises-a nambadha bro, practical-a plan pottutu start pannu."
  },
  {
    id: "hinglish",
    name: "Hinglish (Hindi + English)",
    region: "Delhi / Mumbai high-casual",
    description: "Smooth mixing of casual Hindi conversational phrasing with English corporate and technical jargon. Tags: 'yaar', 'bro', 'boss', 'na', 'toh'.",
    exampleInText: "Yaar, seriously EA exam 4 months mein complete karna try kar raha hai kya? Kuch coaching wale 4 to 6 months bolte hain, but full time study karo toh realistically 8 to 10 months lagenge bro. Saath mein kaam karo toh ek saal bhi lag sakta hai. Blind faith mat karo fast track promises pe, practical plan bana ke shuru karo."
  },
  {
    id: "kanglish",
    name: "Kanglish (Kannada + English)",
    region: "Bengaluru tech & youth crowd",
    description: "Bengaluru's signature blend — Kannada sentence flow with heavy English tech and lifestyle terms. Signature tags: 'guru', 'le', 'kano', 'bidi', 'ide'.",
    exampleInText: "Guru, ee EA exam 4 months la complete maadakke try maadtidiya? Kela coaching centres 4 to 6 months anta quote maadtare, but full time study maadidre realistic-a 8 to 10 months aagatte le. Work parallel-a maadidre, one year plus kuda stretch aagatte kano. Fast track promises nambadha guru, practical plan haaki start maadu."
  },
  {
    id: "tenglish",
    name: "Tenglish (Telugu + English)",
    region: "Hyderabad & Andhra street talk",
    description: "Hyderabadi Telugu mixed with English — energetic and casual. Signature tags: 'ra', 'le', 'ga', 'kada', 'ante', 'bro'.",
    exampleInText: "Ra, nuvvu EA exam 4 months lo complete cheyyadaniki try chestunnav ra? Chala coaching centres 4 to 6 months antunnaru le, but full time study cheste realistic-ga 8 to 10 months avutundi kada. Work parallel-ga chesthe, one year plus avutundi ra. Blind-ga fast track promises nambaku, practical plan petti start cheyyi."
  },
  {
    id: "manglish",
    name: "Manglish (Malayalam + English)",
    region: "Kerala & Kochi casual talk",
    description: "Kerala's internet-native mix — Malayalam grammar with English nouns, using 'machan', 'alle', 'aano', 'ketto', 'mone' naturally.",
    exampleInText: "Machan, EA exam 4 months il complete cheyyaan try cheyyuva aano? Chaila coaching centres 4 to 6 months anu parayunne, but full time study cheythal realistic-a 8 to 10 months aakum alle. Work parallel ayi cheythal, one year plus aakum ketto. Fast track promises kandupidikkaruthu machan, practical aayi plan idaane."
  },
  {
    id: "gujlish",
    name: "Gujlish (Gujarati + English)",
    region: "Ahmedabad, Surat & Vadodara youth",
    description: "Gujarati youth talk — commerce-meets-casual street energy. Signature tags: 'yaar', 'bhai', 'ne', 'che', 'haa to', 'kem'.",
    exampleInText: "Yaar, EA exam 4 months ma complete karva try kare che? Keta coaching wala 4 to 6 months kehta hoy, but full time study karo to realistic-ma 8 to 10 months lagse bhai. Parallel kaam karva nu hoy to, one year plus pan lagse ne. Fast track promises par blindly trust na karo yaar, practical plan banavi ne start karo."
  },
  {
    id: "benglish",
    name: "Benglish (Bengali + English)",
    region: "Kolkata & Dhaka collegiate talk",
    description: "Blends street Bengali slang with upbeat English conversational vocab. Tags: 'bhai', 're', 'ki re', 'thik ache', 'dada', 'boro beshi'.",
    exampleInText: "Bhai, EA exam 4 months e complete korte try korchi? Kichhuta coaching centre 4 to 6 months bolche, but full time study korle realistic-e 8 to 10 months lagbe re. Sathe kaaaj korle, one year plus o lage jete pare. Fast track promise-e blindly trust korish na, practical plan kore shuru kor bhai."
  },
  {
    id: "singlish",
    name: "Singlish (Singaporean English)",
    region: "Singapore streets & kopitiams",
    description: "Famous local blend incorporating Hokkien, Malay, Tamil, and English particles like 'lah', 'leh', 'lor', 'sia', 'can'.",
    exampleInText: "You just transcribe this video script proper can already, don't worry about standard formal English lah. Make it sound like real street talk, very natural one lor."
  },
  {
    id: "spanglish",
    name: "Spanglish (Spanish + English)",
    region: "US Border & metro centers",
    description: "Seamlessly switching back and forth between casual Spanish and high-frequency English nouns and verbs.",
    exampleInText: "Oye, transcribe este video y hazlo bien natural, bien street-style para las redes sociales. Que suene autentico, not too formal."
  },
  {
    id: "taglish",
    name: "Taglish (Tagalog + English)",
    region: "Manila urban millennials",
    description: "Energetic mix of Tagalog conversational structures and modern English code-switching.",
    exampleInText: "Grabe, paki-transcribe naman nung video tapos translate natin into street-style Taglish para mas patok sa social media. Keep it real, walang formal formal."
  }
];

export const PREBUILT_VOICES = [
  { id: "Kore", name: "Kore (Bright Female)", description: "Energetic, clear, and modern sounding. Great for social media reels." },
  { id: "Zephyr", name: "Zephyr (Friendly Male)", description: "Warm, smooth, and street-smart baritone." },
  { id: "Puck", name: "Puck (Playful Youth)", description: "High-spirited, casual, and fast-paced narrator style." },
  { id: "Fenrir", name: "Fenrir (Rich Deep Male)", description: "Reassuring, deep, and corporate-street sophisticated voice." },
  { id: "Charon", name: "Charon (Balanced Neutral)", description: "Calm, objective, with clear enunciation for script reading." }
];

export const SAMPLE_VIDEOS: SampleMedia[] = [
  {
    id: "sample-tech-vlog",
    title: "1. Chennai Tech Meetup Reel",
    duration: "0:24",
    originalLanguage: "Tamil",
    targetStyle: "Tanglish (Tamil + English)",
    thumbnail: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500&auto=format&fit=crop&q=60",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-man-holding-his-smartphone-with-a-blue-screen-40149-large.mp4",
    mockSpeech: "வணக்கம் நண்பர்களே, இன்றைக்கு நாங்க பார்த்துக்கிட்டு இருக்கிற இந்த மொபைல் போன் ரொம்ப அற்புதமான டிசைன். இதோட கேமரா குவாலிட்டி பத்தி நாம இன்னைக்கு டீடைல்டா ரிவ்யூ பண்ண போறோம். கடைசி வரைக்கும் வீடியோவை பாருங்க.",
    mockOutput: {
      detectedLanguage: "Tamil",
      targetStyle: "Tanglish (Tamil + English)",
      translatedScript: "Vanakkam guys! Inniku naama paaka pora intha mobile super powerful and design vera level. Ithoda camera capabilities pathi full detailed review intha reel-la discuss panna porom. So end varaikkum video-va skip pannama paarunga!"
    }
  },
  {
    id: "sample-mumbai-streetfood",
    title: "2. Mumbai Food Stall Review",
    duration: "0:18",
    originalLanguage: "Hindi",
    targetStyle: "Hinglish (Hindi + English)",
    thumbnail: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?w=500&auto=format&fit=crop&q=60",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-serving-food-to-a-customer-in-a-food-truck-42408-large.mp4",
    mockSpeech: "हे दोस्तों! आज हम मुंबई के सबसे मशहूर सैंडविच स्टाल पर आए हैं। यहाँ का चीज़ ग्रिल्ड सैंडविच इतना बढ़िया है कि सब लोग दीवाने हैं। इसकी रेसिपी बिल्कुल सीक्रेट है।",
    mockOutput: {
      detectedLanguage: "Hindi",
      targetStyle: "Hinglish (Hindi + English)",
      translatedScript: "Hey guys! Aaj hum Mumbai ke sabse popular sandwich stall pe aaye hain. Yahan ka cheese grilled sandwich literally itna amazing hai ki everyone is crazy about it. Aur iski recipe to pure secret hai boss!"
    }
  },
  {
    id: "sample-singapore-travel",
    title: "3. Marina Bay Vlog Short",
    duration: "0:21",
    originalLanguage: "English (Formal)",
    targetStyle: "Singlish (Singaporean English)",
    thumbnail: "https://images.unsplash.com/photo-1525625293386-3fb0172b35e9?w=500&auto=format&fit=crop&q=60",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-young-man-with-a-laptop-looking-at-something-in-the-city-43283-large.mp4",
    mockSpeech: "Welcome everyone to Marina Bay Sands. Today we are exploring the magnificent skyline and experiencing the brilliant light show. It is truly a beautiful sight.",
    mockOutput: {
      detectedLanguage: "English (Singaporean)",
      targetStyle: "Singlish (Singaporean English)",
      translatedScript: "Welcome everyone to Marina Bay Sands lah. Today we go see the gorgeous skyline and catch the light show, damn power one, cannot miss. Real beautiful sight lor!"
    }
  }
];
