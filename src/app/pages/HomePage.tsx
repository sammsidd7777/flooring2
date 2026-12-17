import { Hero } from '../components/Hero';
import { Collections } from '../components/Collections';
import { Commitment } from '../components/Commitment';
import { Stats } from '../components/Stats';
import { Services } from '../components/Services';
import { HomeDetails } from '../components/HomeDetails';
import { CarpetAreaCalculator } from '../components/CarpetAreaCalculator';
import { BeforeAfterGallery } from '../components/BeforeAfterGallery';

export function HomePage() {
  return (
    <>
      <Hero />
      <Collections />
      <HomeDetails />
      <BeforeAfterGallery />
      <Services />
      <CarpetAreaCalculator />
      <Commitment />
      <Stats />
    </>
  );
}
