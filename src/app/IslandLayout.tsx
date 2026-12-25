import { Outlet } from 'react-router';
import { Boombox } from '../components/Boombox';
import { HangingPanel } from '../components/HangingPanel';
import { PalmFrond } from '../components/PalmFrond';
import { PanelHeader } from '../components/PanelHeader';
import { PhotoDoodles } from '../components/PhotoDoodles';
import { SkinSwitcher } from '../components/SkinSwitcher';

/**
 * The island skin, back to front: the fixed photo (index.html) with its doodles, the palm
 * frond, the hanging panel with the page content, and the boombox player in front.
 */
export function IslandLayout() {
  return (
    <div className="scene">
      <PhotoDoodles />
      <PalmFrond />
      <HangingPanel>
        <PanelHeader />
        <main className="panel__content">
          <Outlet />
        </main>
        <footer className="panel__footer">
          <SkinSwitcher look="island" />
        </footer>
      </HangingPanel>
      <Boombox />
    </div>
  );
}
