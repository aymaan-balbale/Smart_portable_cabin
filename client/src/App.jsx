// Smart Portable Cabin — Main App Component
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import Gallery from './components/Gallery';
import CabinTypes from './components/CabinTypes';
import About from './components/About';
import QueryForm from './components/QueryForm';
import AuthSection from './components/AuthSection';
import Footer from './components/Footer';

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Gallery />
        <CabinTypes />
        <About />
        <QueryForm />
        <AuthSection />
      </main>
      <Footer />
    </>
  );
}
