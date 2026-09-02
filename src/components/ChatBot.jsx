import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle, X, Send, Bot, User, Microscope,
  Sparkles, ChevronRight
} from 'lucide-react';

// Knowledge base for the chatbot
const KNOWLEDGE = [
  {
    keywords: ['what is leishmaniasis', 'leishmaniasis', 'what is leish', 'about leishmaniasis', 'define leishmaniasis'],
    answer: 'Leishmaniasis is a parasitic disease caused by *Leishmania* parasites, spread through the bite of infected sandflies. There are three main forms:\n\n• **Cutaneous** — skin sores (most common)\n• **Visceral (Kala-azar)** — affects internal organs\n• **Mucocutaneous** — affects nose, mouth, and throat\n\nIt is endemic in tropical and subtropical regions across 98 countries.',
  },
  {
    keywords: ['symptoms', 'signs', 'how to know', 'what are the symptoms'],
    answer: 'Common symptoms vary by type:\n\n**Cutaneous:**\n• Skin sores/ulcers at the bite site\n• Sores may be painless or painful\n• Usually appear weeks to months after the bite\n\n**Visceral:**\n• Prolonged fever\n• Weight loss & fatigue\n• Enlarged spleen and liver\n• Low blood counts\n\n**Mucocutaneous:**\n• Destruction of nose/mouth/throat mucous membranes',
  },
  {
    keywords: ['treatment', 'cure', 'how to treat', 'medicine', 'drug', 'medication'],
    answer: 'Treatment depends on the type and severity:\n\n• **Miltefosine** (oral) — first-line for visceral\n• **Liposomal Amphotericin B** (IV) — highly effective\n• **Pentavalent antimonials** — traditional treatment\n• **Paromomycin** — topical for cutaneous\n• **Cryotherapy** — for small skin lesions\n\n⚠️ Always consult a specialist. Treatment should follow WHO guidelines.',
  },
  {
    keywords: ['prevention', 'prevent', 'protect', 'avoid', 'how to prevent'],
    answer: 'Prevention strategies include:\n\n• Use **insecticide-treated bed nets** at night\n• Apply **insect repellent** (DEET-based) on exposed skin\n• Wear **long-sleeved clothing** in endemic areas\n• **Avoid outdoor activities** at dusk and dawn\n• Use **fine mesh screens** on windows and doors\n• **Spray insecticides** in living areas\n• Keep environment clean to reduce sandfly breeding',
  },
  {
    keywords: ['how does leishscan work', 'how it works', 'how does this work', 'how does the app work', 'about leishscan'],
    answer: 'LeishScan uses AI-powered image analysis:\n\n1️⃣ **Upload** a microscopic image of a tissue sample\n2️⃣ Our **SVM model** extracts color, texture, and shape features\n3️⃣ The model classifies the sample as **Infected** or **Uninfected**\n4️⃣ You get a **confidence score** and clinical recommendations\n\n🎯 Our model achieves **93.2% accuracy** with an F1-score of 0.928.',
  },
  {
    keywords: ['accuracy', 'how accurate', 'reliable', 'can i trust'],
    answer: 'LeishScan\'s SVM model achieves:\n\n• **93.2% Accuracy** on the test set\n• **0.928 F1-Score**\n• Trained on thousands of microscopic images\n\n⚠️ **Important:** This is a screening tool, not a definitive diagnosis. Always confirm results with laboratory tests (PCR, culture, or smear microscopy) and consult a qualified healthcare professional.',
  },
  {
    keywords: ['spread', 'transmission', 'how does it spread', 'contagious', 'sandfly'],
    answer: 'Leishmaniasis spreads through:\n\n• **Sandfly bites** — female *Phlebotomine* sandflies inject parasites when they bite\n• Sandflies are most active from **dusk to dawn**\n• The disease is **NOT directly contagious** between humans\n• Dogs and other animals can serve as **reservoir hosts**\n• In rare cases, transmission via **blood transfusion** or **shared needles** is possible',
  },
  {
    keywords: ['diagnosis', 'how to diagnose', 'test', 'detect'],
    answer: 'Leishmaniasis can be diagnosed through:\n\n• **Microscopy** — visualizing parasites in tissue samples (what LeishScan automates!)\n• **PCR** — detecting parasite DNA (most sensitive)\n• **Culture** — growing parasites from samples\n• **Serology** — blood tests for antibodies (visceral)\n• **Skin biopsy** — from lesion edges\n• **Montenegro skin test** — delayed hypersensitivity reaction\n\nLeishScan helps automate the microscopy screening step.',
  },
  {
    keywords: ['endemic', 'where', 'countries', 'regions', 'found'],
    answer: 'Leishmaniasis is found in **98 countries**:\n\n🌍 **Major endemic regions:**\n• **South Asia** — India, Bangladesh, Nepal\n• **East Africa** — Sudan, Ethiopia, Kenya\n• **Brazil** — largest burden in Americas\n• **Middle East** — Iran, Iraq, Syria, Afghanistan\n• **Mediterranean** — Southern Europe\n\n~700,000 to 1 million new cases occur annually, with 20,000–30,000 deaths.',
  },
  {
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good evening', 'greetings'],
    answer: 'Hello! 👋 I\'m the LeishScan AI Assistant. I can help you with information about:\n\n• Leishmaniasis (symptoms, treatment, prevention)\n• How LeishScan works\n• Understanding your results\n\nFeel free to ask me anything!',
  },
  {
    keywords: ['thank', 'thanks', 'thank you', 'thx'],
    answer: 'You\'re welcome! 😊 If you have more questions about leishmaniasis or LeishScan, feel free to ask anytime. Stay safe!',
  },
  {
    keywords: ['bye', 'goodbye', 'see you'],
    answer: 'Goodbye! 👋 Take care and don\'t hesitate to reach out if you need more information. Stay healthy!',
  },
];

const SUGGESTED_QUESTIONS = [
  'What is Leishmaniasis?',
  'How does LeishScan work?',
  'What are the symptoms?',
  'How accurate is the model?',
  'How to prevent it?',
  'Treatment options?',
];

function findAnswer(input) {
  const lower = input.toLowerCase().trim();

  for (const item of KNOWLEDGE) {
    for (const keyword of item.keywords) {
      if (lower.includes(keyword)) {
        return item.answer;
      }
    }
  }

  return "I'm not sure about that, but I can help with questions about:\n\n• Leishmaniasis (symptoms, treatment, prevention, diagnosis)\n• How LeishScan works & accuracy\n• Endemic regions & transmission\n\nTry asking one of these topics, or use the suggested questions below!";
}

function formatMessage(text) {
  // Convert markdown-like bold and bullet points to JSX-friendly format
  return text.split('\n').map((line, i) => {
    // Bold text
    let formatted = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Italic text
    formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');

    return (
      <span key={i}>
        <span dangerouslySetInnerHTML={{ __html: formatted }} />
        {i < text.split('\n').length - 1 && <br />}
      </span>
    );
  });
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: "Hi! 👋 I'm the **LeishScan AI Assistant**. Ask me anything about leishmaniasis, symptoms, treatment, or how our diagnostic tool works!",
      time: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = (text) => {
    const messageText = text || input.trim();
    if (!messageText) return;

    // Add user message
    const userMessage = { role: 'user', text: messageText, time: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate typing delay
    const delay = 400 + Math.random() * 800;
    setTimeout(() => {
      const answer = findAnswer(messageText);
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: answer, time: new Date() },
      ]);
      setIsTyping(false);
    }, delay);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Floating Chat Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-[50] w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all ${
          isOpen
            ? 'bg-white/10 backdrop-blur-xl border border-white/20'
            : 'bg-gradient-to-br from-[#1A6B3C] to-[#0D7377] hover:shadow-[0_0_30px_rgba(26,107,60,0.4)]'
        }`}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={isOpen ? 'Close chat' : 'Open chat assistant'}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <X className="w-5 h-5 text-white" />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="relative"
            >
              <MessageCircle className="w-6 h-6 text-white" />
              {/* Pulse dot */}
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed bottom-24 right-6 z-[50] w-[380px] max-w-[calc(100vw-48px)] h-[520px] max-h-[calc(100vh-120px)] flex flex-col bg-[#0a1a12]/95 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.5)] overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0a3d1f] via-[#1A6B3C] to-[#0D7377] px-5 py-4 flex items-center gap-3 shrink-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                <Microscope className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  LeishScan Assistant
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <p className="text-[11px] text-white/60 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block" />
                  Online · Ask me about leishmaniasis
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Close chat"
              >
                <X className="w-4 h-4 text-white/60" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scroll-smooth">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.role === 'bot'
                        ? 'bg-primary/20'
                        : 'bg-white/10'
                    }`}
                  >
                    {msg.role === 'bot' ? (
                      <Bot className="w-3.5 h-3.5 text-primary-light" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-white/60" />
                    )}
                  </div>

                  {/* Bubble */}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      msg.role === 'bot'
                        ? 'bg-white/[0.06] text-white/85 rounded-tl-md'
                        : 'bg-primary/25 text-white rounded-tr-md'
                    }`}
                  >
                    {formatMessage(msg.text)}
                    <p className={`text-[10px] mt-1.5 ${
                      msg.role === 'bot' ? 'text-white/25' : 'text-white/30'
                    }`}>
                      {formatTime(msg.time)}
                    </p>
                  </div>
                </motion.div>
              ))}

              {/* Typing indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex gap-2.5"
                >
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-primary-light" />
                  </div>
                  <div className="bg-white/[0.06] rounded-2xl rounded-tl-md px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-white/30 rounded-full animate-[bounce_1.4s_ease-in-out_infinite]" />
                      <span className="w-2 h-2 bg-white/30 rounded-full animate-[bounce_1.4s_ease-in-out_0.2s_infinite]" />
                      <span className="w-2 h-2 bg-white/30 rounded-full animate-[bounce_1.4s_ease-in-out_0.4s_infinite]" />
                    </div>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Questions */}
            {messages.length <= 2 && (
              <div className="px-4 pb-2 shrink-0">
                <p className="text-[10px] text-white/30 uppercase tracking-wider font-semibold mb-2">
                  Suggested questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSend(q)}
                      className="text-[11px] text-primary-light bg-primary/10 border border-primary/20 hover:bg-primary/20 hover:border-primary/30 px-2.5 py-1.5 rounded-full transition-all flex items-center gap-1"
                    >
                      <ChevronRight className="w-3 h-3" />
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="px-4 py-3 border-t border-white/10 shrink-0">
              <div className="flex items-center gap-2 bg-white/[0.05] border border-white/10 rounded-xl px-3 py-1 focus-within:border-primary/30 transition-colors">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about leishmaniasis..."
                  className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/25 py-2"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim()}
                  className="p-2 rounded-lg text-white/40 hover:text-primary-light hover:bg-primary/10 transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white/40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[10px] text-white/20 text-center mt-2">
                LeishScan AI · For informational purposes only
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
