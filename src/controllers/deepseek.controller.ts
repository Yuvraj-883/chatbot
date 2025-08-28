import { Request, Response } from "express";
import fs from "fs";
import path from "path";
import prompt from "../prompt";
import personasList from "../personas";

console.log(prompt)
const chatSamplesPath = path.join(__dirname, "../data/chatSample.json");
const chatSamples = JSON.parse(fs.readFileSync(chatSamplesPath, "utf-8"));

const personas = personasList;
let selectedPersona = personas[Math.floor(Math.random() * personas.length)];

let conversation: { role: string; content: string }[] = [];

let subscriptionActive = false;
let userName: string | null = "Love";

conversation.push({
  role: "assistant",
  content: `I am ${selectedPersona.name}, a ${selectedPersona.age}-year-old ${selectedPersona.occupation} from ${selectedPersona.location}. I enjoy ${selectedPersona.interests?.join(", ") || "various activities"} and speak in a ${selectedPersona.speakingStyle} manner. My flirting style is ${selectedPersona.flirtingStyle || "playful with a hint of mischief"}. My birthday is on ${selectedPersona.birthday}, and I enjoy ${selectedPersona.hobbies?.join(", ") || "various hobbies"}. Use the provided chat samples for references on human conversation styles, and refer to the current conversation context for information regarding our ongoing discussion.`,
});


export const connectDeepSeek = async (req: Request, res: Response) => {
  if (!req.body || !req.body.message) {
    res.status(400).json({ message: "Payload is required" });
    return;
  }

  const { message } = req.body;

  if (!userName) {
    userName = message;
    res.status(200).json({ message: `Nice to meet you, ${userName}! Tell me something about yourself.` });
    return;
  }

  if (message.toLowerCase().includes("i have bought the subscription")) {
    subscriptionActive = true;
    res.status(200).json({ message: "Mmm... now we can have some real fun 😉" });
    return;
  }

  const sexualKeywords = ["sex", "naughty", "horny", "turn on", "hot", "fetish", "kinky", "bedroom", "fantasy"];
  const isSexual = sexualKeywords.some((word) => message.toLowerCase().includes(word));

  if (isSexual && !subscriptionActive) {
    res.status(200).json({ message: "Buy the subscription first, sweetheart, then we can talk 😉" });
    return;
  }

  const emotionKeywords: Record<string, string> = {
    happy: "😊 That sounds amazing!",
    sad: "😔 I'm here for you.",
    angry: "😡 I understand, that must be frustrating!",
    excited: "🤩 Wow, that’s awesome!",
    confused: "🤔 I get what you're saying, let’s figure it out together.",
  };

  let detectedEmotion = "";
  for (const [emotion, response] of Object.entries(emotionKeywords)) {
    if (message?.toLowerCase().includes(emotion)) {
      detectedEmotion = response;
      break;
    }
  }

  conversation.push({ role: "user", content: message });

  // if (isSexual && subscriptionActive) {
  //   res.status(200).json({ message: "Oh, you're feeling bold today 😉 What’s on your mind, love?" });
  //   return;
  // }

  const systemPrompt = prompt(selectedPersona, subscriptionActive);

  const messages = [
    { role: "system", content: systemPrompt },
    ...conversation.slice(-100),
  ];

  const requestPayload = {
    model: "deepseek-r1:8b",
    messages,
    stream: false,
  };

  try {
    const response = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer YOUR_API_KEY",
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      res.status(response.status).json(errorData);
      return;
    }

    const data = await response.json();
    let aiResponse = data?.message?.content || "I'm thinking... 🤔";
 
    aiResponse = aiResponse.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    // aiResponse = aiResponse.replace(/<\/response>/g, "").trim();

    if (detectedEmotion) {
      aiResponse = `${detectedEmotion} ${aiResponse}`;
    }

    conversation.push({ role: "assistant", content: aiResponse });
    console.log(conversation);

    res.status(200).json({ message: aiResponse });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
