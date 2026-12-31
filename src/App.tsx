import useHashRoute from "./hooks/useHashRoute.ts";
import HomePage from "./components/HomePage.tsx";
import UnitPage from "./components/UnitPage.tsx";
import ExercisesPage from "./components/ExercisesPage.tsx";
import PlaceholderPage from "./components/PlaceholderPage.tsx";
import WritingLivePage from "./components/WritingLivePage.tsx";
import QuizPage from "./components/QuizPage.tsx";
import ReadingQuizPage from "./components/ReadingQuizPage.tsx";
import { OTHER_PAGES, TEXT } from "./data/siteText.ts";

export default function App() {
  const route = useHashRoute();

  switch (route.page) {
    case "home":
      return <HomePage />;
    case "other": {
      const page = OTHER_PAGES.find((p) => p.slug === route.slug);
      const title = page?.title ?? route.slug;
      return <PlaceholderPage title={title} body={TEXT.otherPlaceholder} />;
    }
    case "unit":
      return <UnitPage unit={route.unit} skill={route.skill} />;
    case "exercises":
      return (
        <ExercisesPage
          key={`${route.unit}-${route.skill}`}
          unit={route.unit}
          skill={route.skill}
          level={route.level}
        />
      );
    case "live":
      return <WritingLivePage key={route.unit} unit={route.unit} />;
    case "quiz":
      return <QuizPage key={route.unit} unit={route.unit} />;
    case "readingQuiz":
      return <ReadingQuizPage key={route.id} id={route.id} />;
    case "notFound":
      return (
        <PlaceholderPage title={TEXT.notFoundTitle} body={TEXT.notFoundBody} />
      );
  }
}
