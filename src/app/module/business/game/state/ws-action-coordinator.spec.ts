import { describe, it, expect } from 'vitest';
import {
  GameCharlestoneStageEnum,
  GamePhaseEnum,
  GamePhaseFirstRoundDirectionEnum,
  GameTurnStageEnum,
} from '@bfw/api-sdk/graphql/endpoints/business';
import {
  ConfirmStateSnapshot,
  PendingWsAction,
  formatGameActionErrorMessage,
  isPendingActionConfirmed,
  resolveActionTypeFromWsEvent,
} from './ws-action-coordinator';

function makeSnapshot(overrides: Partial<ConfirmStateSnapshot> = {}): ConfirmStateSnapshot {
  return {
    playRev: 1,
    personalRev: 1,
    personalSeatId: 101,
    phase: GamePhaseEnum.PLAYING,
    turnStage: GameTurnStageEnum.NEED_DISCARD,
    currentTurnSeatId: 101,
    passStage: GameCharlestoneStageEnum.FIRST,
    passDirection: GamePhaseFirstRoundDirectionEnum.RIGHT,
    passRound: 1,
    passSubmissions: {},
    passSecondVotes: {},
    handTileIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    discardTileIds: [],
    hasActiveClaim: false,
    claimIntents: {},
    jokerExchangeSeq: 0,
    exposedTileIds: [],
    ...overrides,
  };
}

function makePending(
  type: PendingWsAction['type'],
  overrides: Partial<PendingWsAction> = {},
): PendingWsAction {
  return {
    id: 1,
    type,
    startedAt: 1000,
    baselinePlayRev: 1,
    baselinePersonalRev: 1,
    baselinePassStage: GameCharlestoneStageEnum.FIRST,
    baselinePassDirection: GamePhaseFirstRoundDirectionEnum.RIGHT,
    baselinePassRound: 1,
    baselineTurnStage: GameTurnStageEnum.NEED_DISCARD,
    baselineJokerSeq: 0,
    baselineHandCount: 13,
    baselineDiscardCount: 0,
    ...overrides,
  };
}

describe('WS Action Coordinator', () => {
  describe('resolveActionTypeFromWsEvent', () => {
    it('maps all known SDK action error events accurately', () => {
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.charlestone')).toBe('charleston');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.pass_round')).toBe('charleston');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.submit.charlestone.second.round.vote')).toBe('charleston_vote');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.pick.tile')).toBe('pick');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.discard.tile')).toBe('discard');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.claim.tile')).toBe('claim');
      expect(resolveActionTypeFromWsEvent('game.action.skipclaim.tile')).toBe('claim');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.reverse.call.tile')).toBe('reverse_call');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.exchange.joker')).toBe('joker_exchange');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.create.exposure')).toBe('create_exposure');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.order.tiles')).toBe('order_tiles');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.call.mahjong')).toBe('call_mahjong');
      expect(resolveActionTypeFromWsEvent('game.subscribe.action.call.dead.hand')).toBe('call_dead_hand');
    });

    it('falls back to the in-flight action on generic or connection error events', () => {
      expect(resolveActionTypeFromWsEvent('error', 'discard')).toBe('discard');
      expect(resolveActionTypeFromWsEvent('', 'charleston')).toBe('charleston');
      expect(resolveActionTypeFromWsEvent('ws.connection', 'pick')).toBe('pick');
    });
  });

  describe('formatGameActionErrorMessage', () => {
    it('explains generic Bad request errors clearly with revert reassurance', () => {
      expect(formatGameActionErrorMessage('charleston', 'Bad request')).toContain('returned to your hand');
      expect(formatGameActionErrorMessage('discard', 'Bad request')).toContain('returned to your rack');
      expect(formatGameActionErrorMessage('pick', 'Bad request')).toContain('pick a tile');
    });

    it('formats disconnect errors clearly per action', () => {
      expect(formatGameActionErrorMessage('charleston', 'Connection lost', true)).toContain('Connection lost');
      expect(formatGameActionErrorMessage('charleston', 'Connection lost', true)).toContain('returned to your hand');
      expect(formatGameActionErrorMessage('discard', 'Connection lost', true)).toContain('returned to your rack');
    });

    it('preserves specific backend validation messages while noting revert', () => {
      const msg = formatGameActionErrorMessage('discard', 'Not your turn');
      expect(msg).toContain('Not your turn');
      expect(msg).toContain('returned to your rack');
    });
  });

  describe('isPendingActionConfirmed', () => {
    it('does not confirm Charleston pass on unrelated bystander play updates', () => {
      const pending = makePending('charleston', { tileIds: [1, 2, 3] });
      const snap = makeSnapshot({
        playRev: 2,
        phase: GamePhaseEnum.PASSING,
        passSubmissions: { 102: [4, 5, 6] },
      });
      expect(isPendingActionConfirmed(pending, snap)).toBe(false);
    });

    it('confirms Charleston pass when player submission or direction/hand updates', () => {
      const pending = makePending('charleston', { tileIds: [1, 2, 3] });

      expect(
        isPendingActionConfirmed(
          pending,
          makeSnapshot({
            phase: GamePhaseEnum.PASSING,
            passSubmissions: { 101: [1, 2, 3] },
          }),
        ),
      ).toBe(true);

      expect(
        isPendingActionConfirmed(
          pending,
          makeSnapshot({
            phase: GamePhaseEnum.PASSING,
            passDirection: GamePhaseFirstRoundDirectionEnum.ACROSS,
          }),
        ),
      ).toBe(true);

      expect(
        isPendingActionConfirmed(
          pending,
          makeSnapshot({
            phase: GamePhaseEnum.PASSING,
            personalRev: 2,
            handTileIds: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 21, 22, 23],
          }),
        ),
      ).toBe(true);
    });

    it('confirms discard only when tile moves to discards or leaves hand', () => {
      const pending = makePending('discard', { tileId: 14 });
      expect(isPendingActionConfirmed(pending, makeSnapshot())).toBe(false);
      expect(
        isPendingActionConfirmed(
          pending,
          makeSnapshot({
            handTileIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
            discardTileIds: [14],
          }),
        ),
      ).toBe(true);
    });

    it('confirms pick when hand grows or turn stage leaves NEED_PICK', () => {
      const pending = makePending('pick', {
        baselineTurnStage: GameTurnStageEnum.NEED_PICK,
        baselineHandCount: 13,
      });
      expect(
        isPendingActionConfirmed(
          pending,
          makeSnapshot({
            turnStage: GameTurnStageEnum.NEED_PICK,
            handTileIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
          }),
        ),
      ).toBe(false);
      expect(
        isPendingActionConfirmed(
          pending,
          makeSnapshot({
            turnStage: GameTurnStageEnum.NEED_DISCARD,
            handTileIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
          }),
        ),
      ).toBe(true);
    });

    it('confirms joker exchange, create exposure, reverse call, claim, and mahjong', () => {
      expect(
        isPendingActionConfirmed(
          makePending('joker_exchange', { tileId: 99, baselineJokerSeq: 2 }),
          makeSnapshot({ jokerExchangeSeq: 3 }),
        ),
      ).toBe(true);

      expect(
        isPendingActionConfirmed(
          makePending('create_exposure', {
            tileIds: [5, 6, 7],
            baselineTurnStage: GameTurnStageEnum.NEED_EXPOSURE,
          }),
          makeSnapshot({ turnStage: GameTurnStageEnum.NEED_DISCARD, exposedTileIds: [5, 6, 7] }),
        ),
      ).toBe(true);

      expect(
        isPendingActionConfirmed(
          makePending('reverse_call', { baselineTurnStage: GameTurnStageEnum.NEED_EXPOSURE }),
          makeSnapshot({ turnStage: GameTurnStageEnum.NEED_PICK, currentTurnSeatId: 102 }),
        ),
      ).toBe(true);

      expect(
        isPendingActionConfirmed(
          makePending('claim', { baselineTurnStage: GameTurnStageEnum.CLAIM }),
          makeSnapshot({ hasActiveClaim: false }),
        ),
      ).toBe(true);

      expect(
        isPendingActionConfirmed(
          makePending('call_mahjong', { baselineTurnStage: GameTurnStageEnum.NEED_DISCARD }),
          makeSnapshot({ phase: GamePhaseEnum.FINISHED }),
        ),
      ).toBe(true);
    });
  });
});
