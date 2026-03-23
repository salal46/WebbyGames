import React, { useState, useEffect } from 'react';
import { GraduationCap, Video, PlusCircle, Search } from 'lucide-react';
import { Course } from '../types';
import { gameService } from '../services/mockService';
import CourseCard from '../components/CourseCard';
import { useLanguage } from '../contexts/LanguageContext';
import { Link } from 'react-router-dom';

const Courses: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useLanguage();

  useEffect(() => {
    // In a real app, this would be an async API call
    const allCourses = gameService.getAllCourses();
    setCourses(allCourses);
    setFilteredCourses(allCourses);
  }, []);

  useEffect(() => {
    if (searchTerm) {
      setFilteredCourses(courses.filter(c => c.title.toLowerCase().includes(searchTerm.toLowerCase())));
    } else {
      setFilteredCourses(courses);
    }
  }, [searchTerm, courses]);

  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="relative bg-dark-800 border-b border-dark-700 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-secondary/10 to-primary/10 pointer-events-none"></div>
        <div className="container mx-auto px-4 py-16 relative z-10 text-center">
          <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-6">
             <GraduationCap className="text-secondary" size={32} />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 text-white">
            {t.coursesHeroTitle}
          </h1>
          <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
            {t.coursesHeroDesc}
          </p>
          
          {/* Upload Button */}
          <Link 
            to="/upload-course"
            className="inline-flex items-center gap-2 bg-secondary hover:bg-secondary/80 text-white font-bold py-3 px-8 rounded-full transition-all hover:scale-105 shadow-lg shadow-secondary/20"
          >
             <PlusCircle size={20} />
             {t.uploadNewCourse}
          </Link>
        </div>
      </section>

      <div className="container mx-auto px-4 -mt-8">
        {/* Search Bar */}
        <div className="relative max-w-2xl mx-auto mb-12 z-20">
          <input
            type="text"
            placeholder={t.searchPlaceholder || "Search courses..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-dark-800 border border-dark-700 rounded-full py-4 pl-12 pr-6 text-white text-lg focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/50 shadow-xl transition-all"
          />
          <Search className="absolute left-4 top-4 text-gray-500" size={24} />
        </div>

        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCourses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-dark-800/50 border border-dashed border-dark-700 rounded-2xl">
             <Video size={48} className="text-dark-600 mb-4" />
             <h3 className="text-xl font-bold text-white mb-2">{t.noCourses}</h3>
             <p className="text-gray-400 mb-6">{t.startUploadingCourses}</p>
             <Link 
                to="/upload-course"
                className="text-secondary hover:underline"
             >
                {t.uploadNewCourse}
             </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Courses;