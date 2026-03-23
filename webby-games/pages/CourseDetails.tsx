import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Clock, User, BarChart, BookOpen, Star, CreditCard, Lock, CheckCircle, Server, AlertCircle, Check, X, PlayCircle } from 'lucide-react';
import { Course } from '../types';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';

const CourseDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const { t } = useLanguage();
  
  // Payment & Access State
  const [isPurchased, setIsPurchased] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentState, setPaymentState] = useState<'idle' | 'processing' | 'success'>('idle');
  const [processingStep, setProcessingStep] = useState('');
  
  // Payment Form State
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

  useEffect(() => {
    if (id) {
      const found = gameService.getCourseById(id);
      if (found) {
        setCourse(found);
        // Check if course is free or purchased
        if (found.price === 0 || gameService.hasPurchased(found.id)) {
            setIsPurchased(true);
        }
      } else {
        navigate('/courses');
      }
    }
  }, [id, navigate]);

  // Load Video Blob when purchased
  useEffect(() => {
    const loadVideo = async () => {
        if (isPurchased && course) {
            const blob = await gameService.getCourseVideo(course.id);
            if (blob) {
                const url = URL.createObjectURL(blob);
                setVideoSrc(url);
            }
        }
    };
    loadVideo();
    
    // Cleanup URL on unmount
    return () => {
        if (videoSrc) URL.revokeObjectURL(videoSrc);
    }
  }, [isPurchased, course]);

  // --- Payment Validation Logic (Reused) ---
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

    const rawNumber = paymentInfo.cardNumber.replace(/\s/g, '');
    if (!rawNumber || rawNumber.length < 13 || !luhnCheck(rawNumber)) {
      errors.number = t.cardErrorNumber;
      isValid = false;
    }

    const [month, year] = paymentInfo.expiry.split('/').map(Number);
    const now = new Date();
    const currentYear = parseInt(now.getFullYear().toString().substr(-2));
    const currentMonth = now.getMonth() + 1;

    if (!month || !year || month < 1 || month > 12 || year < currentYear || (year === currentYear && month < currentMonth)) {
      errors.expiry = t.cardErrorExpiry;
      isValid = false;
    }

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

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCard()) return;
    if (!course) return;

    setPaymentState('processing');
    setProcessingStep(t.steps.connecting);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setProcessingStep(t.steps.verifying);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setProcessingStep(t.steps.charging.replace('$2.00', `$${course?.price}`));
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setProcessingStep(t.steps.approved);
    await new Promise(resolve => setTimeout(resolve, 800));

    // Persist Purchase
    gameService.purchaseItem(course.id);

    setPaymentState('success');
    setIsPurchased(true);
    setTimeout(() => {
        setShowPaymentModal(false);
    }, 1500);
  };

  if (!course) return <div className="p-10 text-center text-white">...</div>;
  const cardType = getCardType(paymentInfo.cardNumber);

  return (
    <div className="pb-12 bg-dark-900 min-h-screen">
       {/* Payment Modal */}
       {showPaymentModal && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-dark-800 border border-yellow-500/30 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden relative">
               <button 
                  onClick={() => setShowPaymentModal(false)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-white"
               >
                  <X size={24} />
               </button>

               {paymentState === 'processing' ? (
                   <div className="p-12 text-center">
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
                        <h2 className="text-xl font-bold text-white mb-2">{processingStep}</h2>
                        <div className="mt-8 pt-4 border-t border-dark-700 flex justify-center items-center gap-2 text-yellow-500/60 text-xs">
                            <Lock size={12} />
                            <span>Verified by Visa & Mastercard SecureCode</span>
                        </div>
                   </div>
               ) : (
                   <div className="p-8">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="bg-yellow-500/20 p-3 rounded-full">
                                <CreditCard className="text-yellow-500" size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">{t.buyCourse}</h2>
                                <p className="text-sm text-gray-400">{course.title}</p>
                            </div>
                        </div>
                        
                        <form onSubmit={handlePurchase} className="space-y-4">
                             <div>
                                <label className="text-xs text-gray-400 block mb-1">{t.cardHolder}</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. JOHN DOE" 
                                    className="w-full bg-dark-900 border border-dark-600 rounded-lg p-3 text-white focus:border-yellow-500 focus:outline-none transition-colors"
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
                                        className={`w-full bg-dark-900 border rounded-lg p-3 pl-10 text-white focus:outline-none transition-colors font-mono ${paymentErrors.number ? 'border-red-500' : 'border-dark-600 focus:border-yellow-500'}`}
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
                                        className={`w-full bg-dark-900 border rounded-lg p-3 text-white focus:outline-none transition-colors font-mono ${paymentErrors.expiry ? 'border-red-500' : 'border-dark-600 focus:border-yellow-500'}`}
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
                                            className={`w-full bg-dark-900 border rounded-lg p-3 text-white focus:outline-none transition-colors font-mono ${paymentErrors.cvc ? 'border-red-500' : 'border-dark-600 focus:border-yellow-500'}`}
                                            value={paymentInfo.cvc} 
                                            onChange={handleCVCChange} 
                                            maxLength={4}
                                        />
                                        <Lock className="absolute right-3 top-3 text-gray-500" size={14} />
                                    </div>
                                    {paymentErrors.cvc && <div className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10} />{paymentErrors.cvc}</div>}
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-bold py-4 rounded-lg shadow-lg hover:shadow-yellow-500/40 hover:-translate-y-1 transition-all flex items-center justify-center gap-2 mt-4"
                            >
                                <Lock size={18} />
                                {t.confirmPurchase} - ${course.price.toFixed(2)}
                            </button>
                            
                            <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mt-2">
                                <Lock size={12} className="text-green-500" />
                                <span>{t.securePayment}</span>
                            </div>
                        </form>
                   </div>
               )}
            </div>
         </div>
      )}

      {/* Video Player Section */}
      <div className="w-full bg-black relative">
        <div className="container mx-auto px-4 py-8">
            <div className="aspect-video w-full bg-dark-800 rounded-xl overflow-hidden relative shadow-2xl border border-dark-700 flex items-center justify-center">
                {isPurchased ? (
                    <div className="w-full h-full relative group">
                        {videoSrc ? (
                            <video 
                                src={videoSrc} 
                                controls 
                                className="w-full h-full object-contain"
                                poster={course.thumbnailUrl}
                            />
                        ) : (
                             // Fallback Mock UI if no video uploaded but purchased
                            <div className="absolute inset-0 flex items-center justify-center bg-black">
                                <p className="text-gray-400">Loading Video...</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-center p-8 z-10">
                         <div className="w-20 h-20 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-dark-600">
                            <Lock size={32} className="text-gray-400" />
                         </div>
                         <h2 className="text-2xl font-bold text-white mb-2">{t.lockedContent}</h2>
                         <p className="text-gray-400 mb-6">{t.buyToUnlock}</p>
                         <button 
                            onClick={() => setShowPaymentModal(true)}
                            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 px-8 rounded-full transition-all hover:scale-105 shadow-lg shadow-yellow-500/20 flex items-center gap-2 mx-auto"
                         >
                            <CreditCard size={20} />
                            {t.buyCourse} - ${course.price.toFixed(2)}
                         </button>
                         {/* Background Image Blurred */}
                         <img src={course.thumbnailUrl} className="absolute inset-0 w-full h-full object-cover opacity-10 blur-md -z-10" alt="" />
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="container mx-auto px-4 mt-8">
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
                <div className="flex flex-wrap gap-2 mb-4">
                    <span className="bg-secondary/20 text-secondary px-3 py-1 rounded-full text-sm font-medium border border-secondary/20 flex items-center gap-1">
                        <BarChart size={14} /> {t.levels[course.level] || course.level}
                    </span>
                    <span className="bg-yellow-500/10 text-yellow-400 px-3 py-1 rounded-full text-sm font-medium border border-yellow-500/20 flex items-center gap-1">
                        <Star size={14} fill="currentColor" /> {course.rating}
                    </span>
                </div>
                <h1 className="text-3xl font-bold text-white mb-4">{course.title}</h1>
                <p className="text-gray-300 leading-relaxed text-lg mb-8">
                    {course.description}
                </p>

                {/* Course Content Mock */}
                <div className="bg-dark-800 rounded-xl p-6 border border-dark-700">
                    <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                        <BookOpen className="text-secondary" size={20} />
                        {t.courseIncludes}
                    </h3>
                    <div className="space-y-3">
                        {[1, 2, 3, 4, 5].map((i) => (
                             <div key={i} className="flex items-center justify-between p-3 bg-dark-900 rounded-lg border border-dark-700 hover:border-dark-600 transition-colors">
                                 <div className="flex items-center gap-3">
                                     <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${isPurchased ? 'bg-secondary text-white' : 'bg-dark-700 text-gray-500'}`}>
                                         {i}
                                     </div>
                                     <span className={isPurchased ? 'text-white' : 'text-gray-400'}>Lesson {i}: Introduction to Module {i}</span>
                                 </div>
                                 {isPurchased ? (
                                     <PlayCircle size={18} className="text-secondary" />
                                 ) : (
                                     <Lock size={16} className="text-gray-600" />
                                 )}
                             </div>
                        ))}
                        <div className="text-center text-gray-500 text-sm pt-2">
                            + {course.lessonsCount - 5} more lessons
                        </div>
                    </div>
                </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
                <div className="bg-dark-800 rounded-xl p-6 border border-dark-700">
                     <div className="text-3xl font-bold text-white mb-2">
                        {course.price > 0 ? `$${course.price.toFixed(2)}` : t.free}
                     </div>
                     {!isPurchased ? (
                        <button 
                            onClick={() => setShowPaymentModal(true)}
                            className="w-full bg-gradient-to-r from-secondary to-primary text-white font-bold py-3 rounded-lg shadow-lg hover:shadow-secondary/20 transition-all mb-4"
                        >
                            {t.buyCourse}
                        </button>
                     ) : (
                         <button className="w-full bg-green-600 text-white font-bold py-3 rounded-lg cursor-default flex items-center justify-center gap-2 mb-4">
                             <CheckCircle size={20} />
                             {t.coursePurchased}
                         </button>
                     )}

                     <div className="space-y-4 text-sm text-gray-400">
                        <div className="flex items-center justify-between py-2 border-b border-dark-700">
                            <span className="flex items-center gap-2"><User size={16}/> {t.instructor}</span>
                            <span className="text-white">{course.instructor}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-dark-700">
                            <span className="flex items-center gap-2"><Clock size={16}/> {t.duration}</span>
                            <span className="text-white">{course.duration}</span>
                        </div>
                         <div className="flex items-center justify-between py-2 border-b border-dark-700">
                            <span className="flex items-center gap-2"><BookOpen size={16}/> {t.lessons}</span>
                            <span className="text-white">{course.lessonsCount}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-dark-700">
                            <span className="flex items-center gap-2"><User size={16}/> {t.students}</span>
                            <span className="text-white">{course.students}</span>
                        </div>
                     </div>
                </div>
            </div>
         </div>
      </div>
    </div>
  );
};

export default CourseDetails;