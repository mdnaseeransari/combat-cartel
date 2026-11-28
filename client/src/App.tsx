import { Route, Routes } from 'react-router-dom';

function PlaceholderHome() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">[PLACEHOLDER] Combat Cartel</h1>
        <p className="text-sm opacity-80">[PLACEHOLDER] Website scaffold ready.</p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PlaceholderHome />} />
    </Routes>
  );
}
