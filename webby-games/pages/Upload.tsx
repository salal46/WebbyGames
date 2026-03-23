
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload as UploadIcon, CheckCircle, ShieldCheck, FileCode, Loader2, Key, CreditCard, Banknote, AlertCircle, Lock, Server, Check, Image as ImageIcon } from 'lucide-react';
import { GameCategory, Platform } from '../types';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';

const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: GameCategory.Action,
    platform: Platform.PC,
    uploaderName: '',
    price: 0,
    isUpcoming: false
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>('');
  
  const [uploadState, setUploadState] = useState<'idle' | 'processing_payment' | 'uploading' | 'scanning' | 'success'>('idle');
  const [accessCode, setAccessCode] = useState<string>('');
  
  // Payment State
  const [uploadType, setUploadType] = useState<'free' | 'paid'>('free');
  const [paymentInfo, setPaymentInfo] = useState({
    cardName: '',
    cardNumber: '',
    expiry: '',
    cvc: ''
  });
  const [paymentErrors, setPaymentErrors] = useState({
    number: '',
    expiry: '',
    cvc: ''
  });
  const [processingStep, setProcessingStep] = useState<string>('');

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

  // Luhn Algorithm for card validation
  const luhnCheck = (val: string) => {
    let checksum = 0;
    let j = 1;
    for (let i = val.length - 1; i >= 0; i--) {
      let calc = 0;
      calc = Number(val.charAt(i)) * j;
      if (calc > 9) {
        checksum = checksum + 1;
        calc = calc - 10;
      }
      checksum = checksum + calc;
      if (j === 1) { j = 2 } else { j = 1 };
    }
    return (checksum % 10) === 0;
  };

  const validateCard = () => {
    const errors = { number: '', expiry: '', cvc: '' };
    let isValid = true;

    // Card Number Validation
    const rawNumber = paymentInfo.cardNumber.replace(/\s/g, '');
    if (!rawNumber || rawNumber.length < 13 || !luhnCheck(rawNumber)) {
      errors.number = t.cardErrorNumber;
      isValid = false;
    }

    // Expiry Validation
    const [month, year] = paymentInfo.expiry.split('/').map(Number);
    const now = new Date();
    const currentYear = parseInt(now.getFullYear().toString().substr(-2));
    const currentMonth = now.getMonth() + 1;

    if (!month || !year || month < 1 || month > 12 || year < currentYear || (year === currentYear && month < currentMonth)) {
      errors.expiry = t.cardErrorExpiry;
      isValid = false;
    }

    // CVC Validation
    if (!paymentInfo.cvc || paymentInfo.cvc.length < 3) {
      errors.cvc = t.cardErrorCVC;
      isValid = false;
    }

    setPaymentErrors(errors);
    return isValid;
  };

  const getCardType = (number: string) => {
    const clean = number.replace(/\D/g, '');
    if (clean.startsWith('4')) return 'Visa';
    if (/^5[1-5]/.test(clean)) return 'Mastercard';
    return '';
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    // Format: 4 digits + space
    const formatted = value.replace(/(\d{4})(?=\d)/g, '$1 ').substr(0, 19);
    setPaymentInfo({ ...paymentInfo, cardNumber: formatted });
    if (paymentErrors.number) setPaymentErrors({...paymentErrors, number: ''});
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length >= 2) {
      value = value.substr(0, 2) + '/' + value.substr(2, 2);
    }
    setPaymentInfo({ ...paymentInfo, expiry: value.substr(0, 5) });
    if (paymentErrors.expiry) setPaymentErrors({...paymentErrors, expiry: ''});
  };

  const handleCVCChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').substr(0, 4);
    setPaymentInfo({ ...paymentInfo, cvc: value });
    if (paymentErrors.cvc) setPaymentErrors({...paymentErrors, cvc: ''});
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const fileName = file.name.toLowerCase();
      
      if (!fileName.endsWith('.zip') && !fileName.endsWith('.rar')) {
        alert(t.supportedFormats);
        e.target.value = '';
        setSelectedFile(null);
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          setCoverFile(file);
          setCoverPreview(URL.createObjectURL(file));
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.isUpcoming && !selectedFile) {
      alert(t.selectFile);
      return;
    }

    // Prevent submitting if already processing
    if (uploadState !== 'idle') return;

    if (uploadType === 'paid') {
        if (!validateCard()) {
            return;
        }
        // Simulate Real Payment Processing
        setUploadState('processing_payment');
        
        setProcessingStep(t.steps.connecting);
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        setProcessingStep(t.steps.verifying);
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        setProcessingStep(t.steps.charging);
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        setProcessingStep(t.steps.approved);
        await new Promise(resolve => setTimeout(resolve, 800));
    }

    setUploadState('uploading');
    
    // Convert cover to base64 if exists
    let coverBase64 = '';
    if (coverFile) {
        try {
            coverBase64 = await fileToBase64(coverFile);
        } catch (e) {
            console.error("Error converting image", e);
        }
    }

    setTimeout(async () => {
      try {
          setUploadState('scanning');
          
          // Add a small delay for scanning visualization
          await new Promise(r => setTimeout(r, 1500));

          const newGame = await gameService.uploadGame({
            ...formData,
            coverUrl: coverBase64 || undefined,
          }, selectedFile);

          if (newGame.accessCode) {
            setAccessCode(newGame.accessCode);
          }
          setUploadState('success');
      } catch (error: any) {
          setUploadState('idle'); // Go back to form
          if (error.message === 'DUPLICATE_GAME') {
             alert(t.duplicateGameError);
          } else if (error.message === 'DUPLICATE_FILE') {
             alert(t.duplicateFileError);
          } else {
             alert("Error: " + error.message);
          }
      }
    }, 2000);
  };

  if (uploadState === 'processing_payment') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-dark-800 border border-yellow-500/30 p-8 rounded-2xl max-w-md w-full text-center shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-transparent"></div>
          
          <div className="relative mb-8">
            <div className="w-24 h-24 bg-dark-900 rounded-full flex items-center justify-center mx-auto border-4 border-dark-700 relative z-10">
               {processingStep === t.steps.approved ? (
                   <CheckCircle className="text-green-500 animate-in zoom-in duration-300" size={48} />
               ) : (
                   <Server className="text-yellow-500 animate-pulse" size={40} />
               )}
            </div>
            {processingStep !== t.steps.approved && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-28 h-28 border-4 border-yellow-500/30 rounded-full border-t-yellow-500 animate-spin"></div>
                </div>
            )}
          </div>
          
          <h2 className="text-xl font-bold text-white mb-2 transition-all duration-300 min-h-[30px]">{processingStep}</h2>
          
          <div className="mt-6 flex flex-col gap-2">
            <div className={`flex items-center gap-3 text-sm transition-all duration-500 ${processingStep === t.steps.connecting || processingStep === t.steps.verifying || processingStep === t.steps.charging || processingStep === t.steps.approved ? 'opacity-100' : 'opacity-30'}`}>
                <div className={`w-2 h-2 rounded-full ${processingStep === t.steps.connecting ? 'bg-yellow-500 animate-ping' : 'bg-green-500'}`}></div>
                <span className="text-gray-400">Secure TLS Connection</span>
            </div>
            <div className={`flex items-center gap-3 text-sm transition-all duration-500 ${processingStep === t.steps.verifying || processingStep === t.steps.charging || processingStep === t.steps.approved ? 'opacity-100' : 'opacity-30'}`}>
                <div className={`w-2 h-2 rounded-full ${processingStep === t.steps.verifying ? 'bg-yellow-500 animate-ping' : 'bg-green-500'}`}></div>
                <span className="text-gray-400">Card Validation (Luhn)</span>
            </div>
             <div className={`flex items-center gap-3 text-sm transition-all duration-500 ${processingStep === t.steps.charging || processingStep === t.steps.approved ? 'opacity-100' : 'opacity-30'}`}>
                <div className={`w-2 h-2 rounded-full ${processingStep === t.steps.charging ? 'bg-yellow-500 animate-ping' : 'bg-green-500'}`}></div>
                <span className="text-gray-400">Transaction Authorization</span>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-dark-700 flex justify-center items-center gap-2 text-yellow-500/60 text-xs">
             <Lock size={12} />
             <span>Verified by Visa & Mastercard SecureCode</span>
          </div>
        </div>
      </div>
    );
  }

  if (uploadState === 'scanning') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-dark-800 border border-primary/30 p-8 rounded-2xl max-w-md w-full text-center shadow-2xl animate-pulse">
          <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <ShieldCheck className="text-primary absolute" size={40} />
            <Loader2 className="text-primary animate-spin absolute" size={60} />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">{t.scanning}</h2>
          <p className="text-gray-400">
            {t.scanDesc}
          </p>
          <div className="mt-6 h-2 w-full bg-dark-700 rounded-full overflow-hidden">
             <div className="h-full bg-primary animate-[wiggle_1s_ease-in-out_infinite] w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (uploadState === 'success') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-dark-800 border border-green-500/30 p-8 rounded-2xl max-w-md w-full text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-500 to-emerald-400"></div>
          
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="text-green-500" size={40} />
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-2">{t.successTitle}</h2>
          <p className="text-gray-400 mb-6">
            {t.successDesc}
          </p>
          
          {uploadType === 'paid' && (
             <div className="mb-4 text-yellow-400 text-sm font-bold bg-yellow-500/10 p-2 rounded border border-yellow-500/20 flex items-center justify-center gap-2">
                <CheckCircle size={16} />
                {t.paymentSuccess}
             </div>
          )}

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
                className="bg-primary hover:bg-primary-dark text-white px-6 py-2 rounded-lg transition-colors"
            >
                {t.enterAdmin}
            </button>
            <button 
                onClick={() => navigate('/')}
                className="bg-dark-700 hover:bg-dark-600 text-white px-6 py-2 rounded-lg transition-colors"
            >
                {t.home}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cardType = getCardType(paymentInfo.cardNumber);

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="bg-dark-800 border border-dark-700 rounded-2xl p-8 shadow-xl">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-primary/10 rounded-xl">
            <UploadIcon className="text-primary" size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{t.uploadTitle}</h1>
            <p className="text-sm text-gray-400">{t.uploadDesc}</p>
          </div>
        </div>

        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-8 flex gap-3 items-start">
          <ShieldCheck className="text-green-400 shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-green-300">
            {t.uploadSafe}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.gameName}</label>
              <input
                required
                type="text"
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none transition-colors"
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.devName}</label>
              <input
                required
                type="text"
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none transition-colors"
                value={formData.uploaderName}
                onChange={e => setFormData({...formData, uploaderName: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 text-sm font-bold mb-2">{t.desc}</label>
            <textarea
              required
              rows={4}
              className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none transition-colors"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            ></textarea>
          </div>

          {/* Cover Image Selection */}
          <div>
             <label className="block text-gray-300 text-sm font-bold mb-2">{t.selectCover}</label>
             <div className="flex gap-4 items-start">
                 <div 
                    onClick={() => coverInputRef.current?.click()}
                    className="w-32 h-32 bg-dark-900 border border-dark-700 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-dark-800 transition-colors flex-shrink-0"
                 >
                     {coverPreview ? (
                         <img src={coverPreview} alt="Cover Preview" className="w-full h-full object-cover rounded-xl" />
                     ) : (
                         <>
                             <ImageIcon className="text-gray-500 mb-1" size={24} />
                             <span className="text-xs text-gray-500 text-center px-1">{t.imageFormats}</span>
                         </>
                     )}
                 </div>
                 <div className="flex-grow">
                     <div 
                        onClick={() => coverInputRef.current?.click()}
                        className="h-32 flex flex-col justify-center px-4 bg-dark-900/50 rounded-xl border border-dark-800 cursor-pointer hover:bg-dark-900"
                     >
                        <p className="text-sm font-bold text-gray-300 mb-1">{coverFile ? coverFile.name : t.selectCover}</p>
                        <p className="text-xs text-gray-500">{t.changeFile}</p>
                     </div>
                 </div>
             </div>
             <input 
                ref={coverInputRef}
                type="file" 
                accept="image/*" 
                className="hidden"
                onChange={handleCoverChange}
             />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.category}</label>
              <select
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none"
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value as GameCategory})}
              >
                {Object.values(GameCategory).map(c => (
                  <option key={c} value={c}>{t.categories[c] || c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-bold mb-2">{t.platform}</label>
              <select
                className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none"
                value={formData.platform}
                onChange={e => setFormData({...formData, platform: e.target.value as Platform})}
              >
                {Object.values(Platform).map(p => (
                  <option key={p} value={p}>{t.platforms[p] || p}</option>
                ))}
              </select>
            </div>
          </div>

           {/* Price Input */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
                <label className="block text-gray-300 text-sm font-bold mb-2">{t.setGamePrice}</label>
                <div className="relative">
                  <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 pl-10 text-white focus:border-primary focus:outline-none transition-colors font-mono"
                      value={formData.price}
                      onChange={e => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                  />
                  <span className="absolute left-4 top-3 text-gray-500 font-bold">$</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{t.priceDesc}</p>
             </div>
             <div>
                <label className="block text-gray-300 text-sm font-bold mb-2">{t.isUpcoming || "Is this an upcoming game?"}</label>
                <div className="flex items-center h-[50px]">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={formData.isUpcoming}
                      onChange={e => setFormData({...formData, isUpcoming: e.target.checked})}
                    />
                    <div className="w-11 h-6 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    <span className="ml-3 text-sm font-medium text-gray-300">{formData.isUpcoming ? (t.yes || "Yes") : (t.no || "No")}</span>
                  </label>
                </div>
                <p className="text-xs text-gray-500 mt-1">{t.upcomingDesc || "Upcoming games will be featured if they receive enough votes."}</p>
             </div>
           </div>

          {/* Actual File Upload Input */}
          {!formData.isUpcoming && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer group ${
                selectedFile ? 'border-green-500 bg-green-500/10' : 'border-dark-600 bg-dark-900/50 hover:bg-dark-900'
              }`}
            >
              {selectedFile ? (
                <div className="text-green-400">
                   <FileCode className="mx-auto mb-2" size={40} />
                   <p className="font-bold">{selectedFile.name}</p>
                   <p className="text-xs mt-1">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                   <p className="text-xs text-green-300 mt-2">{t.changeFile}</p>
                </div>
              ) : (
                <>
                  <UploadIcon className="mx-auto text-gray-500 group-hover:text-primary mb-4 transition-colors" size={40} />
                  <p className="text-gray-300 font-medium mb-1">{t.selectFile}</p>
                  <p className="text-gray-500 text-xs">{t.supportedFormats}</p>
                </>
              )}
              <input 
                ref={fileInputRef}
                type="file" 
                className="hidden" 
                accept=".zip,.rar"
                onChange={handleFileChange}
              />
            </div>
          )}

          {/* Payment Form */}
          {uploadType === 'paid' && (
            <div className="bg-dark-900/50 p-6 rounded-xl border border-yellow-500/30 animate-fadeIn relative overflow-hidden">
                {/* Glow Effect */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 blur-3xl rounded-full pointer-events-none"></div>

                <div className="flex items-center gap-2 mb-4 text-yellow-400">
                    <CreditCard size={20} />
                    <h3 className="font-bold">{t.paymentDetails}</h3>
                </div>
                <div className="bg-yellow-500/10 text-yellow-200 text-sm p-3 rounded-lg mb-4 border border-yellow-500/20 flex justify-between items-center">
                    <span>{t.premiumFeature}</span>
                    <Lock size={14} className="text-yellow-500" />
                </div>
                <div className="space-y-4">
                    <div>
                        <label className="text-xs text-gray-400 block mb-1">{t.cardHolder}</label>
                        <input 
                            type="text" 
                            placeholder="e.g. JOHN DOE" 
                            className="w-full bg-dark-800 border border-dark-600 rounded-lg p-3 text-white focus:border-yellow-500 focus:outline-none transition-colors"
                            value={paymentInfo.cardName} 
                            onChange={e => setPaymentInfo({...paymentInfo, cardName: e.target.value.toUpperCase()})} 
                        />
                    </div>
                    <div>
                        <label className="text-xs text-gray-400 block mb-1">{t.cardNumber}</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                placeholder="0000 0000 0000 0000" 
                                className={`w-full bg-dark-800 border rounded-lg p-3 pl-10 text-white focus:outline-none transition-colors font-mono ${paymentErrors.number ? 'border-red-500' : 'border-dark-600 focus:border-yellow-500'}`}
                                value={paymentInfo.cardNumber} 
                                onChange={handleCardNumberChange} 
                                maxLength={19}
                            />
                            <div className="absolute left-3 top-3 text-gray-500">
                                {cardType === 'Visa' ? (
                                    <span className="font-bold text-blue-400 text-xs tracking-wider">VISA</span>
                                ) : cardType === 'Mastercard' ? (
                                    <span className="font-bold text-red-400 text-xs tracking-wider">MC</span>
                                ) : (
                                    <CreditCard size={18} />
                                )}
                            </div>
                            {cardType && (
                                <div className="absolute right-3 top-3 text-green-500">
                                    <Check size={16} />
                                </div>
                            )}
                            {paymentErrors.number && <div className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10} />{paymentErrors.number}</div>}
                        </div>
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="text-xs text-gray-400 block mb-1">{t.expiryDate}</label>
                            <input 
                                type="text" 
                                placeholder="MM/YY" 
                                className={`w-full bg-dark-800 border rounded-lg p-3 text-white focus:outline-none transition-colors font-mono ${paymentErrors.expiry ? 'border-red-500' : 'border-dark-600 focus:border-yellow-500'}`}
                                value={paymentInfo.expiry} 
                                onChange={handleExpiryChange} 
                                maxLength={5}
                            />
                            {paymentErrors.expiry && <div className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10} />{paymentErrors.expiry}</div>}
                        </div>
                        <div className="flex-1">
                            <label className="text-xs text-gray-400 block mb-1">{t.cvc}</label>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="123" 
                                    className={`w-full bg-dark-800 border rounded-lg p-3 text-white focus:outline-none transition-colors font-mono ${paymentErrors.cvc ? 'border-red-500' : 'border-dark-600 focus:border-yellow-500'}`}
                                    value={paymentInfo.cvc} 
                                    onChange={handleCVCChange} 
                                    maxLength={4}
                                />
                                <Lock className="absolute right-3 top-3 text-gray-500" size={14} />
                            </div>
                            {paymentErrors.cvc && <div className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10} />{paymentErrors.cvc}</div>}
                        </div>
                    </div>
                    
                    <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
                        <Lock size={12} className="text-green-500" />
                        <span>{t.securePayment}</span>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-dark-700 mt-2">
                        <span className="text-gray-300 font-medium">{t.price}</span>
                        <span className="text-2xl font-bold text-white">$2.00</span>
                    </div>
                </div>
            </div>
          )}

          <button
            type="submit"
            disabled={uploadState === 'uploading' || (!formData.isUpcoming && !selectedFile)}
            className={`w-full font-bold py-4 rounded-lg shadow-lg transition-all flex items-center justify-center gap-2 ${
              uploadState === 'uploading'
                ? 'opacity-70 cursor-wait bg-dark-700' 
                : uploadType === 'paid'
                    ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-black hover:shadow-yellow-500/40 hover:-translate-y-1'
                    : 'bg-gradient-to-r from-primary to-primary-dark text-white shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-1'
            }`}
          >
            {uploadState === 'uploading' 
                ? t.uploading 
                : uploadType === 'paid' ? <><Lock size={18} /> {t.payAndUpload}</> : t.uploadButton
            }
          </button>
        </form>
      </div>
    </div>
  );
};

export default UploadPage;
