// file: src/app/module/business/faq/type.ts

/** one question + answer */
export type BMFaqType = {
    id: number;
    keyid: string;
    question: string;
    answer: string;
};

/** one category with its questions */
export type BMFaqCategoryType = {
    id: number;
    keyid: string;
    title: string;
    desc: string | null;
    faqs: BMFaqType[];
};
