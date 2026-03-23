import React, { useState, useEffect } from 'react';
import { Search, Filter, Gamepad2 } from 'lucide-react';
import { Game, GameCategory } from '../types';
import { gameService } from '../services/mockService';
import GameCard from '../components/GameCard';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

const Home: React.FC = () => {
  const [games, setGames] = useState<Game[]>([]);
  const [filteredGames, setFilteredGames] = useState<Game[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const { t } = useLanguage();

  useEffect(() => {
    loadGames();
  }, []);

  const loadGames = () => {
    const allGames = gameService.getAllGames();
    setGames(allGames);
    setFilteredGames(allGames);
  };

  useEffect(() => {
    let result = games;

    if (searchTerm) {
      result = result.filter(g => g.title.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    if (selectedCategory !== 'All') {
      result = result.filter(g => g.category === selectedCategory);
    }

    setFilteredGames(result);
  }, [searchTerm, selectedCategory, games]);

  const votingGames = filteredGames.filter(g => g.isUpcoming && (g.votes || 0) >= 20000);
  const mainGames = filteredGames.filter(g => !g.isUpcoming);

  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="relative bg-dark-800 border-b border-dark-700 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-secondary/10 pointer-events-none"></div>
        <div className="container mx-auto px-4 py-16 relative z-10 text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
            {t.heroTitle}
          </h1>
          <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
            {t.heroDesc}
          </p>
          {games.length === 0 && (
            <Link to="/upload" className="inline-block bg-primary hover:bg-primary-dark text-white font-bold py-3 px-8 rounded-full transition-colors">
              {t.beFirst}
            </Link>
          )}
        </div>
      </section>

      <div className="container mx-auto px-4 -mt-8">
        {/* Search Bar */}
        <div className="relative max-w-2xl mx-auto mb-12 z-20">
          <input
            type="text"
            placeholder={t.searchPlaceholder || "Search for a game..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-dark-800 border border-dark-700 rounded-full py-4 pl-12 pr-6 text-white text-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50 shadow-xl transition-all"
          />
          <Search className="absolute left-4 top-4 text-gray-500" size={24} />
        </div>

        {/* Voting List Section */}
        {votingGames.length > 0 && (
          <div className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-secondary/20 p-3 rounded-lg">
                <Gamepad2 className="text-secondary" size={28} />
              </div>
              <h2 className="text-3xl font-bold text-white">{t.votingList || "Voting List"}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {votingGames.map(game => (
                <GameCard 
                  key={game.id} 
                  game={game} 
                />
              ))}
            </div>
          </div>
        )}

        {/* Main Games Grid */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-primary/20 p-3 rounded-lg">
              <Gamepad2 className="text-primary" size={28} />
            </div>
            <h2 className="text-3xl font-bold text-white">{t.mainList || "Main List"}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mainGames.length > 0 ? (
              mainGames.map(game => (
                <GameCard 
                  key={game.id} 
                  game={game} 
                />
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-500 bg-dark-800/50 rounded-2xl border border-dashed border-dark-700">
                <Gamepad2 size={48} className="mb-4 text-dark-600" />
                <p className="text-lg mb-2">
                  {games.length === 0 ? t.noGames : t.noGamesSearch}
                </p>
                {games.length === 0 && (
                  <p className="text-sm">{t.startUploading}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;