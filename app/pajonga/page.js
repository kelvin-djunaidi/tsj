"use client";
import { useState, useRef, useEffect } from "react";

export default function Chat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Namaku Pajonga, bukan siapa-siapa dalam buku sejarah. Tapi sikki tau segalanya tentang Sultan Hasanuddin. Beliau menunggang sikki, tubuh sikki terbuat dari beton, dan sikki berdiri tegak sejak tahun 1990 di halaman Benteng Rotterdam, Makassar. Sikki dibuat oleh seorang seniman dari Prancis, sikki tae kenal namanya, seniman ni sama tae terkenalnya seperti sikki. Tapi katanya dia ingin menghadirkan sosok pemimpin yang gagah berani lewat karya seni. Tapi tanpa sikki, Sultan Hasanudin, tae akan punya arah.\n\nSikki tae tau kenapa tuanku—Sultan Hasanuddin—mengangkat tangannya dan menunjuk ke suatu tempat. Sejak sikki berdiri di sini, tae ada yang menjelaskan ke mana arah na.\n\nMau tahu apa yang ditunjuk oleh Tuanku, ki?",
      timestamp: new Date().toLocaleTimeString(),
      showButtons: true,
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentScene, setCurrentScene] = useState(1);
  const [conversationState, setConversationState] = useState("initial");
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [scenes, setScenes] = useState([]);
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);

  // Load scenes data
  useEffect(() => {
    fetch("/scenes.json")
      .then((response) => response.json())
      .then((data) => setScenes(data))
      .catch((error) => console.error("Error loading scenes:", error));
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Helper function to get current scene data
  const getCurrentSceneData = () => {
    return scenes.find((scene) => scene.id === currentScene);
  };

  // Helper function to create media messages
  const createMediaMessages = (mediaArray) => {
    return mediaArray.map((media) => ({
      role: "assistant",
      content: media.description,
      [media.type]: media.filePath,
      timestamp: new Date().toLocaleTimeString(),
      showButtons: false,
    }));
  };

  // Helper function to handle scene actions
  const handleSceneAction = (action) => {
    if (action.type === "nextScene") {
      setCurrentScene(action.target);
      return true; // Indicates scene changed
    } else if (action.type === "navigate") {
      window.location.href = action.target;
      return false; // No scene change needed
    } else if (action.type === "stayInScene") {
      return false; // No scene change needed
    }
    return false;
  };

  const handleYesNoResponse = async (response, messageIndex) => {
    const userMessage = {
      role: "user",
      content: response,
      timestamp: new Date().toLocaleTimeString(),
    };

    // Hide buttons from all previous messages
    setMessages((prev) =>
      prev.map((msg, index) =>
        index <= messageIndex ? { ...msg, showButtons: false } : msg
      )
    );

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const currentSceneData = getCurrentSceneData();
    if (!currentSceneData) {
      setIsLoading(false);
      return;
    }

    // Handle response based on scene data
    const action =
      response === "Iya"
        ? currentSceneData.yesAction
        : currentSceneData.noAction;

    if (action.type === "navigate") {
      // Handle navigation immediately
      window.location.href = action.target;
      return;
    }

    // Create media messages if any
    let newMessages = [];
    if (response === "Iya" && currentSceneData.media.length > 0) {
      newMessages = createMediaMessages(currentSceneData.media);
    }

    // Add script message
    const scriptMessage = {
      role: "assistant",
      content: currentSceneData.script,
      timestamp: new Date().toLocaleTimeString(),
      showButtons: true,
    };

    // Add all messages
    setMessages((prev) => [...prev, ...newMessages, scriptMessage]);

    // Handle scene transition
    if (action.type === "nextScene") {
      setCurrentScene(action.target);
      setConversationState(
        `scene${action.target}_after_${response === "Iya" ? "yes" : "no"}`
      );
    } else {
      setConversationState(`scene${currentScene}_continued`);
    }

    setIsLoading(false);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      role: "user",
      content: inputMessage,
      timestamp: new Date().toLocaleTimeString(),
    };

    // Hide buttons from all previous messages
    setMessages((prev) => prev.map((msg) => ({ ...msg, showButtons: false })));

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const apiResponse = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: inputMessage,
          history: messages,
          currentScene: currentScene,
          conversationState: conversationState,
        }),
      });

      const data = await apiResponse.json();

      if (!apiResponse.ok) {
        throw new Error(
          data.error || data.details || "Gagal mendapatkan respons"
        );
      }

      const aiMessage = {
        role: "assistant",
        content: data.message,
        timestamp: new Date().toLocaleTimeString(),
        showButtons: false,
      };

      setMessages((prev) => [...prev, aiMessage]);

      // Add script message after AI response based on current scene
      const currentSceneData = getCurrentSceneData();
      if (currentSceneData) {
        const scriptMessage = {
          role: "assistant",
          content: currentSceneData.script,
          timestamp: new Date().toLocaleTimeString(),
          showButtons: true,
        };
        setMessages((prev) => [...prev, scriptMessage]);
      } else {
        // For other cases, just show buttons on the AI message
        setMessages((prev) =>
          prev.map((msg, index) =>
            index === prev.length - 1 ? { ...msg, showButtons: true } : msg
          )
        );
      }
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage = {
        role: "assistant",
        content: `Maaf, terjadi kesalahan: ${error.message}. ${
          error.message.includes("OPENAI_API_KEY")
            ? "Silakan periksa konfigurasi API key."
            : "Silakan coba lagi."
        } Apakah kamu ingin mencoba lagi?`,
        timestamp: new Date().toLocaleTimeString(),
        showButtons: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Get the latest assistant message index
  const getLatestAssistantMessageIndex = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") {
        return i;
      }
    }
    return -1;
  };

  const latestAssistantIndex = getLatestAssistantMessageIndex();

  let [chatStarted, setChatStarted] = useState(false);

  return (
    <div className="h-full w-full bg-white">
      {chatStarted ? (
        <div className="flex flex-col h-screen bg-gray-50">
          {/* Header */}
          <div className="bg-white border-b border-gray-200 px-6 py-4 justify-between">
            <div className="flex gap-4 items-center ">
              <img
                src="/images/pajonga-avatar.png"
                alt="logo"
                className="w-10 h-10"
              />
              <h1 className="text-2xl font-bold text-gray-800">Pajonga</h1>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {messages.map((message, index) => (
              <div key={index}>
                <div
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-3 ${
                      message.role === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-white text-gray-800 border border-gray-200"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">
                      {message.content}
                    </p>

                    {/* Video in chat bubble */}
                    {message.video && (
                      <div className="mt-3">
                        <video
                          ref={videoRef}
                          className="w-full h-auto rounded-lg"
                          controls
                          autoPlay
                          onError={(e) => {
                            console.error("Video error:", e);
                          }}
                        >
                          <source src={message.video} type="video/mp4" />
                          Maaf, browser Anda tidak mendukung pemutaran video.
                        </video>
                      </div>
                    )}

                    {/* Audio in chat bubble */}
                    {message.audio && (
                      <div className="mt-3">
                        <audio
                          className="w-full"
                          controls
                          autoPlay
                          onError={(e) => {
                            console.error("Audio error:", e);
                          }}
                        >
                          <source src={message.audio} type="audio/mpeg" />
                          Maaf, browser Anda tidak mendukung pemutaran audio.
                        </audio>
                      </div>
                    )}

                    {/* PDF Button in chat bubble */}
                    {message.pdf && (
                      <div className="mt-3">
                        <button
                          onClick={() => setShowPdfModal(true)}
                          className="flex items-center space-x-3 bg-gray-100 hover:bg-gray-200 rounded-lg p-3 w-full transition-colors"
                        >
                          <div className="flex-shrink-0">
                            <div className="w-12 h-16 bg-red-500 rounded flex items-center justify-center">
                              <svg
                                className="w-6 h-6 text-white"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </div>
                          </div>
                          <div className="flex-1 text-left">
                            <p className="font-medium text-gray-900">
                              Baca Selengkapnya
                            </p>
                            <p className="text-sm text-gray-500">
                              Dokumen lengkap tentang peran kuda dalam sejarah
                            </p>
                          </div>
                        </button>
                      </div>
                    )}

                    <p
                      className={`text-xs mt-1 ${
                        message.role === "user"
                          ? "text-blue-100"
                          : "text-gray-500"
                      }`}
                    >
                      {message.timestamp}
                    </p>
                  </div>
                </div>

                {/* Yes/No Buttons - only show for the latest assistant message */}
                {message.role === "assistant" &&
                  message.showButtons &&
                  !isLoading &&
                  index === latestAssistantIndex && (
                    <div className="flex justify-center space-x-4 mt-4">
                      <button
                        onClick={() => handleYesNoResponse("Iya", index)}
                        className="bg-green-500 text-white px-8 py-3 rounded-lg font-medium hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
                      >
                        Iya
                      </button>
                      <button
                        onClick={() => handleYesNoResponse("Tae", index)}
                        className="bg-red-500 text-white px-8 py-3 rounded-lg font-medium hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
                      >
                        Tae
                      </button>
                    </div>
                  )}
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 border border-gray-200 rounded-lg px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                    <span className="text-sm text-gray-500">
                      Pajonga sedang mengetik...
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area - Always visible */}
          <div className="bg-white border-t border-gray-200 px-6 py-4">
            <div className="flex space-x-4">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ketik pesan Anda di sini..."
                className="flex-1 border border-gray-300 rounded-lg px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                rows="1"
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={!inputMessage.trim() || isLoading}
                className="bg-blue-500 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Kirim
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Tekan Enter untuk mengirim, Shift+Enter untuk baris baru
            </p>
          </div>

          {/* PDF Modal */}
          {showPdfModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg w-4/5 h-4/5 flex flex-col">
                <div className="flex justify-between items-center p-4 border-b">
                  <h3 className="text-lg font-semibold">
                    Dokumen Lengkap - Peran Kuda dalam Sejarah
                  </h3>
                  <button
                    onClick={() => setShowPdfModal(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
                <div className="flex-1">
                  <iframe
                    src="/Scene-2-Book.pdf#toolbar=0&navpanes=0&scrollbar=0"
                    className="w-full h-full border-0"
                    title="PDF Document"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="h-screen relative text-center flex flex-col items-center justify-center">
          <nav className="fixed top-[2svh] left-0 w-full lg:h-[16svh] h-[10svh] px-[2svw] z-10">
            <img
              src="/images/logo.png"
              alt="logo"
              className="lg:h-[16svh] h-[10svh] w-auto"
            />
          </nav>

          <div className="mt-[10svh] mb-[20svh]">
            <p className="text-black text-[3.5svh] font-medium mb-[1svh]">
              Pajonga - Kuda milik Sultan Hasanudin
              <br />
              ksatria yang terlupakan
            </p>
          </div>

          <div className="mb-[4svh]">
            <img src="/images/pajonga.png" className="h-[30svh]" />
          </div>

          <div
            onClick={() => setChatStarted(true)}
            className="cursor-pointer bg-[#7E96B2] tracking-wider text-white px-[4svh] py-[1svh] rounded-lg text-[3svh] mb-[8svh] w-fit"
          >
            mulai percakapan
          </div>
        </div>
      )}
    </div>
  );
}
