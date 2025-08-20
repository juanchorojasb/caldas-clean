import Link from 'next/link';
import { Clock, Users, BookOpen } from 'lucide-react';

async function getCourses() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/courses`, {
      cache: 'no-store'
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.courses || [];
  } catch (error) {
    return [];
  }
}

export default async function AcademiaPage() {
  const courses = await getCourses();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              🎓 Academia Mercado Local
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Aprende las habilidades esenciales para hacer crecer tu negocio local 
              con cursos prácticos y actualizados.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-8">
          Cursos Disponibles ({courses.length})
        </h2>

        {courses.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No hay cursos disponibles
            </h3>
            <p className="text-gray-600">
              Los cursos aparecerán aquí cuando estén disponibles.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course: any) => (
              <Link key={course.id} href={`/academia/cursos/${course.slug}`}>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                  <div className="relative h-48 bg-gradient-to-br from-blue-500 to-purple-600">
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="w-16 h-16 text-white opacity-50" />
                    </div>
                    <div className="absolute top-3 left-3">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                        {course.level === 'BEGINNER' ? 'Principiante' : course.level}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="bg-white/90 backdrop-blur px-2 py-1 text-sm font-bold text-gray-900 rounded-lg">
                        {course.price ? `$${course.price}` : 'Gratis'}
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    <h3 className="font-bold text-lg text-gray-900 mb-2">
                      {course.title}
                    </h3>
                    
                    <p className="text-gray-600 text-sm mb-4">
                      {course.description}
                    </p>

                    <div className="text-sm text-gray-500 mb-4">
                      Por {course.instructor?.firstName} {course.instructor?.lastName}
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1">
                          <BookOpen className="w-4 h-4" />
                          <span>{course.totalLessons || 0} lecciones</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{Math.floor((course.totalDuration || 0) / 60)}h</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Users className="w-4 h-4" />
                        <span>{course.studentsCount || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
