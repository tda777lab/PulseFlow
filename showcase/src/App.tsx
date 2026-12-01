import Header from './components/Header';
import Hero from './components/Hero';
import Architecture from './components/Architecture';
import Benchmarks from './components/Benchmarks';
import Infrastructure from './components/Infrastructure';
import Evidence from './components/Evidence';
import Footer from './components/Footer';

import './App.css';

export default function App() {
  return (
    <>
      <Header />

      <main>
        <Hero />
        <Architecture />
        <Benchmarks />
        <Infrastructure />
        <Evidence />
      </main>

      <Footer />
    </>
  );
}