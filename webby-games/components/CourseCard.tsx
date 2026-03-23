import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, User, BarChart, Star, PlayCircle } from 'lucide-react';
import { Course } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface CourseCardProps {
  course: Course;
}

const CourseCard: React.FC<CourseCardProps> = ({ course }) => {
  const { t } = useLanguage();

  return (
    <div className="bg-dark-800 rounded-xl overflow-hidden shadow-lg border border-dark-700 hover:border-secondary/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-violet-500/10 group relative">
      <div className="relative h-48 overflow-hidden">
        <img 
          src={course.thumbnailUrl} 
          alt={course.title} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors"></div>
        
        {/* Play Icon Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-secondary/90 p-3 rounded-full text-white shadow-lg transform scale-0 group-hover:scale-100 transition-transform duration-300">
                <PlayCircle size={32} fill="currentColor" />
            </div>
        </div>

        {/* Level Badge */}
        <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded text-xs font-semibold text-white z-10 flex items-center gap-1">
          <BarChart size={12} className="text-secondary" />
          {t.levels[course.level] || course.level}
        </div>
        
        {/* Price Badge */}
        <div className={`absolute bottom-2 left-2 px-3 py-1 rounded-full text-sm font-bold shadow-lg z-10 ${course.price > 0 ? 'bg-yellow-500 text-black' : 'bg-green-500 text-white'}`}>
           {course.price > 0 ? `$${course.price.toFixed(2)}` : t.free}
        </div>
      </div>
      
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-bold text-white truncate group-hover:text-secondary transition-colors max-w-[80%]">
            {course.title}
          </h3>
          <div className="flex items-center text-yellow-400 gap-1 text-sm">
            <Star size={14} fill="currentColor" />
            <span>{course.rating.toFixed(1)}</span>
          </div>
        </div>

        <p className="text-gray-400 text-sm mb-4 line-clamp-2 min-h-[40px]">
            {course.description}
        </p>

        <div className="flex items-center justify-between text-gray-400 text-xs mb-4">
          <span className="flex items-center gap-1">
            <User size={12} />
            {course.instructor}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {course.duration}
          </span>
        </div>

        <Link 
          to={`/course/${course.id}`}
          className={`block w-full text-center py-2 rounded-lg transition-colors font-semibold ${course.price > 0 ? 'bg-dark-700 hover:bg-yellow-500 hover:text-black text-white' : 'bg-dark-700 hover:bg-secondary text-white'}`}
        >
          {course.price > 0 ? t.buyCourse : t.watchCourse}
        </Link>
      </div>
    </div>
  );
};

export default CourseCard;