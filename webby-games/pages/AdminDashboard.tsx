import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, Trash2, LogOut, LayoutGrid, Clock, Download, Home, AlertTriangle, HardDrive, Filter, CheckSquare, Square, RefreshCw, Archive, GraduationCap } from 'lucide-react';
import { Game, GameStatus, Stats, Course } from '../types';
import { gameService } from '../services/mockService';
import { useLanguage } from '../contexts/LanguageContext';

type Tab = 'games' | 'courses';

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('games');
  
  // Data State
  const [games, setGames] = useState<Game[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  
  // Filtering
  const [filter, setFilter] = useState<'All' | GameStatus>('All');
  const { t } = useLanguage();
  
  // Storage & Selection State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [storageInfo, setStorageInfo] = useState({ usedMB: 0, totalMB: 500, usedPercent: 0 });
  
  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmationCode, setDeleteConfirmationCode] = useState('');
  
  // Cleanup State
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanedSpace, setCleanedSpace] = useState<number | null>(null);

  // Complete Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadGameId, setUploadGameId] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPrice, setUploadPrice] = useState<number>(0);
  const [isUploadingFull, setIsUploadingFull] = useState(false);

  useEffect(() => {
    const isAdmin = localStorage.getItem('isAdmin');
    if (!isAdmin) {
      navigate('/admin');
      return;
    }
    loadData();
  }, [navigate, activeTab]);

  const loadData = () => {
    const allGames = gameService.getAllGames(true);
    setGames(allGames);
    
    // Load courses only if tab is courses (or pre-load both)
    // For simplicity, let's load both to update stats
    const allCourses = gameService.getAllCourses();
    setCourses(allCourses);

    setStats(gameService.getStats());
    setStorageInfo(gameService.getStorageUsage());
    setSelectedIds(new Set()); // Reset selection on reload
  };

  const handleLogout = () => {
    localStorage.removeItem('isAdmin');
    navigate('/');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  const handleStatusChange = (id: string, status: GameStatus) => {
    if (window.confirm(`Update status to ${status}?`)) {
      gameService.updateStatus(id, status);
      loadData();
    }
  };

  // --- Selection Logic ---
  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    const items = activeTab === 'games' ? filteredGames : courses;
    
    if (selectedIds.size === items.length && items.length > 0) {
      setSelectedIds(new Set());
    } else {
      const allIds = items.map(g => g.id);
      setSelectedIds(new Set(allIds));
    }
  };

  // --- Delete Modal Logic ---
  const openDeleteModal = (ids?: string[]) => {
    if (ids) {
      setSelectedIds(new Set(ids));
    }
    if (ids && ids.length === 0 && selectedIds.size === 0) return;
    setIsDeleteModalOpen(true);
    setDeleteConfirmationCode('');
  };

  const executeDelete = async () => {
    if (deleteConfirmationCode !== 'confirm' && deleteConfirmationCode !== 'حذف' && deleteConfirmationCode !== 'delete') {
      alert('Invalid code. Type "delete" or "حذف"');
      return;
    }

    const idsToDelete = Array.from(selectedIds) as string[];

    try {
      if (activeTab === 'games') {
        if (idsToDelete.length === games.length && idsToDelete.length > 0) {
            await gameService.deleteAllGames();
        } else {
            await gameService.deleteMultipleGames(idsToDelete);
        }
      } else {
        // Delete courses
        await gameService.deleteMultipleCourses(idsToDelete);
      }
      
      setIsDeleteModalOpen(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Error deleting');
    }
  };

  const handleCleanTemp = async () => {
    setIsCleaning(true);
    const freed = await gameService.cleanTempFiles();
    setIsCleaning(false);
    setCleanedSpace(freed);
    setTimeout(() => setCleanedSpace(null), 5000);
  };

  const openUploadModal = (id: string) => {
    setUploadGameId(id);
    setUploadFile(null);
    setUploadPrice(0);
    setIsUploadModalOpen(true);
  };

  const executeCompleteUpload = async () => {
    if (!uploadGameId || !uploadFile) return;
    setIsUploadingFull(true);
    try {
      await gameService.completeGameUpload(uploadGameId, uploadFile, uploadPrice);
      setIsUploadModalOpen(false);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Error uploading file');
    } finally {
      setIsUploadingFull(false);
    }
  };

  const filteredGames = filter === 'All' ? games : games.filter(g => g.status === filter);

  if (!stats) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-dark-900 pb-12 relative">
      
      {/* --- Delete Modal --- */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-dark-800 border border-red-500/50 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="bg-red-600/10 p-6 border-b border-red-500/20 flex items-center gap-4">
              <AlertTriangle className="text-red-500" size={32} />
              <div>
                <h2 className="text-xl font-bold text-white">Delete Permanently</h2>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex justify-between items-center bg-dark-900 p-4 rounded-lg border border-dark-700">
                <div className="text-gray-400 text-sm">Selected:</div>
                <div className="text-white font-bold text-lg">{selectedIds.size}</div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Type "delete" or "حذف":</label>
                <input 
                  type="text" 
                  value={deleteConfirmationCode}
                  onChange={(e) => setDeleteConfirmationCode(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white focus:border-red-500 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="p-6 bg-dark-900 border-t border-dark-700 flex gap-4">
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 py-3 rounded-lg bg-dark-700 text-gray-300 hover:bg-dark-600 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeDelete}
                className="flex-1 py-3 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Upload Modal --- */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-dark-800 border border-secondary/50 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="bg-secondary/10 p-6 border-b border-secondary/20 flex items-center gap-4">
              <Download className="text-secondary rotate-180" size={32} />
              <div>
                <h2 className="text-xl font-bold text-white">{t.completeUpload || "Complete Upload"}</h2>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm text-gray-400 mb-2">{t.uploadGameFile || "Upload Game File"}</label>
                <input 
                  type="file" 
                  accept=".zip,.rar"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white focus:border-secondary focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">{t.price || "Price ($)"}</label>
                <input 
                  type="number" 
                  min="0"
                  step="0.01"
                  value={uploadPrice}
                  onChange={(e) => setUploadPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-dark-900 border border-dark-600 rounded p-3 text-white focus:border-secondary focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="p-6 bg-dark-900 border-t border-dark-700 flex gap-4">
              <button 
                onClick={() => setIsUploadModalOpen(false)}
                disabled={isUploadingFull}
                className="flex-1 py-3 rounded-lg bg-dark-700 text-gray-300 hover:bg-dark-600 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={executeCompleteUpload}
                disabled={!uploadFile || isUploadingFull}
                className="flex-1 py-3 rounded-lg bg-secondary text-white font-bold hover:bg-secondary/80 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isUploadingFull ? <RefreshCw className="animate-spin" size={20} /> : <Download className="rotate-180" size={20} />}
                {isUploadingFull ? (t.uploading || "Uploading...") : (t.completeUpload || "Complete Upload")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Header */}
      <div className="bg-dark-800 border-b border-dark-700 p-4 mb-8">
        <div className="container mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <LayoutGrid className="text-primary" />
              {t.adminDashboard}
            </h1>
            
            <div className="flex items-center gap-4">
              <button onClick={handleGoHome} className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors">
                <Home size={18} /> {t.home}
              </button>
              <div className="h-6 w-px bg-dark-700"></div>
              <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors">
                <LogOut size={18} /> {t.logout}
              </button>
            </div>
          </div>

          {/* Storage Bar */}
          <div className="bg-dark-900 rounded-lg p-4 border border-dark-700 flex flex-col md:flex-row items-center gap-4">
             <div className="flex items-center gap-3 w-full md:w-auto">
                <div className={`p-2 rounded-lg ${storageInfo.usedPercent > 80 ? 'bg-red-500/20 text-red-500' : 'bg-primary/20 text-primary'}`}>
                    <HardDrive size={24} />
                </div>
                <div>
                    <div className="text-xs text-gray-400">{t.storageStatus}</div>
                    <div className="text-sm font-bold text-white">{storageInfo.usedMB} MB / {storageInfo.totalMB} MB</div>
                </div>
             </div>
             <div className="flex-grow w-full bg-dark-700 rounded-full h-4 overflow-hidden relative">
                <div 
                    className={`h-full transition-all duration-1000 ${storageInfo.usedPercent > 90 ? 'bg-red-500' : 'bg-gradient-to-r from-primary to-secondary'}`}
                    style={{ width: `${storageInfo.usedPercent}%` }}
                ></div>
             </div>
             <div className="text-sm font-mono text-gray-400 w-full md:w-auto text-center md:text-left">
                {100 - storageInfo.usedPercent}% {t.available}
             </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
           <div className={`bg-dark-800 p-6 rounded-xl border ${activeTab === 'games' ? 'border-primary' : 'border-dark-700'} shadow-lg transition-colors`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400">{t.totalGames}</h3>
              <LayoutGrid className="text-primary" />
            </div>
            <p className="text-3xl font-bold text-white">{stats.totalGames}</p>
          </div>
          <div className={`bg-dark-800 p-6 rounded-xl border ${activeTab === 'courses' ? 'border-primary' : 'border-dark-700'} shadow-lg transition-colors`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400">{t.totalCourses}</h3>
              <GraduationCap className="text-secondary" />
            </div>
            <p className="text-3xl font-bold text-white">{courses.length}</p>
          </div>
          <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400">{t.pendingGames}</h3>
              <Clock className="text-yellow-500" />
            </div>
            <p className="text-3xl font-bold text-white">{stats.pendingGames}</p>
          </div>
          <div className="bg-dark-800 p-6 rounded-xl border border-dark-700 shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-gray-400">{t.totalDownloads}</h3>
              <Download className="text-green-500" />
            </div>
            <p className="text-3xl font-bold text-white">{stats.totalDownloads}</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-6">
            <button
                onClick={() => { setActiveTab('games'); setSelectedIds(new Set()); }}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-bold transition-all ${
                    activeTab === 'games' 
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'bg-dark-800 text-gray-400 hover:bg-dark-700'
                }`}
            >
                <LayoutGrid size={20} />
                {t.tabGames}
            </button>
            <button
                onClick={() => { setActiveTab('courses'); setSelectedIds(new Set()); }}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-bold transition-all ${
                    activeTab === 'courses' 
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'bg-dark-800 text-gray-400 hover:bg-dark-700'
                }`}
            >
                <GraduationCap size={20} />
                {t.tabCourses}
            </button>
        </div>

        {/* Management Table Area */}
        <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden shadow-lg mb-8">
          {/* Toolbar */}
          <div className="p-4 border-b border-dark-700 flex flex-col md:flex-row gap-4 justify-between items-center bg-dark-800">
            <div className="flex items-center gap-3">
               <h3 className="text-xl font-bold text-white">
                   {activeTab === 'games' ? t.manageGames : t.manageCourses}
               </h3>
               {selectedIds.size > 0 && (
                   <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-bold animate-pulse">
                       {selectedIds.size}
                   </span>
               )}
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              {/* Filter Buttons - Only for Games */}
              {activeTab === 'games' && (
                  <div className="flex bg-dark-900 rounded-lg p-1 mr-4">
                      {(['All', GameStatus.Pending, GameStatus.Approved] as const).map(status => (
                        <button
                          key={status}
                          onClick={() => setFilter(status)}
                          className={`px-3 py-1 rounded text-xs ${
                            filter === status 
                              ? 'bg-dark-700 text-white shadow' 
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          {status === 'All' ? t.all : t.status[status] || status}
                        </button>
                      ))}
                  </div>
              )}

              {activeTab === 'games' && (
                <button 
                    onClick={handleCleanTemp}
                    disabled={isCleaning}
                    className="bg-dark-700 hover:bg-dark-600 text-green-400 text-xs px-3 py-2 rounded flex items-center gap-2 transition-colors"
                >
                    <RefreshCw size={14} className={isCleaning ? "animate-spin" : ""} />
                    {t.cleanTemp}
                </button>
              )}
              
              <div className="h-6 w-px bg-dark-600 mx-2"></div>

              <button 
                onClick={() => openDeleteModal()} 
                disabled={selectedIds.size === 0}
                className="bg-red-600 hover:bg-red-700 disabled:bg-dark-700 disabled:text-gray-500 text-white text-xs font-bold px-4 py-2 rounded flex items-center gap-2 transition-colors"
              >
                <Trash2 size={14} />
                {t.deleteSelected} ({selectedIds.size})
              </button>
              
              {activeTab === 'games' && (
                  <button 
                     onClick={() => {
                         const allIds = games.map(g => g.id);
                         openDeleteModal(allIds);
                     }}
                     className="bg-red-900/50 hover:bg-red-900 text-red-200 border border-red-800 text-xs font-bold px-4 py-2 rounded flex items-center gap-2 transition-colors"
                  >
                     <Archive size={14} />
                     {t.deleteAll}
                  </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-900 text-gray-400 text-sm">
                <tr>
                  <th className="p-4 w-12 text-center">
                    <button onClick={toggleSelectAll} className="text-gray-400 hover:text-white">
                        {selectedIds.size > 0 && selectedIds.size === (activeTab === 'games' ? filteredGames.length : courses.length) ? <CheckSquare size={20} /> : <Square size={20} />}
                    </button>
                  </th>
                  <th className="p-4 text-start">{activeTab === 'games' ? t.tableGame : t.tableCourse}</th>
                  {activeTab === 'games' && <th className="p-4 text-start">{t.tableSize}</th>}
                  {activeTab === 'courses' && <th className="p-4 text-start">{t.instructor}</th>}
                  {activeTab === 'courses' && <th className="p-4 text-start">{t.students}</th>}
                  {activeTab === 'courses' && <th className="p-4 text-start">{t.price}</th>}
                  {activeTab === 'games' && <th className="p-4 text-start">{t.tableDate}</th>}
                  {activeTab === 'games' && <th className="p-4 text-start">{t.tableStatus}</th>}
                  <th className="p-4 text-start">{t.tableActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-700">
                {activeTab === 'games' ? (
                    filteredGames.length > 0 ? (
                    filteredGames.map(game => (
                        <tr key={game.id} className={`hover:bg-dark-700/50 transition-colors ${selectedIds.has(game.id) ? 'bg-primary/5' : ''}`}>
                        <td className="p-4 text-center">
                            <button onClick={() => toggleSelect(game.id)} className={`${selectedIds.has(game.id) ? 'text-primary' : 'text-gray-600 hover:text-gray-400'}`}>
                                {selectedIds.has(game.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                            </button>
                        </td>
                        <td className="p-4">
                            <div className="flex items-center gap-3">
                            <img src={game.coverUrl} className="w-10 h-10 rounded object-cover border border-dark-600" alt="" />
                            <div>
                                <div className="font-semibold text-white">{game.title}</div>
                                <div className="text-xs text-gray-500">{game.uploaderName} • {t.categories[game.category] || game.category}</div>
                            </div>
                            </div>
                        </td>
                        <td className="p-4 text-gray-300 font-mono text-sm">{game.fileSize}</td>
                        <td className="p-4 text-sm text-gray-400">
                            {new Date(game.uploadDate).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                            <button 
                                onClick={() => handleStatusChange(game.id, game.status === GameStatus.Approved ? GameStatus.Pending : GameStatus.Approved)}
                                className={`px-2 py-1 rounded text-xs font-bold border ${
                                game.status === GameStatus.Approved 
                                    ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                                    : game.status === GameStatus.Rejected
                                    ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                    : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                                }`}
                            >
                            {t.status[game.status] || game.status}
                            </button>
                        </td>
                        <td className="p-4">
                            <div className="flex items-center gap-2">
                            {game.isUpcoming && (
                              <button
                                onClick={() => openUploadModal(game.id)}
                                disabled={(game.votes || 0) < 20000}
                                className={`p-2 rounded transition-colors ${
                                  (game.votes || 0) >= 20000
                                    ? 'bg-secondary hover:bg-secondary/80 text-white'
                                    : 'bg-dark-700 text-gray-500 cursor-not-allowed'
                                }`}
                                title={(game.votes || 0) >= 20000 ? t.completeUpload : t.needsMoreVotes}
                              >
                                <Download size={16} className="rotate-180" />
                              </button>
                            )}
                            <button 
                                onClick={() => openDeleteModal([game.id])}
                                className="p-2 bg-dark-700 hover:bg-red-600 text-gray-400 hover:text-white rounded transition-colors"
                            >
                                <Trash2 size={16} />
                            </button>
                            </div>
                        </td>
                        </tr>
                    ))
                    ) : (
                    <tr>
                        <td colSpan={6} className="p-12 text-center text-gray-500 flex flex-col items-center justify-center w-full">
                        <Archive size={40} className="mb-4 opacity-50" />
                        <p>{t.noGames}</p>
                        </td>
                    </tr>
                    )
                ) : (
                    // Courses Table
                    courses.length > 0 ? (
                        courses.map(course => (
                            <tr key={course.id} className={`hover:bg-dark-700/50 transition-colors ${selectedIds.has(course.id) ? 'bg-primary/5' : ''}`}>
                            <td className="p-4 text-center">
                                <button onClick={() => toggleSelect(course.id)} className={`${selectedIds.has(course.id) ? 'text-primary' : 'text-gray-600 hover:text-gray-400'}`}>
                                    {selectedIds.has(course.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                                </button>
                            </td>
                            <td className="p-4">
                                <div className="flex items-center gap-3">
                                <img src={course.thumbnailUrl} className="w-10 h-10 rounded object-cover border border-dark-600" alt="" />
                                <div>
                                    <div className="font-semibold text-white">{course.title}</div>
                                    <div className="text-xs text-gray-500">{t.levels[course.level] || course.level}</div>
                                </div>
                                </div>
                            </td>
                            <td className="p-4 text-gray-300 text-sm">{course.instructor}</td>
                            <td className="p-4 text-gray-300 font-mono text-sm">{course.students}</td>
                            <td className="p-4 text-gray-300 font-mono text-sm">{course.price > 0 ? `$${course.price}` : t.free}</td>
                            <td className="p-4">
                                <div className="flex items-center gap-2">
                                <button 
                                    onClick={() => openDeleteModal([course.id])}
                                    className="p-2 bg-dark-700 hover:bg-red-600 text-gray-400 hover:text-white rounded transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                                </div>
                            </td>
                            </tr>
                        ))
                        ) : (
                        <tr>
                            <td colSpan={6} className="p-12 text-center text-gray-500 flex flex-col items-center justify-center w-full">
                            <GraduationCap size={40} className="mb-4 opacity-50" />
                            <p>{t.noCourses}</p>
                            </td>
                        </tr>
                        )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;