import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import CityDetail from './pages/CityDetail';
import Compare from './pages/Compare';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="city/:name" element={<CityDetail />} />
        <Route path="compare" element={<Compare />} />
      </Route>
    </Routes>
  );
}

export default App;
