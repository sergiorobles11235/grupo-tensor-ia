import { useState } from 'react';
import { useLenisScroll } from './hooks/useLenisScroll';
import { SiteHeader } from './components/SiteHeader';
import { LandingHero } from './components/LandingHero';
import { TrabajoSection } from './components/TrabajoSection';
import { QueHacemosSection } from './components/QueHacemosSection';
import { EquipoSection } from './components/EquipoSection';
import { ContactoSection } from './components/ContactoSection';
import { SiteFooter } from './components/SiteFooter';

export default function App() {
  const [contactBranch, setContactBranch] = useState('empresa');
  useLenisScroll();

  return (
    <>
      <a className="skip-link" href="#trabajo">
        Saltar el descenso
      </a>

      <SiteHeader />

      <main>
        <LandingHero />
        <TrabajoSection />
        <QueHacemosSection onSelectContactBranch={setContactBranch} />
        <EquipoSection />
        <ContactoSection
          branchId={contactBranch}
          onBranchChange={setContactBranch}
        />
        <SiteFooter />
      </main>
    </>
  );
}
