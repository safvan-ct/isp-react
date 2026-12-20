import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import HomePage from '../components/HomePage';
import QuranPage from '../features/quran/pages/QuranPage';
import SurahPage from '../features/quran/pages/SurahPage';
import HadithCollectionsPage from '../features/hadith/pages/HadithCollectionsPage';
import HadithBooksPage from '../features/hadith/pages/HadithBooksPage';
import HadithChaptersPage from '../features/hadith/pages/HadithChaptersPage';
import HadithDetailPage from '../features/hadith/pages/HadithDetailPage';
import CoursesPage from '../features/courses/pages/CoursesPage';
import TrackPage from '../features/courses/pages/TrackPage';
import LearningPage from '../features/courses/pages/LearningPage';
import CourseDetailsPage from '../features/courses/pages/CourseDetailsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        path: '',
        element: <HomePage />,
      },
      {
        path: 'quran',
        element: <QuranPage />,
      },
      {
        path: 'quran/:surahSlug',
        element: <SurahPage />,
      },
      {
        path: 'hadith',
        element: <HadithCollectionsPage />,
      },
      {
        path: 'hadith/collection/:type/:collectionSlug',
        element: <HadithBooksPage />,
      },
      {
        path: 'hadith/:bookId',
        element: <HadithChaptersPage />,
      },
      {
        path: 'hadith/:bookSlug/:chapterSlug',
        element: <HadithDetailPage />,
      },
      {
        path: 'courses',
        element: <CoursesPage />,
      },
      {
        path: 'courses/:trackId',
        element: <TrackPage />,
      },
      {
        path: 'course/:courseId',
        element: <CourseDetailsPage />,
      },
      {
        path: 'course/:courseId/:lessonSlug',
        element: <LearningPage />,
      },
      {
        path: 'learn/:courseId',
        element: <LearningPage />,
      },
      {
        path: 'learn/:courseId/:lessonSlug',
        element: <LearningPage />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      }
    ]
  }
]);
