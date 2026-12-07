import { describe, it, expect } from 'vitest';
import { useStore } from './useStore';

describe('useStore persist merge', () => {
  it('preserves nested slice action functions after JSON rehydration merge', () => {
    const persistOptions = useStore.persist.getOptions();
    const current = useStore.getState();

    // Simulate JSON-deserialized localStorage state where nested objects have no functions
    const jsonPersisted = JSON.parse(
      JSON.stringify({
        camera: { lastUsedExercise: 'squat', thresholdOverrides: {}, isAudioEnabled: false },
        martial: {
          martialLevels: { boxing: 2, karate: 1, jujutsu: 1, taekwondo: 1 },
          martialSessions: [],
          selectedDiscipline: 'karate',
        },
        social: {
          hunterProfile: null,
          friends: [],
          pendingRequests: [],
          challenges: [],
          leaderboards: {},
          isOnline: false,
        },
      })
    );

    const merged = persistOptions.merge!(jsonPersisted, current);

    expect(typeof merged.social.loadSocialData).toBe('function');
    expect(typeof merged.social.createChallenge).toBe('function');
    expect(typeof merged.social.toggleRespect).toBe('function');
    expect(typeof merged.social.publishFeedPost).toBe('function');
    expect(typeof merged.social.contributeGuildProgress).toBe('function');
    expect(typeof merged.martial.recordMartialSession).toBe('function');
    expect(typeof merged.camera.setLastUsedExercise).toBe('function');
    expect(merged.camera.lastUsedExercise).toBe('squat');
    expect(merged.martial.selectedDiscipline).toBe('karate');
    expect(Array.isArray(merged.social.feedPosts)).toBe(true);
    expect(Array.isArray(merged.social.guilds)).toBe(true);
  });
});
