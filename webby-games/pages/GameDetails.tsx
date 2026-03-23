import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Download, Star, User, Calendar, MessageSquare, ShieldCheck, Share2, Monitor, CreditCard, Lock, AlertCircle, Server, CheckCircle, Check, X, ThumbsUp, Clock } from 'lucide-react';
import { Game } from '../types';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';

const GameDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [game, setGame] = useState<Game | null>(null);
  const [commentText, setCommentText] = useState('');
  const [userRating, setUserRating] = useState(5);
  const [isDownloading, setIsDownloading] = useState(false);
  const { t } = useLanguage();

  // Payment State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [paymentState, setPaymentState] = useState<'idle' | 'processing' | 'success'>('idle');
  const [processingStep, setProcessingStep] = useState('');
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
      const found = gameService.getGameById(id);
      if (found) {
        setGame(found);
        // Check if user already purchased/owns this game
        if (found.price === 0 || gameService.hasPurchased(found.id)) {
            setIsPaid(true);
        }
      } else {
        navigate('/');
      }
    }
  }, [id, navigate]);

  // --- Payment Validation Logic (Copied from Upload.tsx for consistency) ---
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

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCard()) return;
    if (!game) return;

    setPaymentState('processing');
    setProcessingStep(t.steps.connecting);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setProcessingStep(t.steps.verifying);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setProcessingStep(t.steps.charging);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setProcessingStep(t.steps.approved);
    await new Promise(resolve => setTimeout(resolve, 800));

    // Persist purchase
    gameService.purchaseItem(game.id);

    setPaymentState('success');
    setIsPaid(true);
    setTimeout(() => {
        setShowPaymentModal(false);
        handleDownload(true); // Auto download after purchase
    }, 1500);
  };

  // --- End Payment Logic ---

  const handleDownloadClick = () => {
    if (game && game.price > 0 && !isPaid) {
        setShowPaymentModal(true);
    } else {
        handleDownload();
    }
  };

  const handleDownload = async (skipCheck = false) => {
    if (!game) return;
    setIsDownloading(true);

    try {
        const result = await gameService.downloadGameFile(game.id);
        let blob: Blob;
        let filename: string;

        if (result) {
            blob = result.blob;
            filename = result.fileName;
        } else {
            const fileContent = `Game: ${game.title}\nDeveloper: ${game.uploaderName}\nPrice: ${game.price > 0 ? '$'+game.price : 'Free'}`;
            blob = new Blob([fileContent], { type: 'text/plain' });
            filename = game.fileName || `${game.title}_readme.txt`;
        }

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        gameService.incrementDownload(game.id);
        setGame({ ...game, downloads: game.downloads + 1 });
    } catch (e) {
        alert("Error downloading file");
        console.error(e);
    } finally {
        setIsDownloading(false);
    }
  };

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!game || !commentText.trim()) return;

    gameService.addComment(game.id, 'User', commentText, userRating);
    setGame(gameService.getGameById(game.id) || null);
    setCommentText('');
  };

  const handleVote = () => {
    if (!game) return;
    gameService.voteForGame(game.id);
    setGame({ ...game, votes: (game.votes || 0) + 1 });
  };

  if (!game) return <div className="p-10 text-center text-white">...</div>;
  const cardType = getCardType(paymentInfo.cardNumber);

  return (
    <div className="pb-12 relative">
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
                                <h2 className="text-xl font-bold text-white">{t.purchaseGame}</h2>
                                <p className="text-sm text-gray-400">{game.title}</p>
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
                                {t.confirmPurchase} - ${game.price.toFixed(2)}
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

      {/* Header Banner */}
      <div className="h-64 md:h-80 w-full relative overflow-hidden">
        <img src={game.coverUrl} alt={game.title} className="w-full h-full object-cover blur-sm opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-900 to-transparent"></div>
        <div className="absolute bottom-0 w-full container mx-auto px-4 pb-8 flex items-end gap-6">
          <img 
            src={game.coverUrl} 
            alt={game.title} 
            className="w-32 h-32 md:w-48 md:h-48 object-cover rounded-xl border-4 border-dark-800 shadow-2xl hidden sm:block"
          />
          <div className="mb-2 w-full">
             <div className="flex justify-between items-end">
                <div>
                    <div className="flex gap-2 mb-2">
                        {game.isUpcoming && (
                          <span className="bg-secondary/20 text-secondary px-3 py-0.5 rounded-full text-sm font-medium border border-secondary/20 flex items-center gap-1">
                            <Clock size={14} />
                            {t.upcomingGames || "Upcoming"}
                          </span>
                        )}
                        <span className="bg-primary/20 text-primary px-3 py-0.5 rounded-full text-sm font-medium border border-primary/20">
                            {t.categories[game.category] || game.category}
                        </span>
                        <span className="bg-secondary/20 text-secondary px-3 py-0.5 rounded-full text-sm font-medium border border-secondary/20">
                            {t.platforms[game.platform] || game.platform}
                        </span>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-bold text-white mb-2">{game.title}</h1>
                    <div className="flex items-center gap-4 text-gray-300 text-sm">
                        <span className="flex items-center gap-1"><User size={14}/> {game.uploaderName}</span>
                        <span className="flex items-center gap-1"><Calendar size={14}/> {new Date(game.uploadDate).toLocaleDateString()}</span>
                    </div>
                </div>
                {game.price > 0 && (
                    <div className="bg-yellow-500 text-black px-6 py-2 rounded-xl text-2xl font-bold shadow-lg shadow-yellow-500/20">
                        ${game.price.toFixed(2)}
                    </div>
                )}
             </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-dark-800 rounded-xl p-6 border border-dark-700">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-6 bg-primary rounded"></span>
                {t.aboutGame}
              </h2>
              <p className="text-gray-300 leading-relaxed whitespace-pre-line">{game.description}</p>
            </div>

            {/* Comments Section */}
            <div className="bg-dark-800 rounded-xl p-6 border border-dark-700">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <MessageSquare className="text-primary" size={20} />
                {t.comments} ({game.comments.length})
              </h2>

              {/* Add Comment Form */}
              <form onSubmit={handleComment} className="mb-8 bg-dark-900/50 p-4 rounded-lg">
                <div className="flex gap-2 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setUserRating(star)}
                      className={`transition-transform hover:scale-110 ${star <= userRating ? 'text-yellow-400' : 'text-gray-600'}`}
                    >
                      <Star fill="currentColor" size={24} />
                    </button>
                  ))}
                </div>
                <textarea
                  className="w-full bg-dark-900 border border-dark-700 rounded-lg p-3 text-white focus:border-primary focus:outline-none mb-3"
                  placeholder={t.writeComment}
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                ></textarea>
                <button type="submit" className="bg-primary hover:bg-primary-dark text-white px-6 py-2 rounded-lg font-medium transition-colors">
                  {t.addComment}
                </button>
              </form>

              {/* Comments List */}
              <div className="space-y-4">
                {game.comments.length > 0 ? (
                    game.comments.map(comment => (
                    <div key={comment.id} className="border-b border-dark-700 pb-4 last:border-0">
                        <div className="flex justify-between items-start mb-2">
                        <div className="font-bold text-white">{comment.username}</div>
                        <div className="flex text-yellow-400 text-xs">
                            {[...Array(5)].map((_, i) => (
                            <Star key={i} size={12} fill={i < comment.rating ? "currentColor" : "none"} className={i >= comment.rating ? "text-dark-600" : ""} />
                            ))}
                        </div>
                        </div>
                        <p className="text-gray-400 text-sm">{comment.content}</p>
                    </div>
                    ))
                ) : (
                    <p className="text-gray-500 text-center py-4">{t.noComments}</p>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-dark-800 rounded-xl p-6 border border-dark-700 sticky top-24">
              <div className="flex justify-between items-center mb-6">
                <div className="text-center flex-1 border-l border-dark-700">
                  <div className="text-3xl font-bold text-white">{game.rating.toFixed(1)}</div>
                  <div className="text-xs text-gray-500">{t.rating}</div>
                </div>
                {game.isUpcoming ? (
                  <div className="text-center flex-1">
                    <div className="text-3xl font-bold text-white">{game.votes || 0}</div>
                    <div className="text-xs text-gray-500">{t.votes || "Votes"}</div>
                  </div>
                ) : (
                  <div className="text-center flex-1">
                    <div className="text-3xl font-bold text-white">{game.downloads}</div>
                    <div className="text-xs text-gray-500">{t.downloads}</div>
                  </div>
                )}
              </div>

              <div className="bg-green-500/10 border border-green-500/20 p-3 rounded-lg mb-4 flex items-center gap-2">
                <ShieldCheck className="text-green-400" size={20} />
                <span className="text-green-200 text-xs font-semibold">{t.fileSafe}</span>
              </div>

              {game.isUpcoming ? (
                gameService.hasVotedForGame(game.id) ? (
                  <button
                    disabled
                    className="w-full font-bold py-4 rounded-xl flex items-center justify-center gap-2 mb-4 transition-all bg-dark-600 text-gray-400 cursor-not-allowed"
                  >
                    <Check size={24} />
                    {t.voted || "Voted"}
                  </button>
                ) : (
                  <button
                    onClick={handleVote}
                    className="w-full font-bold py-4 rounded-xl flex items-center justify-center gap-2 mb-4 transition-all hover:scale-105 shadow-lg bg-secondary hover:bg-secondary/80 text-white shadow-secondary/20"
                  >
                    <ThumbsUp size={24} />
                    {t.voteNow || "Vote Now"}
                  </button>
                )
              ) : (
                <button
                  onClick={handleDownloadClick}
                  disabled={isDownloading}
                  className={`w-full font-bold py-4 rounded-xl flex items-center justify-center gap-2 mb-4 transition-all hover:scale-105 shadow-lg ${
                      game.price > 0 && !isPaid 
                      ? 'bg-yellow-500 hover:bg-yellow-400 text-black shadow-yellow-500/20' 
                      : 'bg-green-600 hover:bg-green-700 text-white shadow-green-600/20'
                  }`}
                >
                  {isDownloading ? (
                     <span>{t.downloading}</span>
                  ) : (
                      <>
                          {game.price > 0 && !isPaid ? (
                              <>
                                  <CreditCard size={24} />
                                  {t.buyFor} ${game.price.toFixed(2)}
                              </>
                          ) : (
                              <>
                                  <Download size={24} />
                                  {game.price > 0 ? t.downloadOwned : t.download}
                              </>
                          )}
                      </>
                  )}
                </button>
              )}
              
              <div className="space-y-3 text-sm text-gray-400">
                <div className="flex justify-between py-2 border-b border-dark-700">
                  <span className="flex items-center gap-2"><Monitor size={14}/> {t.os}</span>
                  <span className="text-white">Windows / Mac</span>
                </div>
                <div className="flex justify-between py-2 border-b border-dark-700">
                  <span>{t.fileName}</span>
                  <span className="text-white truncate max-w-[150px]">{game.fileName}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-dark-700">
                  <span>{t.fileSize}</span>
                  <span className="text-white">{game.fileSize}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-dark-700">
                  <span>{t.license}</span>
                  <span className="text-white">{game.price > 0 ? `$${game.price}` : t.free}</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default GameDetails;