
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload as UploadIcon, CheckCircle, Video, GraduationCap, DollarSign, Clock, FileVideo, Key, Image as ImageIcon } from 'lucide-react';
import { CourseLevel } from '../types';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';
import { GoogleGenAI } from "@google/genai";

const UploadCourse: React.FC = () => {
  const navigate = useNavigate();
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructor: '',
    price: 0,
    duration: '',
    level: CourseLevel.Beginner
  });
  
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');

  const [uploadState, setUploadState] = useState<'idle' | 'analyzing' | 'uploading' | 'success'>('idle');
  const [accessCode, setAccessCode] = useState<string>('');
  const { t } = useLanguage();

  // Helper to convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setVideoFile(e.target.files[0]);
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          setThumbnailFile(file);
          setThumbnailPreview(URL.createObjectURL(file));
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
        alert("Please select a video file");
        return;
    }

    if (uploadState !== 'idle') return;
    
    setUploadState('analyzing');
    
    // Convert thumbnail to base64
    let thumbnailBase64 = '';
    if (thumbnailFile) {
        try {
            thumbnailBase64 = await fileToBase64(thumbnailFile);
        } catch(e) {
            console.error("Error processing thumbnail", e);
        }
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const promptText = `Analyze this course submission.
Title: ${formData.title}
Description: ${formData.description}

Determine if this course is strictly about programming, coding, software development, computer science, or IT. 
Answer with exactly 'YES' if it is a programming course, and 'NO' if it is about anything else (e.g., gaming, singing, cooking, general entertainment, etc.).`;

        const parts: any[] = [{ text: promptText }];
        
        if (thumbnailBase64) {
            const mimeType = thumbnailBase64.split(';')[0].split(':')[1];
            const base64Data = thumbnailBase64.split(',')[1];
            parts.push({
                inlineData: {
                    data: base64Data,
                    mimeType: mimeType
                }
            });
        }

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts }
        });

        const answer = response.text?.trim().toUpperCase();
        
        if (answer !== 'YES') {
            setUploadState('idle');
            alert((t as any).contentNotAllowed || "Sorry, this content is not allowed. The platform is for programming courses only.");
            return;
        }
    } catch (error) {
        console.error("AI Analysis failed", error);
        setUploadState('idle');
        alert((t as any).analysisError || "An error occurred while analyzing the content. Please try again.");
        return;
    }

    setUploadState('uploading');

    try {
        const newCourse = await gameService.uploadCourse({
            ...formData,
            // If thumbnailBase64 exists, use it, otherwise undefined (mockService will fallback to Picsum)
            thumbnailUrl: thumbnailBase64 || undefined
        }, videoFile);

        if (newCourse.accessCode) {
            setAccessCode(newCourse.accessCode);
        }
        
        setUploadState('success');
    } catch (error: any) {
        setUploadState('idle');
        if (error.message === 'DUPLICATE_COURSE') {
            alert(t.duplicateCourseError);
        } else if (error.message === 'DUPLICATE_FILE') {
            alert(t.duplicateFileError);
        } else {
            alert("Error: " + error.message);
        }
    }
  };

  if (uploadState === 'success') {
      return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
          <div className="bg-dark-800 border border-green-500/30 p-8 rounded-2xl max-w-md w-full text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-500 to-emerald-400"></div>
            
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="text-green-500" size={40} />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">{t.courseSuccessTitle}</h2>
            <p className="text-gray-400 mb-6">
              {t.courseSuccessDesc}
            </p>
  
            {/* Access Code Section */}
            <div className="bg-dark-900/80 border border-yellow-500/30 p-4 rounded-xl mb-6 relative group">
              <div className="flex items-center justify-center gap-2 mb-2 text-yellow-400">
                 <Key size={18} />
                 <span className="font-bold text-sm">{t.devCode}</span>
              </div>
              <div className="text-3xl font-mono font-bold text-white tracking-wider select-all bg-black/20 py-2 rounded">
                {accessCode}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {t.saveCode}
              </p>
            </div>
  
            <div className="flex gap-3 justify-center">
              <button 
                  onClick={() => navigate('/admin')}
                  className="bg-secondary hover:bg-secondary/80 text-white px-6 py-2 rounded-lg transition-colors"
              >
                  {t.enterAdmin}
              </button>
              <button 
                  onClick={() => navigate('/courses')}
                  className="bg-dark-700 hover:bg-dark-600 text-white px-6 py-2 rounded-lg transition-colors"
              >
                  {t.courses}
              </button>
            </div>
          </div>
        </div>
      );
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="bg-dark-800 border border-dark-700 rounded-2xl p-8 shadow-xl">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-secondary/10 rounded-xl">
            <GraduationCap className="text-secondary" size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{t.uploadCourseTitle}</h1>
            <p className="text-sm text-gray-400">{t.coursesHeroDesc}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.courseTitle}</label>
              <input
                required
                type="text"
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-secondary focus:outline-none transition-colors"
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.instructor}</label>
              <input
                required
                type="text"
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-secondary focus:outline-none transition-colors"
                value={formData.instructor}
                onChange={e => setFormData({...formData, instructor: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 text-sm font-bold mb-2">{t.courseDesc}</label>
            <textarea
              required
              rows={4}
              className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-secondary focus:outline-none transition-colors"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            ></textarea>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.courseDuration}</label>
              <div className="relative">
                  <input
                    required
                    type="text"
                    placeholder="e.g. 10h 30m"
                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 pl-10 text-white focus:border-secondary focus:outline-none transition-colors"
                    value={formData.duration}
                    onChange={e => setFormData({...formData, duration: e.target.value})}
                  />
                  <Clock className="absolute left-3 top-3 text-gray-500" size={18} />
              </div>
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.coursePrice}</label>
              <div className="relative">
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 pl-10 text-white focus:border-secondary focus:outline-none transition-colors"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
                  />
                  <DollarSign className="absolute left-3 top-3 text-gray-500" size={18} />
              </div>
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.courseLevel}</label>
              <select
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-secondary focus:outline-none"
                value={formData.level}
                onChange={e => setFormData({...formData, level: e.target.value as CourseLevel})}
              >
                {Object.values(CourseLevel).map(l => (
                  <option key={l} value={l}>{t.levels[l] || l}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Thumbnail Selection */}
          <div>
             <label className="block text-gray-300 text-sm font-bold mb-2">{t.selectThumbnail}</label>
             <div className="flex gap-4 items-start">
                 <div 
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="w-40 h-28 bg-dark-900 border border-dark-700 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-secondary hover:bg-dark-800 transition-colors flex-shrink-0"
                 >
                     {thumbnailPreview ? (
                         <img src={thumbnailPreview} alt="Thumbnail Preview" className="w-full h-full object-cover rounded-xl" />
                     ) : (
                         <>
                             <ImageIcon className="text-gray-500 mb-1" size={24} />
                             <span className="text-xs text-gray-500 text-center px-1">{t.imageFormats}</span>
                         </>
                     )}
                 </div>
                 <div className="flex-grow">
                     <div 
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="h-28 flex flex-col justify-center px-4 bg-dark-900/50 rounded-xl border border-dark-800 cursor-pointer hover:bg-dark-900"
                     >
                        <p className="text-sm font-bold text-gray-300 mb-1">{thumbnailFile ? thumbnailFile.name : t.selectThumbnail}</p>
                        <p className="text-xs text-gray-500">{t.changeFile}</p>
                     </div>
                 </div>
             </div>
             <input 
                ref={thumbnailInputRef}
                type="file" 
                accept="image/*" 
                className="hidden"
                onChange={handleThumbnailChange}
             />
          </div>

          {/* Video File Upload */}
           <div>
             <label className="block text-gray-300 text-sm font-bold mb-2">{t.videoFile}</label>
             <div 
                onClick={() => videoInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer group ${
                videoFile ? 'border-secondary bg-secondary/10' : 'border-dark-600 bg-dark-900/50 hover:bg-dark-900'
                }`}
            >
                {videoFile ? (
                <div className="text-secondary">
                    <FileVideo className="mx-auto mb-2" size={40} />
                    <p className="font-bold">{videoFile.name}</p>
                    <p className="text-xs mt-1">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                    <p className="text-xs text-secondary/70 mt-2">{t.changeFile}</p>
                </div>
                ) : (
                <>
                    <Video className="mx-auto text-gray-500 group-hover:text-secondary mb-4 transition-colors" size={40} />
                    <p className="text-gray-300 font-medium mb-1">{t.selectVideo}</p>
                    <p className="text-gray-500 text-xs">MP4, WebM, Ogg</p>
                </>
                )}
                <input 
                ref={videoInputRef}
                type="file" 
                className="hidden" 
                accept="video/*"
                onChange={handleVideoChange}
                />
            </div>
          </div>

          <button
            type="submit"
            disabled={uploadState === 'uploading' || uploadState === 'analyzing'}
            className={`w-full font-bold py-4 rounded-lg shadow-lg transition-all flex items-center justify-center gap-2 ${
              uploadState === 'uploading' || uploadState === 'analyzing'
                ? 'opacity-70 cursor-wait bg-dark-700 text-gray-300' 
                : 'bg-secondary hover:bg-secondary/90 text-white hover:-translate-y-1 shadow-secondary/20'
            }`}
          >
            {uploadState === 'analyzing' ? (
                <>
                   <div className="w-5 h-5 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin"></div>
                   <span className="text-secondary">جاري فحص المحتوى...</span>
                </>
            ) : uploadState === 'uploading' ? (
                <>
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                   <span>Processing & Uploading...</span>
                </>
            ) : (
                <>
                    <UploadIcon size={20} />
                    {t.uploadCourseBtn}
                </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default UploadCourse;
