import React, { useState, useRef, useEffect } from 'react';
import { Clapperboard, Image as ImageIcon, Video, AlertCircle, Wand2, Download, Key, Layers, Music, Film, Settings, Monitor, Palette, Sparkles, Zap } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { GoogleGenAI } from "@google/genai";
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const ImageToVideo: React.FC = () => {
  const { t } = useLanguage();
  
  // Tabs: 'ai' (Veo) | 'luma' | 'ffmpeg'
  const [mode, setMode] = useState<'ai' | 'luma' | 'ffmpeg'>('ai');

  // --- AI Mode State (Google Veo) ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hasKey, setHasKey] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // --- Luma AI Mode State ---
  const [lumaKey, setLumaKey] = useState(localStorage.getItem('luma_key') || '');
  const [lumaImageUrl, setLumaImageUrl] = useState('');
  const [lumaVideoUrl, setLumaVideoUrl] = useState<string | null>(null);
  const [lumaProcessing, setLumaProcessing] = useState(false);
  const [lumaError, setLumaError] = useState<string | null>(null);

  // --- FFmpeg Mode State ---
  const imagesInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [ffmpeg] = useState(new FFmpeg());
  const [loaded, setLoaded] = useState(false);
  const [inputImages, setInputImages] = useState<File[]>([]);
  const [inputAudio, setInputAudio] = useState<File | null>(null);
  
  // Professional Settings
  const [fps, setFps] = useState(24);
  const [resolution, setResolution] = useState<'1080' | '720'>('1080');
  const [enhanceColors, setEnhanceColors] = useState(false);
  const [smoothTransitions, setSmoothTransitions] = useState(false);

  const [logs, setLogs] = useState<string[]>([]);
  const [ffmpegVideoUrl, setFfmpegVideoUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    checkKey();
    loadFfmpeg();
  }, []);

  // --- AI Key Logic ---
  const checkKey = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio && await aistudio.hasSelectedApiKey()) {
      setHasKey(true);
    }
  };

  const handleSelectKey = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio) {
      await aistudio.openSelectKey();
      setTimeout(checkKey, 1000);
    }
  };

  // --- Luma Logic ---
  const handleLumaGenerate = async () => {
     if(!lumaKey || !lumaImageUrl) return;
     localStorage.setItem('luma_key', lumaKey);
     setLumaProcessing(true);
     setLumaError(null);
     setLumaVideoUrl(null);

     try {
         // Create Generation
         const createResponse = await fetch('https://api.lumalabs.ai/dream-machine/v1/generations', {
             method: 'POST',
             headers: {
                 'Authorization': `Bearer ${lumaKey}`,
                 'Content-Type': 'application/json'
             },
             body: JSON.stringify({
                 image_url: lumaImageUrl,
                 prompt: prompt || "Animate this image",
                 aspect_ratio: "16:9",
                 loop: false
             })
         });

         if (!createResponse.ok) {
             const err = await createResponse.json();
             throw new Error(err.message || 'Luma API Error');
         }

         const createData = await createResponse.json();
         const generationId = createData.id;

         // Poll for status
         let completed = false;
         let retries = 0;
         while (!completed && retries < 60) {
             await new Promise(r => setTimeout(r, 5000)); // Poll every 5s
             const pollResponse = await fetch(`https://api.lumalabs.ai/dream-machine/v1/generations/${generationId}`, {
                 headers: { 'Authorization': `Bearer ${lumaKey}` }
             });
             const pollData = await pollResponse.json();
             
             if (pollData.state === 'completed') {
                 completed = true;
                 setLumaVideoUrl(pollData.assets.video);
             } else if (pollData.state === 'failed') {
                 throw new Error("Generation failed");
             }
             retries++;
         }
     } catch (e: any) {
         console.error(e);
         setLumaError(e.message || "Failed to generate with Luma. Note: Luma API often blocks browser requests (CORS).");
     } finally {
         setLumaProcessing(false);
     }
  };

  // --- FFmpeg Logic ---
  const loadFfmpeg = async () => {
    try {
        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
        // Hook logs
        ffmpeg.on('log', ({ message }) => {
            setLogs(prev => [...prev.slice(-4), message]);
        });
        
        await ffmpeg.load({
            coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
            wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });
        setLoaded(true);
    } catch (e) {
        console.error("Failed to load FFmpeg", e);
        setLogs(prev => [...prev, "Failed to load FFmpeg WASM. Check console."]);
    }
  };

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
        // Sort files by name to ensure sequence order
        const files = Array.from(e.target.files).sort((a: File, b: File) => a.name.localeCompare(b.name));
        setInputImages(files);
        setFfmpegVideoUrl(null);
    }
  };

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        setInputAudio(e.target.files[0]);
    }
  };

  const runFfmpeg = async () => {
    if (!loaded) return;
    setIsProcessing(true);
    setLogs([]);
    setFfmpegVideoUrl(null);

    try {
        setLogs(prev => [...prev, "Preparing files..."]);
        
        // 1. Write Images
        for (let i = 0; i < inputImages.length; i++) {
            const file = inputImages[i];
            const name = `img${String(i).padStart(3, '0')}.jpg`;
            await ffmpeg.writeFile(name, await fetchFile(file));
        }

        // 2. Write Audio
        let hasAudio = false;
        if (inputAudio) {
            await ffmpeg.writeFile('audio.mp3', await fetchFile(inputAudio));
            hasAudio = true;
        }

        // 3. Construct Video Filters (vf)
        const filters: string[] = [];
        const w = resolution === '1080' ? 1920 : 1280;
        const h = resolution === '1080' ? 1080 : 720;
        filters.push(`scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`);

        if (enhanceColors) {
             filters.push('eq=contrast=1.1:saturation=1.2');
        }

        if (smoothTransitions) {
            filters.push('tblend=all_mode=average');
        }

        const vfString = filters.join(',');

        // 4. Construct Command
        const args = [
            '-framerate', fps.toString(),
            '-i', 'img%03d.jpg'
        ];

        if (hasAudio) {
            args.push('-i', 'audio.mp3');
        }

        args.push(
            '-vf', vfString,
            '-c:v', 'libx264',
            '-pix_fmt', 'yuv420p',
            '-preset', 'ultrafast', 
            '-crf', '23'
        );

        if (hasAudio) {
            args.push('-c:a', 'aac', '-shortest');
        }

        args.push('output.mp4');

        setLogs(prev => [...prev, `Running FFmpeg...`]);
        await ffmpeg.exec(args);

        // 5. Read Output
        const data = await ffmpeg.readFile('output.mp4');
        const url = URL.createObjectURL(new Blob([(data as Uint8Array).buffer], { type: 'video/mp4' }));
        setFfmpegVideoUrl(url);

        // Cleanup
        for (let i = 0; i < inputImages.length; i++) {
            await ffmpeg.deleteFile(`img${String(i).padStart(3, '0')}.jpg`);
        }
        if (hasAudio) await ffmpeg.deleteFile('audio.mp3');
        await ffmpeg.deleteFile('output.mp4');

    } catch (e: any) {
        console.error(e);
        setLogs(prev => [...prev, `Error: ${e.message}`]);
    } finally {
        setIsProcessing(false);
    }
  };

  // --- AI (Veo) Logic ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setImagePreview(url);
      setGeneratedVideoUrl(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result.split(',')[1]);
        } else {
          reject(new Error("Failed to convert file"));
        }
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleGenerate = async () => {
    if (!imageFile) return;
    setIsGenerating(true);
    setError(null);

    try {
      const aistudio = (window as any).aistudio;
      if (aistudio && !await aistudio.hasSelectedApiKey()) {
        await aistudio.openSelectKey();
        if (!await aistudio.hasSelectedApiKey()) {
            throw new Error("API Key selection failed");
        }
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const base64Image = await fileToBase64(imageFile);

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt || 'Animate this image naturally',
        image: {
          imageBytes: base64Image,
          mimeType: imageFile.type,
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({operation: operation});
      }

      if (operation.response?.generatedVideos?.[0]?.video?.uri) {
         const downloadLink = operation.response.generatedVideos[0].video.uri;
         const videoUrlWithKey = `${downloadLink}&key=${process.env.API_KEY}`;
         setGeneratedVideoUrl(videoUrlWithKey);
      } else {
         throw new Error("No video URI returned.");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate video");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="pb-12 min-h-screen bg-dark-900">
      {/* Hero */}
      <section className="bg-dark-800 border-b border-dark-700 py-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-secondary/10 to-primary/10 pointer-events-none"></div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary/20">
             <Clapperboard className="text-white" size={32} />
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-4">{t.itvTitle}</h1>
          <p className="text-gray-400 max-w-2xl mx-auto">{t.itvDesc}</p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        
        {/* Mode Switcher */}
        <div className="flex flex-wrap justify-center mb-8">
            <div className="bg-dark-800 p-1 rounded-xl border border-dark-700 flex gap-2">
                <button
                    onClick={() => setMode('ai')}
                    className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all ${mode === 'ai' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white'}`}
                >
                    <Wand2 size={18} />
                    {t.aiMode}
                </button>
                 <button
                    onClick={() => setMode('luma')}
                    className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all ${mode === 'luma' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-400 hover:text-white'}`}
                >
                    <Zap size={18} />
                    {t.lumaMode}
                </button>
                <button
                    onClick={() => setMode('ffmpeg')}
                    className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all ${mode === 'ffmpeg' ? 'bg-secondary text-white shadow-lg shadow-secondary/20' : 'text-gray-400 hover:text-white'}`}
                >
                    <Layers size={18} />
                    {t.ffmpegMode}
                </button>
            </div>
        </div>

        {mode === 'ai' && (
            // --- AI CONTENT ---
            <>
                {/* API Key Check */}
                {!hasKey && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 p-6 rounded-xl mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                    <Key className="text-yellow-500" size={24} />
                    <div>
                        <h3 className="font-bold text-white">{t.connectAi}</h3>
                        <p className="text-sm text-yellow-200/70">{t.connectAiDesc}</p>
                    </div>
                    </div>
                    <button 
                    onClick={handleSelectKey}
                    className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-lg transition-colors"
                    >
                    {t.connectBtn}
                    </button>
                </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Input Section */}
                    <div className="space-y-6">
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer h-64 flex flex-col items-center justify-center relative overflow-hidden group ${
                            imageFile ? 'border-primary bg-dark-800' : 'border-dark-600 bg-dark-800/50 hover:bg-dark-800'
                            }`}
                        >
                            {imagePreview ? (
                                <>
                                    <img src={imagePreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-30 transition-opacity" />
                                    <div className="relative z-10">
                                        <ImageIcon className="mx-auto text-primary mb-2" size={32} />
                                        <p className="text-white font-bold text-shadow">{t.changeFile}</p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <ImageIcon className="mx-auto text-gray-500 group-hover:text-primary mb-4 transition-colors" size={48} />
                                    <p className="text-gray-300 font-medium">{t.selectImage}</p>
                                </>
                            )}
                            <input 
                                ref={fileInputRef}
                                type="file" 
                                className="hidden" 
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </div>

                        <div>
                            <label className="block text-gray-400 text-sm mb-2">{t.imagePrompt}</label>
                            <textarea 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                className="w-full bg-dark-800 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none h-32 resize-none"
                                placeholder="e.g. A cinematic pan of the mountains, slow motion..."
                            ></textarea>
                        </div>

                        <button 
                            onClick={handleGenerate}
                            disabled={!imageFile || isGenerating}
                            className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 text-lg shadow-lg transition-all ${
                                !imageFile || isGenerating 
                                ? 'bg-dark-700 text-gray-500 cursor-not-allowed' 
                                : 'bg-gradient-to-r from-primary to-secondary text-white hover:scale-[1.02] shadow-primary/25'
                            }`}
                        >
                            {isGenerating ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    {t.generating}
                                </>
                            ) : (
                                <>
                                    <Wand2 size={24} />
                                    {t.generateVideo}
                                </>
                            )}
                        </button>
                        
                        {error && (
                            <div className="bg-red-500/10 text-red-400 p-4 rounded-lg flex items-center gap-2 text-sm border border-red-500/20">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}
                    </div>

                    {/* Output Section */}
                    <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden flex flex-col">
                        <div className="p-4 border-b border-dark-700 bg-dark-900/50">
                            <h3 className="font-bold text-white flex items-center gap-2">
                                <Video size={20} className="text-secondary" />
                                Preview
                            </h3>
                        </div>
                        <div className="flex-grow bg-black flex items-center justify-center min-h-[300px] relative">
                            {generatedVideoUrl ? (
                                <video 
                                    src={generatedVideoUrl} 
                                    controls 
                                    autoPlay 
                                    loop 
                                    className="w-full h-full max-h-[500px] object-contain"
                                />
                            ) : (
                                <div className="text-center p-8 opacity-50">
                                    {isGenerating ? (
                                        <div className="space-y-4">
                                            <div className="w-16 h-16 border-4 border-secondary/30 border-t-secondary rounded-full animate-spin mx-auto"></div>
                                            <p className="text-secondary animate-pulse">AI is dreaming...</p>
                                        </div>
                                    ) : (
                                        <>
                                            <Video size={48} className="mx-auto text-gray-600 mb-2" />
                                            <p className="text-gray-500">Your video will appear here</p>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                        {generatedVideoUrl && (
                            <div className="p-4 border-t border-dark-700 flex justify-end">
                                <a 
                                    href={generatedVideoUrl} 
                                    download="rihla_generated_video.mp4"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="bg-dark-700 hover:bg-dark-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                                >
                                    <Download size={18} />
                                    {t.downloadVideo}
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            </>
        )}

        {mode === 'luma' && (
             // --- LUMA CONTENT ---
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div className="bg-blue-900/20 border border-blue-500/30 p-4 rounded-xl">
                        <h3 className="font-bold text-blue-400 mb-2 flex items-center gap-2">
                            <Key size={16} /> {t.lumaKey}
                        </h3>
                        <input 
                            type="password"
                            placeholder={t.lumaKeyPlaceholder}
                            value={lumaKey}
                            onChange={(e) => setLumaKey(e.target.value)}
                            className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:border-blue-500 focus:outline-none mb-2"
                        />
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-2">{t.lumaImageUrl}</label>
                        <input 
                            type="text"
                            placeholder={t.lumaImageUrlPlaceholder}
                            value={lumaImageUrl}
                            onChange={(e) => setLumaImageUrl(e.target.value)}
                            className="w-full bg-dark-800 border border-dark-700 rounded-lg p-3 text-white focus:border-blue-500 focus:outline-none"
                        />
                         <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                             <AlertCircle size={12} /> {t.lumaDisclaimer}
                         </p>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-2">{t.imagePrompt}</label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full bg-dark-800 border border-dark-700 rounded-lg p-3 text-white focus:border-blue-500 focus:outline-none h-32 resize-none"
                            placeholder="Describe the movement..."
                        ></textarea>
                    </div>

                    <button 
                        onClick={handleLumaGenerate}
                        disabled={!lumaKey || !lumaImageUrl || lumaProcessing}
                        className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 text-lg shadow-lg transition-all ${
                            !lumaKey || !lumaImageUrl || lumaProcessing
                            ? 'bg-dark-700 text-gray-500 cursor-not-allowed' 
                            : 'bg-blue-600 hover:bg-blue-500 text-white hover:scale-[1.02] shadow-blue-600/25'
                        }`}
                    >
                        {lumaProcessing ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                {t.generating}
                            </>
                        ) : (
                            <>
                                <Zap size={24} />
                                {t.generateVideo}
                            </>
                        )}
                    </button>

                     {lumaError && (
                        <div className="bg-red-500/10 text-red-400 p-4 rounded-lg flex items-center gap-2 text-sm border border-red-500/20">
                            <AlertCircle size={16} />
                            {lumaError}
                        </div>
                    )}
                </div>

                <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-dark-700 bg-dark-900/50">
                        <h3 className="font-bold text-white flex items-center gap-2">
                            <Video size={20} className="text-blue-500" />
                            Luma Preview
                        </h3>
                    </div>
                    <div className="flex-grow bg-black flex items-center justify-center min-h-[300px] relative">
                         {lumaVideoUrl ? (
                             <video 
                                src={lumaVideoUrl} 
                                controls 
                                autoPlay 
                                loop 
                                className="w-full h-full max-h-[500px] object-contain"
                             />
                         ) : (
                             <div className="text-center p-8 opacity-50">
                                 {lumaImageUrl ? (
                                     <img src={lumaImageUrl} alt="Source" className="max-h-64 opacity-50 mx-auto mb-4 rounded" />
                                 ) : (
                                     <Video size={48} className="mx-auto text-gray-600 mb-2" />
                                 )}
                                 <p className="text-gray-500">
                                     {lumaProcessing ? "Talking to Luma API..." : "Video output will appear here"}
                                 </p>
                             </div>
                         )}
                    </div>
                </div>
            </div>
        )}

        {mode === 'ffmpeg' && (
            // --- FFmpeg CONTENT ---
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    {/* Images Upload */}
                    <div>
                        <label className="block text-gray-400 text-sm mb-2">{t.uploadImages}</label>
                        <div 
                            onClick={() => imagesInputRef.current?.click()}
                            className="bg-dark-800 border border-dark-600 rounded-xl p-6 text-center hover:border-secondary cursor-pointer transition-colors"
                        >
                            <Layers className="mx-auto text-secondary mb-2" size={32} />
                            <p className="font-bold text-white">{t.selectImages}</p>
                            <p className="text-xs text-gray-500">{inputImages.length > 0 ? `${inputImages.length} ${t.imagesSelected}` : "JPG, PNG (Auto Sorted)"}</p>
                            <input 
                                ref={imagesInputRef} 
                                type="file" 
                                multiple 
                                accept="image/png, image/jpeg" 
                                className="hidden" 
                                onChange={handleImagesChange}
                            />
                        </div>
                    </div>

                    {/* Audio Upload */}
                    <div>
                        <label className="block text-gray-400 text-sm mb-2">{t.uploadAudio}</label>
                        <div 
                            onClick={() => audioInputRef.current?.click()}
                            className="bg-dark-800 border border-dark-600 rounded-xl p-4 flex items-center gap-4 hover:border-secondary cursor-pointer transition-colors"
                        >
                            <Music className="text-gray-400" size={24} />
                            <div className="flex-grow text-start">
                                <p className="font-bold text-sm text-white">{inputAudio ? inputAudio.name : t.selectAudio}</p>
                            </div>
                            <input 
                                ref={audioInputRef} 
                                type="file" 
                                accept="audio/mpeg" 
                                className="hidden" 
                                onChange={handleAudioChange}
                            />
                        </div>
                    </div>

                    {/* Pro Settings */}
                    <div className="bg-dark-800 p-4 rounded-xl border border-dark-700 space-y-4">
                         <div className="flex items-center gap-2 mb-2 text-white font-bold">
                             <Settings size={18} /> Settings
                         </div>

                         {/* Resolution */}
                         <div className="flex justify-between items-center">
                            <label className="text-sm text-gray-400 flex items-center gap-2"><Monitor size={14}/> {t.resolution}</label>
                            <select 
                                value={resolution} 
                                onChange={(e) => setResolution(e.target.value as any)}
                                className="bg-dark-900 border border-dark-600 rounded p-1 text-sm text-white focus:border-secondary focus:outline-none"
                            >
                                <option value="1080">{t.qualityOptions.q1080}</option>
                                <option value="720">{t.qualityOptions.q720}</option>
                            </select>
                         </div>

                         {/* FPS */}
                         <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-sm text-gray-400 flex items-center gap-2"><Film size={14}/> {t.fps}</label>
                                <span className="text-xs font-mono text-secondary">{fps} fps</span>
                            </div>
                            <input 
                                type="range" 
                                min="1" 
                                max="60" 
                                step="1" 
                                value={fps}
                                onChange={(e) => setFps(parseInt(e.target.value))}
                                className="w-full accent-secondary"
                            />
                         </div>
                         
                         {/* Enhancement Toggles */}
                         <div className="flex flex-col gap-2 pt-2 border-t border-dark-700">
                             <label className="flex items-center gap-3 cursor-pointer group">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${enhanceColors ? 'bg-secondary border-secondary' : 'border-gray-500 bg-transparent'}`}>
                                    {enhanceColors && <Sparkles size={12} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={enhanceColors} onChange={(e) => setEnhanceColors(e.target.checked)} />
                                <span className="text-sm text-gray-300 group-hover:text-white transition-colors flex items-center gap-2"><Palette size={14}/> {t.enhanceColors}</span>
                             </label>

                             <label className="flex items-center gap-3 cursor-pointer group">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${smoothTransitions ? 'bg-secondary border-secondary' : 'border-gray-500 bg-transparent'}`}>
                                    {smoothTransitions && <Sparkles size={12} className="text-white" />}
                                </div>
                                <input type="checkbox" className="hidden" checked={smoothTransitions} onChange={(e) => setSmoothTransitions(e.target.checked)} />
                                <span className="text-sm text-gray-300 group-hover:text-white transition-colors flex items-center gap-2"><Wand2 size={14}/> {t.smoothTransitions}</span>
                             </label>
                         </div>
                    </div>

                    {/* Action */}
                    <button 
                        onClick={runFfmpeg}
                        disabled={inputImages.length === 0 || isProcessing || !loaded}
                        className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 text-lg shadow-lg transition-all ${
                            inputImages.length === 0 || isProcessing || !loaded
                            ? 'bg-dark-700 text-gray-500 cursor-not-allowed' 
                            : 'bg-secondary hover:bg-secondary/90 text-white hover:scale-[1.02] shadow-secondary/25'
                        }`}
                    >
                         {isProcessing ? (
                             <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                {t.processing}
                             </>
                         ) : (
                             <>
                                <Film size={24} />
                                {t.render}
                             </>
                         )}
                    </button>

                    {/* Logs */}
                    <div className="bg-black/50 p-4 rounded-lg font-mono text-xs text-gray-400 h-32 overflow-y-auto border border-dark-700">
                        <div className="text-secondary font-bold mb-1 border-b border-dark-700 pb-1">{t.logs}:</div>
                        {logs.length === 0 && <span className="opacity-50">Waiting...</span>}
                        {logs.map((log, i) => (
                            <div key={i}>{log}</div>
                        ))}
                    </div>
                </div>

                {/* Output */}
                <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-dark-700 bg-dark-900/50">
                        <h3 className="font-bold text-white flex items-center gap-2">
                            <Video size={20} className="text-secondary" />
                            Preview
                        </h3>
                    </div>
                    <div className="flex-grow bg-black flex items-center justify-center min-h-[300px] relative">
                         {ffmpegVideoUrl ? (
                             <video 
                                src={ffmpegVideoUrl} 
                                controls 
                                className="w-full h-full max-h-[500px] object-contain"
                             />
                         ) : (
                             <div className="text-center p-8 opacity-50">
                                <Film size={48} className="mx-auto text-gray-600 mb-2" />
                                <p className="text-gray-500">Video output will appear here</p>
                             </div>
                         )}
                    </div>
                    {ffmpegVideoUrl && (
                        <div className="p-4 border-t border-dark-700 flex justify-end">
                            <a 
                                href={ffmpegVideoUrl} 
                                download="rihla_pro_video.mp4"
                                className="bg-dark-700 hover:bg-dark-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                            >
                                <Download size={18} />
                                {t.downloadVideo}
                            </a>
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default ImageToVideo;