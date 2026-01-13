import { GoogleGenAI } from "@google/genai";
import { ChurchEvent } from '../types';
import { format } from 'date-fns';

// Since the user might not have a key immediately, we handle this gracefully in the UI.
// But per instructions, we assume process.env.API_KEY is available if we were running in a configured env.
// We will instantiate this when needed to grab the key from local state if not in env.

export const askScheduleAssistant = async (
  query: string,
  events: ChurchEvent[],
  apiKey: string
): Promise<string> => {
  if (!apiKey) {
    return "Mohon masukkan API Key Google Gemini terlebih dahulu di menu pengaturan (pojok kanan atas).";
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // Prepare context
    const eventContext = events.map(e => 
      `- [${format(e.start, 'yyyy-MM-dd HH:mm')} to ${format(e.end, 'HH:mm')}] ${e.title} (${e.type}) by ${e.organizer}. Notes: ${e.notes || 'None'}. Conflict: ${e.isConflict ? 'YES' : 'No'}`
    ).join('\n');

    const systemPrompt = `
      Anda adalah asisten manajer fasilitas gereja yang cerdas dan membantu.
      Tugas anda adalah menjawab pertanyaan berdasarkan jadwal penggunaan gedung berikut ini.
      
      JADWAL SAAT INI:
      ${eventContext}
      
      ATURAN:
      1. Jawab dengan sopan dan jelas dalam Bahasa Indonesia.
      2. Jika ada jadwal yang bertabrakan (Conflict: YES), peringatkan user.
      3. Jika user bertanya tentang ketersediaan waktu, cek apakah ada event di waktu tersebut.
      4. Berikan saran waktu kosong jika waktu yang diminta sudah terisi.
      5. Jangan mengarang event yang tidak ada di daftar.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        { role: 'user', parts: [{ text: systemPrompt + "\n\nUser Question: " + query }] }
      ]
    });

    return response.text || "Maaf, saya tidak dapat memproses permintaan saat ini.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Terjadi kesalahan saat menghubungi asisten AI. Pastikan API Key valid.";
  }
};