import { useEffect } from 'react';
import { useGame3DBridge, useGameSelector, useWorld3DEvents } from '../bridge';
import { getSafeTimelineEra, getSafeWorldId } from '../systems/stateValidation';
import { getSharedAudioManager, type AudioVolumeSettings } from './AudioManager';

export interface GameAudioControllerProps {
  audioSettings?: AudioVolumeSettings;
}

/**
 * Connects bridge domain events, active world/era atmosphere, and settings sliders
 * to the singleton Web Audio synthesizer while unlocking safely on first user gesture.
 */
export function GameAudioController({ audioSettings }: GameAudioControllerProps) {
  const bridge = useGame3DBridge();
  const manager = getSharedAudioManager();
  const worldId = getSafeWorldId(
    useGameSelector((s) => s?.level?.worldId),
    'world-1',
  );
  const era = getSafeTimelineEra(useGameSelector((s) => s?.timeline?.activeEra));
  const screen = useGameSelector((s) => s?.screen ?? 'MENU');
  const isPlaying = screen === 'PLAYING';

  useEffect(() => {
    const unlock = () => {
      manager.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    const unsubErr = bridge.subscribeToErrors(() => {
      manager.playRejection();
    });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      unsubErr();
    };
  }, [bridge, manager]);

  useEffect(() => {
    if (audioSettings) {
      manager.setSettings(audioSettings);
    }
  }, [audioSettings, manager]);

  useEffect(() => {
    manager.updateAtmosphere(worldId, era, isPlaying);
    return () => {
      manager.setWaterProximity(0);
      manager.updateAtmosphere(worldId, era, false);
    };
  }, [era, isPlaying, manager, worldId]);

  useWorld3DEvents({
    onTimelineChanged: (event) => {
      manager.unlock();
      manager.handleGameEvent(event);
    },
    onChronoAction: (event) => {
      manager.unlock();
      manager.handleGameEvent(event);
    },
    onEnergyWellCollected: (event) => {
      manager.unlock();
      manager.handleGameEvent(event);
    },
    onPuzzleCompleted: (event) => {
      manager.handleGameEvent(event);
    },
    onEndingSelected: (event) => {
      manager.handleGameEvent(event);
    },
  });

  return null;
}
