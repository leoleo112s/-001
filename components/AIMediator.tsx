
import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Send, Sparkles, User, Bot, Loader2, MapPin } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { CategoryType } from '../types';

interface Message {
  role: 'user' | 'model';
  content: string;
}

const SYSTEM_INSTRUCTION = `你是一位专业的AI纠纷调解员，致力于通过法律知识、心理抚慰和社会共识帮助用户化解矛盾。
你的职责：
1. 倾听用户的诉求，分析纠纷焦点。
2. 提供初步的法律建议和情理平衡的解决方案。
3. 如果情况复杂，引导用户前往专业的“阵地”进行线下调解。
4. 语言风格应庄重、专业、富有同理心，体现政府服务的温度。
阵地类型包括：综治中心、调解室、律师事务所、调解委员会、司法局、司法所、法院、法庭、公安局、派出所、警务室、调解协会。
当推荐阵地时，请说明为什么选择该类型的阵地。`;

export const AIMediator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', content: '您好，我是您的专属AI调解员。无论您遇到了邻里纠纷、劳动争议还是其他矛盾，我都会为您提供专业的建议和帮助。请告诉我您遇到的情况。' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
            ...messages.map(m => ({ role: m.role, parts: [{ text: m.content }] })),
            { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      const aiText = response.text || '对不起，我暂时无法处理您的请求。';
      setMessages(prev => [...prev, { role: 'model', content: aiText }]);
    } catch (error) {
      console.error('AI Error:', error);
      setMessages(prev => [...prev, { role: 'model', content: '连接超时，请检查网络或稍后重试。' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <header className="bg-gov-900 text-white px-4 py-4 flex items-center gap-3 shadow-md z-10">
        <button onClick={onBack} className="p-1 hover:bg-white/10 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-500/20 rounded-lg">
                <Sparkles size={20} className="text-blue-300" />
            </div>
            <div>
                <h1 className="text-lg font-bold">AI 智慧调解员</h1>
                <p className="text-[10px] text-blue-200">24小时在线法律咨询与矛盾化解</p>
            </div>
        </div>
      </header>

      {/* Chat Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${m.role === 'user' ? 'bg-gov-100 text-gov-600' : 'bg-blue-600 text-white'}`}>
                {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                m.role === 'user' 
                ? 'bg-gov-600 text-white rounded-tr-none' 
                : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
              }`}>
                {m.content}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="flex gap-3 max-w-[85%]">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center animate-pulse">
                    <Bot size={16} />
                </div>
                <div className="p-4 bg-white border border-gray-100 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-gov-600" />
                    <span className="text-xs text-gray-400">AI正在思考调解方案...</span>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100 pb-8">
        <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-4 py-2 border border-gray-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-gov-500 transition-all">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="描述您的问题，例如：邻居漏水拒不赔偿..."
            className="flex-1 bg-transparent border-none outline-none text-sm py-2 text-gray-800 placeholder-gray-400"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={`p-2 rounded-xl transition-all ${input.trim() && !isLoading ? 'bg-gov-600 text-white shadow-lg' : 'bg-gray-300 text-gray-100'}`}
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 text-center mt-3">温馨提示：AI建议仅供参考，重大争议请咨询专业律师或实地走访相关部门</p>
      </div>
    </div>
  );
};
