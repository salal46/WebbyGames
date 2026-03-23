import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ThumbsUp, Gamepad2, Info, Check } from 'lucide-react';
import { Game } from '../types';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';

const UpcomingGames: React.FC = () => {
  const [upcomingGames, setUpcomingGames] = useState<Game[]>([]);
  const { t } = useLanguage();

  useEffect(() => {
    loadUpcomingGames();
  }, []);

  const loadUpcomingGames = () => {
    const allGames = gameService.getAllGames();
    const upcoming = allGames.filter(g => g.isUpcoming).sort((a, b) => (b.votes || 0) - (a.votes || 0));
    setUpcomingGames(upcoming);
  };

  const handleVote = (id: string) => {
    gameService.voteForGame(id);
    loadUpcomingGames(); // Refresh to show new vote count
  };

  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="relative bg-dark-800 border-b border-dark-700 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-secondary/10 to-primary/10 pointer-events-none"></div>
        <div className="container mx-auto px-4 py-16 relative z-10 text-center">
          <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-6">
             <Clock className="text-secondary" size={32} />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 text-white">
            {t.upcomingGames || "Upcoming Games"}
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            {t.upcomingGamesDesc || "Vote for the games you are most excited about! High-voted games will be featured on the home page."}
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 mt-12">
        {upcomingGames.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {upcomingGames.map(game => (
              <div key={game.id} className="bg-dark-800 rounded-xl overflow-hidden shadow-lg border border-dark-700 hover:border-secondary/50 transition-all duration-300 group relative">
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={game.coverUrl} 
                    alt={game.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors"></div>
                  
                  {/* Votes Badge */}
                  <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-bold text-white z-10 flex items-center gap-2">
                    <ThumbsUp size={14} className="text-secondary" />
                    {game.votes || 0}
                  </div>
                </div>
                
                <div className="p-6">
                  <h3 className="text-xl font-bold text-white mb-2 truncate">
                    {game.title}
                  </h3>
                  <p className="text-gray-400 text-sm mb-6 line-clamp-2 min-h-[40px]">
                    {game.description}
                  </p>
                  
                  <div className="flex gap-2">
                    {gameService.hasVotedForGame(game.id) ? (
                      <button 
                        disabled
                        className="flex-1 flex items-center justify-center gap-2 bg-dark-600 text-gray-400 font-bold py-3 px-4 rounded-lg cursor-not-allowed"
                      >
                        <Check size={18} />
                        {t.voted || "Voted"}
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleVote(game.id)}
                        className="flex-1 flex items-center justify-center gap-2 bg-secondary hover:bg-secondary/80 text-white font-bold py-3 px-4 rounded-lg transition-colors"
                      >
                        <ThumbsUp size={18} />
                        {t.voteNow || "Vote Now"}
                      </button>
                    )}
                    <Link 
                      to={`/game/${game.id}`}
                      className="flex items-center justify-center gap-2 bg-dark-700 hover:bg-dark-600 text-white font-bold py-3 px-4 rounded-lg transition-colors"
                    >
                      <Info size={18} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-dark-800/50 border border-dashed border-dark-700 rounded-2xl">
             <Gamepad2 size={48} className="text-dark-600 mb-4" />
             <h3 className="text-xl font-bold text-white mb-2">{t.noUpcomingGames || "No Upcoming Games"}</h3>
             <p className="text-gray-400">{t.checkBackLater || "Check back later for new announcements!"}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpcomingGames;
