// file: src/app/module/business/faq/state.ts
import { computed, inject, resource, Service, signal } from '@angular/core';
import { FaqCategory } from '@bfw/api-sdk/graphql/endpoints/shared';
import { RecordSortDirectionEnum } from '@bfw/api-sdk/graphql/libs/crud.enum';
import { BfwApiService } from '@libs/third-party-apis/bfw-api/service';
import { SignalStateService } from '@libs/signal-state/service';

import { BM_FAQ_STATE_STORE_KEY } from '@module/business/faq/const';
import type { BMFaqCategoryType } from '@module/business/faq/type';

@Service({ autoProvided: false })
export class BMFaqState extends SignalStateService {

    // ████ DEPENDENCIES ████████████████████████████████████████████████
    private readonly api = inject(BfwApiService);

    // ████ CLASS PROPERTIES ████████████████████████████████████████████
    public override readonly storeKey = BM_FAQ_STATE_STORE_KEY;

    constructor() {
        super();
        this.initializeSignalState();
        this.api.sdk.graphql.initialize(FaqCategory);
    }

    // ████ LISTENERS ███████████████████████████████████████████████████
    public override onActivate(): void {}

    public override onDeactivate(): void {}

    // ██████████████████████████████████████████████████████████████████
    // ████ _faqWithCategories (api) ████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    // OLDCODE
    // private readonly _categories = resource({
    //     loader: ({ abortSignal }) => this.categoryFind(abortSignal),
    // });
    //
    // public readonly categories = computed<BMFaqCategoryType[]>(() =>
    //     this._categories.hasValue() ? this._categories.value() : [],
    // );
    // public readonly loading = computed<boolean>(() => this._categories.isLoading());
    // public readonly error = computed(() => this._categories.error() ?? null);
    //
    // public reload(): void {
    //     this._categories.reload();
    // }

    // NEWCODE
    private readonly _faqWithCategories = resource({
        loader: ({ abortSignal }) => this.faqWithCategoryFind(abortSignal),
    });

    public readonly faqWithCategories = computed<BMFaqCategoryType[]>(() =>
        this._faqWithCategories.hasValue() ? this._faqWithCategories.value() : [],
    );
    public readonly loading = computed<boolean>(() => this._faqWithCategories.isLoading());
    public readonly error = computed(() => this._faqWithCategories.error() ?? null);

    public reload(): void {
        this._faqWithCategories.reload();
    }

    /** one call: every category with its questions inside (fr_faqs) */
    private async faqWithCategoryFind(abortSignal: AbortSignal): Promise<BMFaqCategoryType[]> {
        const resp = await this.api.sdk.graphql.faqCategory.find({
            filter: {
                take: 100,
                withDeleted: false,
                order: { id: { direction: RecordSortDirectionEnum.ASC } },
                where: [{ deleted: { nulls: true }, active: { nulls: true } }],
            },
            selection: {
                rows: {
                    id: true,
                    keyid: true,
                    title: true,
                    desc: true,
                    fr_faqs: {
                        id: true,
                        keyid: true,
                        question: true,
                        answer: true,
                        active: true,
                        deleted: true,
                    },
                },
            },
            signal: abortSignal,
        });

        return (resp.data.rows ?? [])
            .map((row) => ({
                id: row.id as number,
                keyid: row.keyid as string,
                title: row.title ?? '',
                desc: row.desc ?? null,
                // nested rows cannot be filtered by the api, so keep only live ones here
                faqs: (row.fr_faqs ?? [])
                    .filter((faq) => !faq.deleted && !faq.active)
                    .sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
                    .map((faq) => ({
                        id: faq.id as number,
                        keyid: faq.keyid as string,
                        question: faq.question ?? '',
                        answer: faq.answer ?? '',
                    })),
            }))
            .filter((category) => category.faqs.length > 0);
    }

    // ██████████████████████████████████████████████████████████████████
    // ████ UI STATE ████████████████████████████████████████████████████
    // ██████████████████████████████████████████████████████████████████
    /** keyid of the category chip that is selected, '' = All */
    public readonly activeCategoryKeyid = signal<string>('');
    /** keyid of the question that is open, '' = all closed (one open at a time) */
    public readonly openFaqKeyid = signal<string>('');

    /** faq with categories after the chip filter */
    public readonly visibleFaqWithCategories = computed<BMFaqCategoryType[]>(() => {
        const chip = this.activeCategoryKeyid();
        return this.faqWithCategories().filter((category) => !chip || category.keyid === chip);
    });

    public readonly hasFaqWithCategories = computed<boolean>(() => this.faqWithCategories().length > 0);
}
