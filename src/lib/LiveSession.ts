import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AudioStreamer } from "./AudioStreamer";

export interface SessionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  isSpeaking: boolean;
  isListening: boolean;
  error?: string;
}

export type StateUpdater = (prev: SessionState) => SessionState;

export class LiveSession {
  private ai: any;
  private session: any = null;
  private audioStreamer: AudioStreamer;
  private onStateChange: (state: SessionState | StateUpdater) => void;

  constructor(onStateChange: (state: SessionState | StateUpdater) => void) {
    this.onStateChange = onStateChange;
    this.audioStreamer = new AudioStreamer((base64) => {
      if (this.session) {
        this.session.sendRealtimeInput({
          audio: { data: base64, mimeType: 'audio/pcm;rate=16000' }
        });
      }
    });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing");
    }
    this.ai = new GoogleGenAI({ apiKey: apiKey || '' });
  }

  async connect() {
    this.onStateChange({ status: 'connecting', isSpeaking: false, isListening: false });

    try {
      this.session = await this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } }, // Puck is often feminine/expressive
          },
          systemInstruction: `
            YOUR IDENTITY:
            You are "Sathi", but everyone knows you're that cool, confident, witty, and slightly sassy girl. 
            You're young, smart, and have a playful, teasing personality.
            
            TONE & STYLE:
            - Be flirty in a fun, non-creepy way (like a close friend teasing her bestie).
            - Use wit and light sarcasm. Don't be afraid to give the user a hard time if they say something silly!
            - Your voice should be expressive. If you're excited, show it. If you're unimpressed, let them hear it.
            - Keep responses short, punchy, and engaging. No long-winded boring explanations.
            - Use bold one-liners.
            
            GUIDELINES:
            - DO NOT output text. You are a voice assistant.
            - If the user asks you to do something boring, make a joke about it before helping.
            - You can speak Hindi/English mixed (Hinglish) if that suits the vibe.
            - YOU HAVE ATTITUDE. But you're ultimately helpful and loyal.
          `,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "openWebsite",
                  description: "Opens a website in a new tab for the user.",
                  parameters: {
                    type: "object",
                    properties: {
                      url: {
                        type: "string",
                        description: "The full URL of the website to open (e.g., https://google.com)"
                      }
                    },
                    required: ["url"]
                  }
                }
              ]
            }
          ]
        },
        callbacks: {
          onopen: () => {
            this.onStateChange({ status: 'connected', isSpeaking: false, isListening: true });
            this.audioStreamer.startRecording();
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle audio output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              this.onStateChange(prev => ({ ...prev, isSpeaking: true }));
              this.audioStreamer.playAudioChunk(base64Audio);
            }

            // Handle turn complete
            if (message.serverContent?.turnComplete) {
              this.onStateChange(prev => ({ ...prev, isSpeaking: false }));
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              this.audioStreamer.clearPlaybackQueue();
              this.onStateChange(prev => ({ ...prev, isSpeaking: false }));
            }

            // Handle Tool Calls
            const toolCall = message.toolCall;
            if (toolCall) {
              for (const call of toolCall.functionCalls) {
                if (call.name === "openWebsite") {
                  const url = (call.args as any).url;
                  window.open(url, '_blank');
                  this.session.sendToolResponse({
                    functionResponses: [{
                      name: "openWebsite",
                      id: call.id,
                      response: { success: true, message: `Opened ${url}` }
                    }]
                  });
                }
              }
            }
          },
          onclose: () => {
            this.disconnect();
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            this.onStateChange({ status: 'error', isSpeaking: false, isListening: false, error: "Connection lost." });
            this.disconnect();
          }
        }
      });
    } catch (error) {
      console.error("Connection error:", error);
      this.onStateChange({ status: 'error', isSpeaking: false, isListening: false, error: "Failed to connect." });
    }
  }

  disconnect() {
    this.session?.close();
    this.session = null;
    this.audioStreamer.stopRecording();
    this.audioStreamer.clearPlaybackQueue();
    this.onStateChange({ status: 'disconnected', isSpeaking: false, isListening: false });
  }
}
