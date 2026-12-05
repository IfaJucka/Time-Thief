import { useState } from 'react';
import type { UIGameAdapter } from '../../bridge';
import { TOTAL_LEVELS, TOTAL_WORLDS, WORLD_IDS } from '../../shared';
import type {
  SingleWorldProgress,
  WorldDefinition,
  WorldId,
  WorldProgressState,
} from '../../shared';
import {
  Button,
  LockBadge,
  Panel,
  ProgressIndicator,
  SectionHeading,
  WorldPortal,
} from '../components';
import {
  CAMPAIGN_WORLDS,
  createInitialWorldProgressBaseline,
} from '../data/campaignCatalog';

export interface WorldSelectProps {
  uiAdapter?: UIGameAdapter;
  worlds?: readonly WorldDefinition[];
  worldProgress?: WorldProgressState | null;
  selectedWorldId?: WorldId;
  newlyUnlockedWorldId?: WorldId | null;
  onEnterWorld?: (world: WorldDefinition) => void;
  onBackToMainMenu?: () => void;
}

/**
 * Interactive five-world portal atlas displaying real progression and lock state.
 */
export function WorldSelect({
  uiAdapter,
  worlds = CAMPAIGN_WORLDS,
  worldProgress,
  selectedWorldId,
  newlyUnlockedWorldId = null,
  onEnterWorld,
  onBackToMainMenu,
}: WorldSelectProps) {
  const liveProgress =
    worldProgress ??
    uiAdapter?.getSessionState()?.worldProgress ??
    uiAdapter?.exportSaveData()?.progression ??
    null;

  const effectiveProgress = liveProgress ?? createInitialWorldProgressBaseline();

  const [activeWorldId, setActiveWorldId] = useState<WorldId>(
    selectedWorldId ?? effectiveProgress.currentWorldId ?? WORLD_IDS[0],
  );
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const selectedWorld =
    worlds.find((world) => world.id === activeWorldId) ?? worlds[0]!;
  const selectedWorldState: SingleWorldProgress =
    effectiveProgress.worlds[selectedWorld.id];
  const isSelectedLocked = selectedWorldState.status === 'LOCKED';

  const requiredWorldName = selectedWorld.unlockRequirement.requiredWorldId
    ? worlds.find((w) => w.id === selectedWorld.unlockRequirement.requiredWorldId)
        ?.name ?? selectedWorld.unlockRequirement.requiredWorldId
    : null;

  const handleLockedAttempt = (world: WorldDefinition) => {
    const reqWorld = world.unlockRequirement.requiredWorldId
      ? worlds.find((w) => w.id === world.unlockRequirement.requiredWorldId)
      : null;

    setActiveWorldId(world.id);
    setNoticeMessage(
      reqWorld
        ? `World ${world.worldNumber} (${world.name}) is locked. Complete all ${world.unlockRequirement.requiredCompletedLevelCount} levels in World ${reqWorld.worldNumber} (${reqWorld.name}) to unlock this portal.`
        : `World ${world.worldNumber} (${world.name}) is currently locked.`,
    );
  };

  const handleEnterWorld = (world: WorldDefinition) => {
    const progress = effectiveProgress.worlds[world.id];
    if (progress.status === 'LOCKED') {
      handleLockedAttempt(world);
      return;
    }
    setNoticeMessage(null);
    onEnterWorld?.(world);
  };

  return (
    <main className="dc-campaign-screen" aria-label="TIME THIEF World Selection">
      <div className="dc-campaign-screen__backdrop" aria-hidden="true" />

      <div className="dc-campaign-screen__container">
        <Panel tone="elevated" padding="md" accent="gold">
          <SectionHeading
            eyebrow="Chrono Atlas · Episode I (6 Playable Missions)"
            title="Select World"
            subtitle={
              liveProgress
                ? 'Choose an unlocked temporal portal. Episode I spans World 1 (Levels 1–5) and World 2 Level 6; Worlds 3–5 unlock in future releases.'
                : 'Initial campaign progression active: World 1 is open while Worlds 2–5 await temporal restoration.'
            }
            action={
              onBackToMainMenu ? (
                <Button variant="secondary" size="sm" onClick={onBackToMainMenu}>
                  Back to Main Menu
                </Button>
              ) : null
            }
          />

          <div className="dc-campaign-summary">
            <ProgressIndicator
              label="Campaign Progress"
              current={effectiveProgress.totalCompletedLevels}
              total={TOTAL_LEVELS}
              percentage={effectiveProgress.overallCompletionPercentage}
            />
            <div className="dc-campaign-summary__chips">
              <span className="dc-era-chip">
                Fragments: {effectiveProgress.collectedFragments.length}/{TOTAL_WORLDS}
              </span>
              <span className="dc-era-chip">
                Unlocked Worlds: {effectiveProgress.unlockedWorldIds.length}/{TOTAL_WORLDS}
              </span>
            </div>
          </div>
        </Panel>

        <section className="dc-world-grid" aria-label="World Portals">
          {worlds.map((world) => {
            const progress = effectiveProgress.worlds[world.id];
            return (
              <WorldPortal
                key={world.id}
                world={world}
                progress={progress}
                selected={world.id === selectedWorld.id}
                justUnlocked={world.id === newlyUnlockedWorldId}
                onSelect={(clickedWorld) => {
                  setActiveWorldId(clickedWorld.id);
                  if (effectiveProgress.worlds[clickedWorld.id].status !== 'LOCKED') {
                    setNoticeMessage(null);
                  }
                }}
                onEnterWorld={handleEnterWorld}
                onLockedAttempt={handleLockedAttempt}
              />
            );
          })}
        </section>

        <Panel
          tone="elevated"
          padding="md"
          accent={isSelectedLocked ? 'none' : 'cyan'}
          className="dc-world-briefing"
        >
          <div className="dc-world-briefing__row">
            <div>
              <div
                className="dc-eyebrow"
                style={{ color: selectedWorld.theme.primaryAccent }}
              >
                World 0{selectedWorld.worldNumber} Briefing · {selectedWorld.chronoFragmentName}
              </div>
              <h3 className="dc-heading" style={{ marginTop: '0.2rem' }}>
                {selectedWorld.name}
              </h3>
              <p className="dc-subtitle" style={{ marginTop: '0.3rem' }}>
                {selectedWorld.theme.lightingMood}.{' '}
                {isSelectedLocked && requiredWorldName
                  ? `Unlock requirement: complete all ${selectedWorld.unlockRequirement.requiredCompletedLevelCount} levels in ${requiredWorldName}.`
                  : selectedWorld.description}
              </p>
            </div>

            <div className="dc-world-briefing__actions">
              <LockBadge
                status={
                  selectedWorldState.status === 'COMPLETED'
                    ? 'completed'
                    : selectedWorldState.status === 'UNLOCKED'
                      ? 'unlocked'
                      : 'locked'
                }
              />
              <Button
                variant="primary"
                size="md"
                disabled={isSelectedLocked}
                onClick={() => handleEnterWorld(selectedWorld)}
              >
                {isSelectedLocked ? 'Portal Locked' : `Enter World ${selectedWorld.worldNumber}`}
              </Button>
            </div>
          </div>

          {noticeMessage ? (
            <div
              role="status"
              className="dc-status-banner"
              style={{ marginTop: '0.85rem' }}
            >
              {noticeMessage}
            </div>
          ) : null}
        </Panel>
      </div>
    </main>
  );
}
