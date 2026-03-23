import React from 'react';
import { Link } from 'react-router-dom';
import { Download, Star, Monitor, Smartphone, Globe, Gamepad, Clock } from 'lucide-react';
import { Game, Platform } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface GameCardProps {
  game: Game;
}

const GameCard: React.FC<GameCardProps> = ({ game }) => {
  const { t } = useLanguage();

  const getPlatformIcon = (p: Platform) => {
    switch (p) {
      case Platform.PC: return <Monitor size={14} />;
      case Platform.Mobile: return <Smartphone size={14} />;
      case Platform.Web: return <Globe size={14} />;
      default: return <Gamepad size={14} />;
    }
  };

  return (
    <div className="bg-dark-800 rounded-xl overflow-hidden shadow-lg border border-dark-700 hover:border-primary/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-cyan-500/10 group relative">
      <div className="relative h-48 overflow-hidden">
        <img 
          src={game.coverUrl} 
          alt={game.title} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded text-xs font-semibold text-white z-10">
          {t.categories[game.category] || game.category}
        </div>
        
        {/* Price Badge */}
        <div className={`absolute bottom-2 left-2 px-3 py-1 rounded-full text-sm font-bold shadow-lg z-10 ${game.price > 0 ? 'bg-yellow-500 text-black' : 'bg-green-500 text-white'}`}>
           {game.price > 0 ? `$${game.price.toFixed(2)}` : t.free}
        </div>

        {/* Upcoming Badge */}
        {game.isUpcoming && (
          <div className="absolute top-2 left-2 bg-secondary/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold text-white z-10 flex items-center gap-1 shadow-lg">
            <Clock size={12} />
            {t.upcomingGames || "Upcoming"}
          </div>
        )}
      </div>
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-bold text-white truncate group-hover:text-primary transition-colors max-w-[70%]">
            {game.title}
          </h3>
          <div className="flex items-center text-yellow-400 gap-1 text-sm">
            <Star size={14} fill="currentColor" />
            <span>{game.rating > 0 ? game.rating.toFixed(1) : '-'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-gray-400 text-xs mb-4">
          <span className="flex items-center gap-1 bg-dark-700 px-2 py-1 rounded">
            {getPlatformIcon(game.platform)}
            {t.platforms[game.platform] || game.platform}
          </span>
          <span className="flex items-center gap-1">
            <Download size={12} />
            {game.downloads}
          </span>
        </div>

        <Link 
          to={`/game/${game.id}`}
          className={`block w-full text-center py-2 rounded-lg transition-colors font-semibold ${game.price > 0 ? 'bg-dark-700 hover:bg-yellow-500 hover:text-black text-white' : 'bg-dark-700 hover:bg-primary text-white'}`}
        >
          {t.gameDetails}
        </Link>
      </div>
    </div>
  );
};

export default GameCard;