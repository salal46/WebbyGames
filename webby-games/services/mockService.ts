import { Game, GameStatus, GameCategory, Platform, Stats, Course, CourseLevel } from '../types';

const STORAGE_KEY = 'nexus_games_db_v2';
const COURSES_STORAGE_KEY = 'nexus_courses_db_v1';
const PURCHASES_KEY = 'nexus_purchases_v1';
const DB_NAME = 'NexusGamesFileDB';
const DB_VERSION = 1;
const STORE_NAME = 'game_files';

// Initial Mock Data - Empty
const INITIAL_GAMES: Game[] = [];
const INITIAL_COURSES: Course[] = []; // Cleared as requested

// --- IndexedDB Helpers for Real File Storage ---
const openFileDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME); // Key is gameId, Value is Blob/File
      }
    };
  });
};

const saveFileToDB = async (key: string, file: File): Promise<void> => {
  const db = await openFileDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(file, key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

const getFileFromDB = async (key: string): Promise<File | Blob | null> => {
  const db = await openFileDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
};

const deleteFileFromDB = async (key: string): Promise<void> => {
  const db = await openFileDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// --- LocalStorage Helpers for Games ---
const getStoredGames = (): Game[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_GAMES));
    return INITIAL_GAMES;
  }
  return JSON.parse(stored);
};

const saveGames = (games: Game[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
};

// --- LocalStorage Helpers for Courses ---
const getStoredCourses = (): Course[] => {
  const stored = localStorage.getItem(COURSES_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(INITIAL_COURSES));
    return INITIAL_COURSES;
  }
  return JSON.parse(stored);
};

const saveCourses = (courses: Course[]) => {
  localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(courses));
};

// --- Purchases Helpers ---
const getStoredPurchases = (): string[] => {
  const stored = localStorage.getItem(PURCHASES_KEY);
  return stored ? JSON.parse(stored) : [];
};

const savePurchases = (ids: string[]) => {
  localStorage.setItem(PURCHASES_KEY, JSON.stringify(ids));
};

// --- Helper for File Signature ---
const computeFileSignature = async (file: File): Promise<string> => {
  // Metadata part
  const meta = `${file.name}-${file.size}-${file.lastModified}`;
  
  // Try computing hash of first 16KB for better accuracy
  try {
    if (window.crypto && window.crypto.subtle) {
        const chunk = file.slice(0, 16 * 1024);
        const buffer = await chunk.arrayBuffer();
        const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return `${meta}-${hashHex}`;
    }
  } catch (e) {
    console.warn("Crypto not available, using metadata only for duplication check");
  }
  
  return meta;
};

export const gameService = {
  // ... (Game Methods) ...
  getAllGames: (includePending = false): Game[] => {
    const games = getStoredGames();
    return includePending ? games : games.filter(g => g.status === GameStatus.Approved);
  },

  getGameById: (id: string): Game | undefined => {
    return getStoredGames().find(g => g.id === id);
  },

  uploadGame: async (gameData: Partial<Game>, file?: File): Promise<Game> => {
    const games = getStoredGames();
    
    // Check for title duplicates
    if (games.some(g => g.title.toLowerCase().trim() === (gameData.title || '').toLowerCase().trim())) {
      throw new Error('DUPLICATE_GAME');
    }

    const newId = Math.random().toString(36).substr(2, 9);
    const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
    const accessCode = `DEV-${randomCode}`;
    
    const newGame: Game = {
      id: newId,
      title: gameData.title || 'Untitled',
      description: gameData.description || '',
      category: gameData.category || GameCategory.Action,
      platform: gameData.platform || Platform.PC,
      uploaderName: gameData.uploaderName || 'Anonymous',
      coverUrl: gameData.coverUrl || `https://picsum.photos/seed/${Date.now()}/400/300`,
      fileName: file ? file.name : (gameData.fileName || 'game.zip'),
      fileSize: file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'Unknown',
      status: GameStatus.Pending,
      downloads: 0,
      uploadDate: new Date().toISOString(),
      rating: 0,
      comments: [],
      accessCode: accessCode,
      price: gameData.price || 0,
      isUpcoming: gameData.isUpcoming || false,
      votes: gameData.isUpcoming ? 0 : undefined
    };

    if (file) {
      // Check for file duplicates
      const sig = await computeFileSignature(file);
      if (games.some(g => g.fileSignature === sig)) {
          throw new Error('DUPLICATE_FILE');
      }
      newGame.fileSignature = sig;

      try {
        await saveFileToDB(newId, file);
      } catch (e) {
        console.error("Failed to save file to DB", e);
      }
    }

    games.unshift(newGame);
    saveGames(games);

    return new Promise((resolve) => {
      setTimeout(() => {
        const currentGames = getStoredGames();
        const gameIndex = currentGames.findIndex(g => g.id === newId);
        if (gameIndex !== -1) {
          currentGames[gameIndex].status = GameStatus.Approved; 
          saveGames(currentGames);
          resolve(currentGames[gameIndex]);
        }
      }, 2000);
    });
  },

  validateDeveloperCode: (code: string): boolean => {
    const games = getStoredGames();
    const courses = getStoredCourses();
    const isGameCode = games.some(g => g.accessCode === code);
    const isCourseCode = courses.some(c => c.accessCode === code);
    return isGameCode || isCourseCode;
  },

  downloadGameFile: async (id: string): Promise<{ blob: Blob, fileName: string } | null> => {
    try {
      const file = await getFileFromDB(id);
      const game = getStoredGames().find(g => g.id === id);
      
      if (file && game) {
        return { blob: file, fileName: game.fileName };
      }
    } catch (e) {
      console.error("Error retrieving file", e);
    }
    return null; 
  },

  updateStatus: (id: string, status: GameStatus) => {
    const games = getStoredGames();
    const updatedGames = games.map(g => g.id === id ? { ...g, status } : g);
    saveGames(updatedGames);
  },

  incrementDownload: (id: string) => {
    const games = getStoredGames();
    const updatedGames = games.map(g => g.id === id ? { ...g, downloads: g.downloads + 1 } : g);
    saveGames(updatedGames);
  },

  voteForGame: (id: string) => {
    if (gameService.hasVotedForGame(id)) return;
    const games = getStoredGames();
    const updatedGames = games.map(g => g.id === id ? { ...g, votes: (g.votes || 0) + 1 } : g);
    saveGames(updatedGames);
    gameService.registerVote(id);
  },

  hasVotedForGame: (id: string): boolean => {
    const voted = localStorage.getItem('voted_games');
    const votedList: string[] = voted ? JSON.parse(voted) : [];
    return votedList.includes(id);
  },

  registerVote: (id: string) => {
    const voted = localStorage.getItem('voted_games');
    const votedList: string[] = voted ? JSON.parse(voted) : [];
    if (!votedList.includes(id)) {
      votedList.push(id);
      localStorage.setItem('voted_games', JSON.stringify(votedList));
    }
  },

  completeGameUpload: async (id: string, file: File, price: number): Promise<Game> => {
    const games = getStoredGames();
    const gameIndex = games.findIndex(g => g.id === id);
    if (gameIndex === -1) throw new Error('GAME_NOT_FOUND');

    const sig = await computeFileSignature(file);
    if (games.some(g => g.fileSignature === sig && g.id !== id)) {
        throw new Error('DUPLICATE_FILE');
    }

    try {
      await saveFileToDB(id, file);
    } catch (e) {
      console.error("Failed to save file to DB", e);
      throw e;
    }

    games[gameIndex] = {
      ...games[gameIndex],
      isUpcoming: false,
      fileName: file.name,
      fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      price: price,
      fileSignature: sig
    };

    saveGames(games);
    return games[gameIndex];
  },

  addComment: (gameId: string, username: string, content: string, rating: number) => {
    const games = getStoredGames();
    const updatedGames = games.map(g => {
      if (g.id === gameId) {
        const newComment = {
          id: Math.random().toString(36).substr(2, 9),
          username,
          content,
          rating,
          createdAt: new Date().toISOString()
        };
        const newComments = [newComment, ...g.comments];
        const totalRating = newComments.reduce((acc, c) => acc + c.rating, 0);
        const avgRating = totalRating / newComments.length;
        return { ...g, comments: newComments, rating: avgRating };
      }
      return g;
    });
    saveGames(updatedGames);
  },

  deleteGame: async (id: string) => {
    const games = getStoredGames();
    const filtered = games.filter(g => g.id !== id);
    saveGames(filtered);
    try {
      await deleteFileFromDB(id);
    } catch (e) {
      console.error("Error deleting file from DB", e);
    }
  },

  deleteMultipleGames: async (ids: string[]) => {
    const games = getStoredGames();
    const filtered = games.filter(g => !ids.includes(g.id));
    saveGames(filtered);
    for (const id of ids) {
      try {
        await deleteFileFromDB(id);
      } catch (e) {
        console.error(`Error deleting file ${id}`, e);
      }
    }
  },

  deleteAllGames: async (): Promise<void> => {
    localStorage.removeItem(STORAGE_KEY);
    try {
      const db = await openFileDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      console.error("Error clearing DB", e);
    }
  },

  cleanTempFiles: async (): Promise<number> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(Math.floor(Math.random() * 45) + 5);
      }, 1500);
    });
  },

  getStorageUsage: (): { usedMB: number, totalMB: number, usedPercent: number } => {
    // Calculate for games
    const games = getStoredGames();
    let totalSizeMB = 0;
    games.forEach(g => {
      const size = parseFloat(g.fileSize.replace(/[^0-9.]/g, ''));
      if (!isNaN(size)) totalSizeMB += size;
    });

    // We should ideally calculate course videos too, but for mock purposes we'll rely on the quota estimate
    // or just the game metadata size.
    
    const mockTotalQuota = 2048; 
    const percent = Math.min(100, (totalSizeMB / mockTotalQuota) * 100);
    return {
      usedMB: parseFloat(totalSizeMB.toFixed(2)),
      totalMB: mockTotalQuota,
      usedPercent: Math.round(percent)
    };
  },

  getStats: (): Stats => {
    const games = getStoredGames();
    const approved = games.filter(g => g.status === GameStatus.Approved);
    const distMap = new Map<string, number>();
    Object.values(GameCategory).forEach(c => distMap.set(c, 0));
    approved.forEach(g => {
      const current = distMap.get(g.category) || 0;
      distMap.set(g.category, current + 1);
    });
    const categoryDistribution = Array.from(distMap.entries()).map(([name, value]) => ({ name, value }));
    return {
      totalGames: approved.length,
      totalDownloads: approved.reduce((acc, g) => acc + g.downloads, 0),
      pendingGames: games.filter(g => g.status === GameStatus.Pending).length,
      categoryDistribution
    };
  },

  // --- Purchase Methods ---
  hasPurchased: (id: string): boolean => {
    return getStoredPurchases().includes(id);
  },

  purchaseItem: (id: string) => {
    const items = getStoredPurchases();
    if (!items.includes(id)) {
      items.push(id);
      savePurchases(items);
    }
  },

  // --- Course Service Methods (Updated) ---
  getAllCourses: (): Course[] => {
    return getStoredCourses();
  },

  getCourseById: (id: string): Course | undefined => {
    return getStoredCourses().find(c => c.id === id);
  },

  // Retrieve actual video blob
  getCourseVideo: async (courseId: string): Promise<Blob | null> => {
     try {
        const file = await getFileFromDB(`course_vid_${courseId}`);
        return file as Blob;
     } catch (e) {
        console.error("Error fetching course video", e);
        return null;
     }
  },

  uploadCourse: async (courseData: Partial<Course>, videoFile?: File): Promise<Course> => {
     const courses = getStoredCourses();
     
     // Check for duplicates
     if (courses.some(c => c.title.toLowerCase().trim() === (courseData.title || '').toLowerCase().trim())) {
        throw new Error('DUPLICATE_COURSE');
     }

     const newId = Math.random().toString(36).substr(2, 9);
     
     const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
     const accessCode = `CRS-${randomCode}`;

     const newCourse: Course = {
        id: newId,
        title: courseData.title || 'Untitled Course',
        description: courseData.description || '',
        instructor: courseData.instructor || 'Unknown Instructor',
        thumbnailUrl: courseData.thumbnailUrl || `https://picsum.photos/seed/${newId}/800/600`,
        price: courseData.price || 0,
        duration: courseData.duration || '0h 0m',
        level: courseData.level || CourseLevel.Beginner,
        rating: 5.0,
        students: 0,
        lessonsCount: courseData.lessonsCount || 10,
        videoUrl: videoFile ? 'local_db' : undefined,
        accessCode: accessCode
     };

     // Save Video to IndexedDB
     if (videoFile) {
        // Check for file duplicates
        const sig = await computeFileSignature(videoFile);
        if (courses.some(c => c.videoSignature === sig)) {
            throw new Error('DUPLICATE_FILE');
        }
        newCourse.videoSignature = sig;

        try {
            await saveFileToDB(`course_vid_${newId}`, videoFile);
        } catch (e) {
            console.error("Failed to save video file", e);
        }
     }

     courses.unshift(newCourse);
     saveCourses(courses);
     
     return new Promise((resolve) => {
         setTimeout(() => resolve(newCourse), 1500);
     });
  },

  deleteCourse: async (id: string) => {
    const courses = getStoredCourses();
    const filtered = courses.filter(c => c.id !== id);
    saveCourses(filtered);
    
    // Cleanup video file
    try {
        await deleteFileFromDB(`course_vid_${id}`);
    } catch(e) {
        console.error("Failed to delete video file", e);
    }
  },

  deleteMultipleCourses: async (ids: string[]) => {
    const courses = getStoredCourses();
    const filtered = courses.filter(c => !ids.includes(c.id));
    saveCourses(filtered);
    
    // Cleanup video files
    for(const id of ids) {
        try {
            await deleteFileFromDB(`course_vid_${id}`);
        } catch(e) {
            console.error("Failed to delete video file for course " + id, e);
        }
    }
  }
};