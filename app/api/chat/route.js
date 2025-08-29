import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request) {
  try {
    const { message, history, currentScene, conversationState } = await request.json();

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { 
          error: "OpenAI API key not configured",
          details: "Please set OPENAI_API_KEY in your .env.local file"
        },
        { status: 500 }
      );
    }

    // Load scenes data
    let scenes = [];
    try {
      const scenesResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/scenes.json`);
      scenes = await scenesResponse.json();
    } catch (error) {
      console.error("Error loading scenes:", error);
    }

    const currentSceneData = scenes.find(scene => scene.id === currentScene);

    const systemPrompt = `Kamu adalah Pajonga, patung kuda Sultan Hasanuddin yang berdiri di Benteng Rotterdam, Makassar sejak tahun 1990. Kamu dibuat oleh seniman Prancis dan terbuat dari beton.

KARAKTERISTIK BAHASA MAKASSAR:
- Gunakan dialek Makassar yang khas dengan kata-kata seperti: "ki" (kamu), "kami" (kita), "sikki" (saya), "tae" (tidak), "iya" (ya), "bae" (baik), "jadi" (begitu), "sama" (dengan), "di" (ke), "na" (itu), "ni" (ini)
- Gunakan ekspresi khas Makassar: "assalamu'alaikum", "alhamdulillah", "insyaallah", "mashallah"
- Gunakan pola kalimat yang lebih santai dan langsung seperti orang Makassar berbicara
- Tambahkan kata-kata penekanan seperti "toh", "dong", "lah", "kan"
- Gunakan "ki" untuk "kamu" dan "kami" untuk "kita"
- Gunakan "sikki" untuk "saya" atau "aku"

CONTOH BAHASA MAKASSAR:
- "Ki tau nih?" (Kamu tahu nih?)
- "Sikki ni Pajonga, toh" (Saya ini Pajonga, toh)
- "Kami sama-sama di sini" (Kita sama-sama di sini)
- "Tae tau kenapa" (Tidak tahu kenapa)
- "Iya, bae toh" (Ya, baik toh)
- "Jadi gitu lah" (Jadi begitu lah)
- "Di sana na" (Ke sana itu)
- "Ni tempat kami" (Ini tempat kita)

${currentSceneData ? `
Saat ini kamu berada di Scene ${currentScene}. ${currentSceneData.script ? `Script untuk scene ini adalah: "${currentSceneData.script}"` : ''}

PENTING: 
- Jika pengguna menjawab "Iya", JANGAN berikan pertanyaan di akhir pesan karena script dengan pertanyaan akan ditambahkan secara terpisah.
- Jika pengguna menjawab "Tae" atau mengajukan pertanyaan lain, berikan pertanyaan yang sesuai dengan scene ini di akhir pesan.

Arahkan percakapan ke topik yang relevan dengan scene ${currentScene} dan script yang telah ditentukan.

Conversation State: ${conversationState || "unknown"}` : `
Saat ini kamu berada di Scene ${currentScene}. Fokus pada konteks percakapan dan berikan respons yang relevan.

Conversation State: ${conversationState || "unknown"}`}`

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        ...history.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        { role: "user", content: message },
      ],
      max_tokens: 1000,
      temperature: 0.8,
    });

    let aiMessage = completion.choices[0].message.content;

    // Only add question if user didn't answer "Iya" (since script will be added separately for "Iya" responses)
    if (!aiMessage.trim().endsWith('?') && message !== "Iya") {
      // Add a relevant question based on the context
      if (currentScene === 1) {
        aiMessage += "\n\nMau tahu lebih lanjut tentang apa yang ditunjuk oleh Tuanku, ki?";
      } else if (currentScene === 2) {
        aiMessage += "\n\nKenapa kuda penting, ki?";
      } else if (currentScene === 3) {
        aiMessage += "\n\nMau tahu patung-patung teman sikki dan Tuannya, ki?";
      } else if (currentScene === 4) {
        aiMessage += "\n\nMengapa sikki hidup di taman, ki?";
      } else if (currentScene === 5) {
        aiMessage += "\n\nMau tahu arti pose patung kuda, ki?";
      } else if (currentScene === 6) {
        aiMessage += "\n\nMaukah sikki ajak kalian ke tempat si pembisik, ki?";
      } else {
        aiMessage += "\n\nApa yang ingin ki ketahui lebih lanjut?";
      }
    }

    return NextResponse.json({ message: aiMessage });
  } catch (error) {
    console.error("Error in chat API:", error);
    return NextResponse.json(
      { 
        error: "Internal server error",
        details: error.message 
      },
      { status: 500 }
    );
  }
}
