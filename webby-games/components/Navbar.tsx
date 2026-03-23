import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Gamepad2, Menu, X, Upload, LayoutDashboard, Home, GraduationCap, Search, Video, Clock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { Language } from '../utils/translations';
import { gameService } from '../services/mockService';
import { Game, Course } from '../types';

interface NavLinkProps {
  to: string;
  icon: any;
  children: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

const NavLink: React.FC<NavLinkProps> = ({ to, icon: Icon, children, isActive, onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
      isActive 
        ? 'bg-primary text-white font-bold' 
        : 'text-gray-300 hover:text-white hover:bg-dark-700'
    }`}
  >
    <Icon size={18} />
    <span>{children}</span>
  </Link>
);

const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<{games: Game[], courses: Course[]}>({games: [], courses: []});
  
  const location = useLocation();
  const navigate = useNavigate();
  const { t, language, setLanguage } = useLanguage();
  const searchRef = useRef<HTMLDivElement>(null);

  const isPathActive = (path: string) => location.pathname === path;

  const handleLangChange = (lang: Language) => {
    setLanguage(lang);
    setIsOpen(false);
  };

  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      const query = searchQuery.toLowerCase();
      const games = gameService.getAllGames().filter(g => g.title.toLowerCase().includes(query));
      const courses = gameService.getAllCourses().filter(c => c.title.toLowerCase().includes(query));
      setSearchResults({ games, courses });
    } else {
      setSearchResults({ games: [], courses: [] });
    }
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResultClick = (path: string) => {
    navigate(path);
    setSearchQuery('');
    setIsSearchFocused(false);
    setIsOpen(false);
  };

  return (
    <nav className="bg-dark-800 border-b border-dark-700 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 text-2xl font-bold text-white group shrink-0">
            <div className="bg-gradient-to-tr from-primary to-secondary p-2 rounded-lg group-hover:scale-110 transition-transform">
              <Gamepad2 className="text-white" size={24} />
            </div>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary hidden sm:block">
              {t.appTitle}
            </span>
          </Link>

          {/* Global Search Bar */}
          <div className="flex-1 max-w-md mx-4 relative" ref={searchRef}>
            <div className="relative">
              <input
                type="text"
                placeholder={t.searchPlaceholder || "Search games and courses..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                className="w-full bg-dark-900 border border-dark-700 rounded-full py-2 pl-10 pr-4 text-white focus:border-primary focus:outline-none transition-colors"
              />
              <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
            </div>
            
            {/* Search Results Dropdown */}
            {isSearchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                {searchResults.games.length === 0 && searchResults.courses.length === 0 ? (
                  <div className="p-4 text-center text-gray-400">
                    {t.noGamesSearch || "No results found."}
                  </div>
                ) : (
                  <div className="py-2">
                    {searchResults.games.length > 0 && (
                      <div className="mb-2">
                        <div className="px-4 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider">
                          {t.tabGames || "Games"}
                        </div>
                        {searchResults.games.map(game => (
                          <button
                            key={game.id}
                            onClick={() => handleResultClick(`/game/${game.id}`)}
                            className="w-full text-left px-4 py-2 hover:bg-dark-700 flex items-center gap-3 transition-colors"
                          >
                            <Gamepad2 size={16} className="text-primary" />
                            <span className="text-white truncate">{game.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    
                    {searchResults.courses.length > 0 && (
                      <div>
                        <div className="px-4 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider">
                          {t.tabCourses || "Courses"}
                        </div>
                        {searchResults.courses.map(course => (
                          <button
                            key={course.id}
                            onClick={() => handleResultClick(`/course/${course.id}`)}
                            className="w-full text-left px-4 py-2 hover:bg-dark-700 flex items-center gap-3 transition-colors"
                          >
                            <Video size={16} className="text-secondary" />
                            <span className="text-white truncate">{course.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-2 lg:gap-4 shrink-0">
            <NavLink 
              to="/" 
              icon={Home} 
              isActive={isPathActive('/')}
              onClick={() => setIsOpen(false)}
            >
              {t.home}
            </NavLink>
            <NavLink 
              to="/courses" 
              icon={GraduationCap} 
              isActive={isPathActive('/courses')}
              onClick={() => setIsOpen(false)}
            >
              {t.courses}
            </NavLink>
            <NavLink 
              to="/upcoming" 
              icon={Clock} 
              isActive={isPathActive('/upcoming')}
              onClick={() => setIsOpen(false)}
            >
              {t.upcomingGames || "Upcoming"}
            </NavLink>
            <NavLink 
              to="/upload" 
              icon={Upload} 
              isActive={isPathActive('/upload')}
              onClick={() => setIsOpen(false)}
            >
              {t.upload}
            </NavLink>
            <div className="h-6 w-px bg-dark-700 mx-1 lg:mx-2"></div>
            
            {/* Language Switcher Desktop */}
            <div className="flex items-center gap-1 bg-dark-900 rounded-lg p-1">
               <button 
                onClick={() => handleLangChange('ar')}
                className={`px-2 py-1 text-xs rounded transition-colors ${language === 'ar' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'}`}
               >AR</button>
               <button 
                onClick={() => handleLangChange('en')}
                className={`px-2 py-1 text-xs rounded transition-colors ${language === 'en' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'}`}
               >EN</button>
               <button 
                onClick={() => handleLangChange('zh')}
                className={`px-2 py-1 text-xs rounded transition-colors ${language === 'zh' ? 'bg-primary text-white' : 'text-gray-400 hover:text-white'}`}
               >ZH</button>
            </div>

            <div className="h-6 w-px bg-dark-700 mx-1 lg:mx-2"></div>
            <NavLink 
              to="/admin" 
              icon={LayoutDashboard} 
              isActive={isPathActive('/admin')}
              onClick={() => setIsOpen(false)}
            >
              {t.admin}
            </NavLink>
          </div>

          {/* Mobile Menu Button */}
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="md:hidden text-gray-300 hover:text-white shrink-0 ml-2"
          >
            {isOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-dark-800 border-b border-dark-700 px-4 py-4 space-y-2">
          <NavLink 
            to="/" 
            icon={Home} 
            isActive={isPathActive('/')}
            onClick={() => setIsOpen(false)}
          >
            {t.home}
          </NavLink>
          <NavLink 
            to="/courses" 
            icon={GraduationCap} 
            isActive={isPathActive('/courses')}
            onClick={() => setIsOpen(false)}
          >
            {t.courses}
          </NavLink>
          <NavLink 
            to="/upcoming" 
            icon={Clock} 
            isActive={isPathActive('/upcoming')}
            onClick={() => setIsOpen(false)}
          >
            {t.upcomingGames || "Upcoming"}
          </NavLink>
          <NavLink 
            to="/upload" 
            icon={Upload} 
            isActive={isPathActive('/upload')}
            onClick={() => setIsOpen(false)}
          >
            {t.upload}
          </NavLink>
          <div className="flex justify-center gap-4 py-2 border-t border-b border-dark-700 my-2">
             <button onClick={() => handleLangChange('ar')} className={`text-sm ${language === 'ar' ? 'text-primary font-bold' : 'text-gray-400'}`}>العربية</button>
             <button onClick={() => handleLangChange('en')} className={`text-sm ${language === 'en' ? 'text-primary font-bold' : 'text-gray-400'}`}>English</button>
             <button onClick={() => handleLangChange('zh')} className={`text-sm ${language === 'zh' ? 'text-primary font-bold' : 'text-gray-400'}`}>中文</button>
          </div>
          <NavLink 
            to="/admin" 
            icon={LayoutDashboard} 
            isActive={isPathActive('/admin')}
            onClick={() => setIsOpen(false)}
          >
            {t.admin}
          </NavLink>
        </div>
      )}
    </nav>
  );
};

export default Navbar;