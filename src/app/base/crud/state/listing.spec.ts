// file: src/app/base/crud/state/listing.spec.ts
import { CrudRecordType } from "@base/crud/type";
import { CrudListingState } from "./listing";

const FIELD = 'record_position';
const row = (id: number, position: number | string, deleted: string | null = null): CrudRecordType =>
    ({ id, [FIELD]: position, deleted });

// the order and numbers the api would leave behind (record.position.engine.ts)
describe('CrudListingState record position', () => {
    let state: CrudListingState;

    const load = (rows: CrudRecordType[]) => state.setListingDataSource(rows);
    const data = () => state.listingDataSource().data as CrudRecordType[];
    const order = () => data().map((r) => [r['id'], r[FIELD]]);
    const move = (fromAt: number, toAt: number) =>
        state.moveListingRecordPosition(data()[fromAt], data()[toAt], FIELD);

    beforeEach(() => {
        state = new CrudListingState({} as any, {} as any, {} as any, {} as any, {} as any);
    });

    it('ASC, move down: rows between shift up, moved row takes the to position', () => {
        load([row(1, 1), row(2, 2), row(3, 3), row(4, 4), row(5, 5)]);
        const version = state.listingVersion();

        expect(move(0, 3)).toBe(true);
        expect(order()).toEqual([[2, 1], [3, 2], [4, 3], [1, 4], [5, 5]]);
        // a local patch must notify (coding-rules "A local patch must NOTIFY")
        expect(state.listingVersion()).toBeGreaterThan(version);
    });

    it('ASC, move up: rows between shift down', () => {
        load([row(1, 1), row(2, 2), row(3, 3), row(4, 4), row(5, 5)]);

        expect(move(3, 0)).toBe(true);
        expect(order()).toEqual([[4, 1], [1, 2], [2, 3], [3, 4], [5, 5]]);
    });

    it('DESC: same arithmetic, rows still land where dropped', () => {
        load([row(5, 5), row(4, 4), row(3, 3), row(2, 2), row(1, 1)]);

        expect(move(0, 3)).toBe(true);
        expect(order()).toEqual([[4, 5], [3, 4], [2, 3], [5, 2], [1, 1]]);
    });

    it('gapped positions (1, 4, 9): only the rows inside the range move', () => {
        load([row(1, 1), row(2, 4), row(3, 9), row(4, 12)]);
        const outside = data()[3];

        expect(move(0, 2)).toBe(true);
        expect(order()).toEqual([[2, 3], [3, 8], [1, 9], [4, 12]]);
        // untouched rows keep their object, so only the moved range re-renders
        expect(data()[3]).toBe(outside);
    });

    it('a soft-deleted row inside the range shifts too (B5)', () => {
        load([row(1, 1), row(2, 2, '2026-10-26T00:00:00.000Z'), row(3, 3)]);

        expect(move(0, 2)).toBe(true);
        expect(order()).toEqual([[2, 1], [3, 2], [1, 3]]);
        expect(data()[0]['deleted']).toBe('2026-10-26T00:00:00.000Z');
    });

    it('9 -> 10 compares as numbers, not strings (B1)', () => {
        load([row(9, '9'), row(10, '10')]);

        expect(move(0, 1)).toBe(true);
        expect(order()).toEqual([[10, 9], [9, 10]]);
    });

    it('same row, or a row not in the data: no change, answers false', () => {
        load([row(1, 1), row(2, 2)]);
        const before = data();

        expect(move(0, 0)).toBe(false);
        expect(state.moveListingRecordPosition(row(99, 99), data()[1], FIELD)).toBe(false);
        expect(data()).toBe(before);
    });

    it('restoreListingData puts the old rows back while the patched ones show', () => {
        load([row(1, 1), row(2, 2), row(3, 3)]);
        const before = data();

        move(0, 2);
        const moved = data();

        expect(state.restoreListingData(before, moved)).toBe(true);
        expect(data()).toBe(before);
        expect(order()).toEqual([[1, 1], [2, 2], [3, 3]]);
    });

    it('restoreListingData skips (false) once newer rows replaced the patched ones', () => {
        load([row(1, 1), row(2, 2), row(3, 3)]);
        const before = data();

        move(0, 2);
        const moved = data();

        // a page change meanwhile loaded fresh rows
        const fresh = [row(7, 7), row(8, 8)];
        load(fresh);

        expect(state.restoreListingData(before, moved)).toBe(false);
        expect(data()).toBe(fresh);
    });
});
