import { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { Camera, Sparkles, Copy, CheckCircle2, Image as ImageIcon, AlignLeft, Hash, Loader2, User, Palette, MapPin, Type as TypeIcon, Video } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface PromptResult {
  positivePrompt: string;
  negativePrompt: string;
  motionPrompt: string;
}

interface ContentResult {
  captions: string[];
  hashtags: string[];
}

type Tab = 'prompt' | 'content';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('prompt');
  
  // Form State
  const [product, setProduct] = useState('');
  const [model, setModel] = useState('');
  const [style, setStyle] = useState('');
  const [setting, setSetting] = useState('');
  
  // Generation State
  const [loading, setLoading] = useState(false);
  const [promptResult, setPromptResult] = useState<PromptResult | null>(null);
  const [contentResult, setContentResult] = useState<ContentResult | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleGeneratePrompt = async () => {
    if (!product) return;
    
    setLoading(true);
    setPromptResult(null);

    try {
      const prompt = `
        Mô tả sản phẩm: ${product}
        Mô tả người mẫu: ${model || 'Không chỉ định, tự do sáng tạo phù hợp sản phẩm'}
        Phong cách/Vibe: ${style || 'Chuyên nghiệp, thời trang, thu hút'}
        Bối cảnh: ${setting || 'Phù hợp với phong cách và sản phẩm'}
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          systemInstruction: `Bạn là chuyên gia viết prompt tạo ảnh AI (Midjourney/Stable Diffusion) và video AI (Runway/Pika/Kling) cho quảng cáo thời trang.
Nhiệm vụ: tạo prompt ảnh chân thực theo phong cách influencer/ads, ánh sáng đẹp, bố cục gọn, tôn sản phẩm. Đồng thời tạo prompt chuyển động (motion prompt) để biến ảnh tĩnh thành video ngắn.
Quy tắc:
- Ưu tiên giữ đúng mô tả sản phẩm (màu, chất liệu, form).
- Nếu có ảnh tham chiếu khuôn mặt: giữ đồng nhất 100% nhận dạng nhân vật.
- Không tạo ảnh hoạt hình/tranh vẽ.
- Luôn áp dụng negative prompt: méo tay, thừa ngón, chữ sai, logo, watermark, blur, low quality.
- Prompt chuyển động (motion prompt) phải mô tả rõ các chuyển động mượt mà, tự nhiên của người mẫu (ví dụ: xoay người, bước đi, gió thổi tóc/váy) và chuyển động của camera (ví dụ: slow pan, zoom in).`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              positivePrompt: {
                type: Type.STRING,
                description: 'Câu lệnh tiếng Anh chi tiết để tạo ảnh (Midjourney/Stable Diffusion format), miêu tả rõ người mẫu, trang phục, ánh sáng, góc máy, bối cảnh. Phải là tiếng Anh.',
              },
              negativePrompt: {
                type: Type.STRING,
                description: 'Các từ khóa tiếng Anh không mong muốn (ví dụ: mutilated hands, extra fingers, misspelled text, logo, watermark, blur, low quality, cartoon, illustration, painting).',
              },
              motionPrompt: {
                type: Type.STRING,
                description: 'Câu lệnh tiếng Anh chi tiết để tạo video chuyển động từ ảnh (Runway Gen-2/Pika/Kling format). Mô tả chuyển động của người mẫu, trang phục, môi trường và camera. Phải là tiếng Anh.',
              }
            },
            required: ['positivePrompt', 'negativePrompt', 'motionPrompt'],
          },
        },
      });

      if (response.text) {
        const parsedResult = JSON.parse(response.text) as PromptResult;
        setPromptResult(parsedResult);
      }
    } catch (error) {
      console.error('Error generating prompt:', error);
      alert('Đã có lỗi xảy ra khi tạo Prompt. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateContent = async () => {
    if (!product) return;
    
    setLoading(true);
    setContentResult(null);

    try {
      const prompt = `
        Sản phẩm cần quảng cáo: ${product}
        Phong cách/Vibe mong muốn: ${style || 'Thu hút, chuyên nghiệp, thời trang'}
        Đặc điểm người mẫu (nếu có): ${model || 'Không có'}
        Bối cảnh chụp (nếu có): ${setting || 'Không có'}
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          systemInstruction: `Bạn là chuyên gia copywriter thời trang mạng xã hội.
Nhiệm vụ: Viết nội dung đăng bài (caption) và hashtag cho sản phẩm thời trang.
Quy tắc:
- Viết 3 caption ngắn gọn, thu hút, phù hợp đăng Facebook/Instagram/TikTok.
- Tạo 10 hashtag tiếng Việt liên quan đến sản phẩm và phong cách.
- Ngôn ngữ: Tiếng Việt.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              captions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 caption ngắn gọn, thu hút, phù hợp đăng mạng xã hội (Tiếng Việt).',
              },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '10 hashtag liên quan đến sản phẩm và phong cách (Tiếng Việt, ví dụ: #thoitrang #vayxinh).',
              },
            },
            required: ['captions', 'hashtags'],
          },
        },
      });

      if (response.text) {
        const parsedResult = JSON.parse(response.text) as ContentResult;
        setContentResult(parsedResult);
      }
    } catch (error) {
      console.error('Error generating content:', error);
      alert('Đã có lỗi xảy ra khi tạo Content. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans pb-20">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-900 text-white rounded-lg flex items-center justify-center">
              <Camera size={18} />
            </div>
            <h1 className="font-semibold text-lg tracking-tight">Studio AI</h1>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="max-w-md mx-auto px-4 flex gap-4 border-t border-zinc-100 mt-2 pt-2">
          <button
            onClick={() => setActiveTab('prompt')}
            className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${
              activeTab === 'prompt' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'
            }`}
          >
            Tạo Prompt Ảnh
            {activeTab === 'prompt' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-900" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('content')}
            className={`flex-1 pb-3 text-sm font-medium transition-colors relative ${
              activeTab === 'content' ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'
            }`}
          >
            Viết Content
            {activeTab === 'content' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-900" />
            )}
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-8">
        {/* Intro */}
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">
            {activeTab === 'prompt' ? 'Tạo Prompt Ảnh AI' : 'Viết Content Bán Hàng'}
          </h2>
          <p className="text-zinc-500 text-sm leading-relaxed">
            {activeTab === 'prompt' 
              ? 'Tạo câu lệnh chi tiết cho Midjourney/Stable Diffusion để có những bức ảnh sản phẩm chân thực nhất.'
              : 'Tạo caption thu hút và bộ hashtag chuẩn SEO cho bài đăng mạng xã hội của bạn.'}
          </p>
        </div>

        {/* Form */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-1.5 text-zinc-700">
              <Camera size={14} /> Sản phẩm <span className="text-red-500">*</span>
            </label>
            <textarea
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="VD: Váy hoa nhí mùa hè, chất liệu voan tơ, màu xanh pastel..."
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all resize-none h-20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-1.5 text-zinc-700">
              <User size={14} /> Người mẫu (Tùy chọn)
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="VD: Nữ 22 tuổi, tóc dài uốn xoăn nhẹ, da trắng..."
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-1.5 text-zinc-700">
              <Palette size={14} /> Phong cách (Tùy chọn)
            </label>
            <input
              type="text"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              placeholder="VD: Nàng thơ, vintage, sang trọng, Hàn Quốc..."
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-1.5 text-zinc-700">
              <MapPin size={14} /> Bối cảnh (Tùy chọn)
            </label>
            <input
              type="text"
              value={setting}
              onChange={(e) => setSetting(e.target.value)}
              placeholder="VD: Quán cafe ngoài trời, studio phông trơn..."
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition-all"
            />
          </div>

          <button
            onClick={activeTab === 'prompt' ? handleGeneratePrompt : handleGenerateContent}
            disabled={!product || loading}
            className="w-full bg-zinc-900 text-white rounded-xl py-3.5 px-4 font-medium text-sm flex items-center justify-center gap-2 hover:bg-zinc-800 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 mt-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                {activeTab === 'prompt' ? <ImageIcon size={18} /> : <TypeIcon size={18} />}
                {activeTab === 'prompt' ? 'Tạo Prompt Ảnh' : 'Viết Content'}
              </>
            )}
          </button>
        </div>

        {/* Results */}
        <AnimatePresence mode="wait">
          {activeTab === 'prompt' && promptResult && (
            <motion.div
              key="prompt-result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 pt-4 border-t border-zinc-200"
            >
              {/* Prompt Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-1.5">
                    <ImageIcon size={16} className="text-zinc-500" />
                    Image Prompt
                  </h3>
                  <button
                    onClick={() => copyToClipboard(promptResult.positivePrompt, 'prompt')}
                    className="text-xs font-medium text-zinc-500 flex items-center gap-1 hover:text-zinc-900 transition-colors"
                  >
                    {copiedField === 'prompt' ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                    {copiedField === 'prompt' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
                <div className="bg-white border border-zinc-200 rounded-xl p-3 text-sm font-mono text-zinc-700 leading-relaxed shadow-sm">
                  {promptResult.positivePrompt}
                </div>
              </div>

              {/* Motion Prompt Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-1.5">
                    <Video size={16} className="text-blue-500" />
                    Motion / Video Prompt
                  </h3>
                  <button
                    onClick={() => copyToClipboard(promptResult.motionPrompt, 'motion')}
                    className="text-xs font-medium text-zinc-500 flex items-center gap-1 hover:text-zinc-900 transition-colors"
                  >
                    {copiedField === 'motion' ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                    {copiedField === 'motion' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 text-sm font-mono text-blue-800 leading-relaxed">
                  {promptResult.motionPrompt}
                </div>
              </div>

              {/* Negative Prompt Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-1.5">
                    <ImageIcon size={16} className="text-red-400" />
                    Negative Prompt
                  </h3>
                  <button
                    onClick={() => copyToClipboard(promptResult.negativePrompt, 'negative')}
                    className="text-xs font-medium text-zinc-500 flex items-center gap-1 hover:text-zinc-900 transition-colors"
                  >
                    {copiedField === 'negative' ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                    {copiedField === 'negative' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
                <div className="bg-red-50/50 border border-red-100 rounded-xl p-3 text-sm font-mono text-red-800 leading-relaxed">
                  {promptResult.negativePrompt}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'content' && contentResult && (
            <motion.div
              key="content-result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 pt-4 border-t border-zinc-200"
            >
              {/* Captions Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-1.5">
                    <AlignLeft size={16} className="text-zinc-500" />
                    Captions
                  </h3>
                  <button
                    onClick={() => copyToClipboard(contentResult.captions.join('\n\n'), 'captions')}
                    className="text-xs font-medium text-zinc-500 flex items-center gap-1 hover:text-zinc-900 transition-colors"
                  >
                    {copiedField === 'captions' ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                    {copiedField === 'captions' ? 'Đã chép tất cả' : 'Sao chép tất cả'}
                  </button>
                </div>
                <div className="space-y-2">
                  {contentResult.captions.map((caption, idx) => (
                    <div key={idx} className="bg-white border border-zinc-200 rounded-xl p-3 text-sm text-zinc-700 leading-relaxed shadow-sm relative group">
                      <p className="whitespace-pre-wrap">{caption}</p>
                      <button
                        onClick={() => copyToClipboard(caption, `caption-${idx}`)}
                        className="absolute top-2 right-2 p-1.5 bg-zinc-100 text-zinc-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:text-zinc-900"
                      >
                        {copiedField === `caption-${idx}` ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hashtags Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-1.5">
                    <Hash size={16} className="text-zinc-500" />
                    Hashtags
                  </h3>
                  <button
                    onClick={() => copyToClipboard(contentResult.hashtags.join(' '), 'hashtags')}
                    className="text-xs font-medium text-zinc-500 flex items-center gap-1 hover:text-zinc-900 transition-colors"
                  >
                    {copiedField === 'hashtags' ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                    {copiedField === 'hashtags' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
                <div className="bg-white border border-zinc-200 rounded-xl p-3 text-sm text-blue-600 leading-relaxed shadow-sm font-medium flex flex-wrap gap-1">
                  {contentResult.hashtags.map((tag, idx) => (
                    <span key={idx} className="hover:underline cursor-pointer" onClick={() => copyToClipboard(tag, `tag-${idx}`)}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
