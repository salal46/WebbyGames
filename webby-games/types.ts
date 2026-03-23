export enum GameCategory {
  Action = 'Action',
  Adventure = 'Adventure',
  Sports = 'Sports',
  RPG = 'RPG',
  Strategy = 'Strategy',
  Racing = 'Racing',
  Puzzle = 'Puzzle'
}

export enum Platform {
  PC = 'PC',
  Web = 'Web',
  Mobile = 'Mobile',
  Console = 'Console'
}

export enum GameStatus {
  Pending = 'Pending',
  Approved = 'Approved',
  Rejected = 'Rejected'
}

export interface Comment {
  id: string;
  username: string;
  content: string;
  createdAt: string;
  rating: number;
}

export interface Game {
  id: string;
  title: string;
  description: string;
  category: GameCategory;
  platform: Platform;
  uploaderName: string;
  coverUrl: string; // URL string
  fileName: string; // Added for download simulation
  fileSize: string;
  status: GameStatus;
  downloads: number;
  uploadDate: string;
  rating: number; // Average 0-5
  comments: Comment[];
  accessCode?: string; // Generated code for developer access
  price: number; // 0 for free, otherwise price in USD
  fileSignature?: string; // Unique signature for duplicate detection
  isUpcoming?: boolean;
  votes?: number;
}

export interface Stats {
  totalGames: number;
  totalDownloads: number;
  pendingGames: number;
  categoryDistribution: { name: string; value: number }[];
}

// --- Course Types ---
export enum CourseLevel {
  Beginner = 'Beginner',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced'
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  thumbnailUrl: string;
  videoUrl?: string; // Mock URL for the video player
  price: number;
  duration: string; // e.g. "5h 30m"
  level: CourseLevel;
  rating: number;
  students: number;
  lessonsCount: number;
  accessCode?: string; // Generated code for instructor/admin access
  videoSignature?: string; // Unique signature for duplicate detection
}