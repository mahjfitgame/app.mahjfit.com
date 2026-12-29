// file: src/app/area/open/design-html/type.ts

/** One row of the "Your Daily MahjFit Workout" list (home page, section 2). */
export type DesignHtmlWorkoutFeatureType = {
    title: string;
    text: string;
};

/** One card of the "Why You'll Love It" grid (home page, section 3). */
export type DesignHtmlLoveReasonType = {
    /** icon url, already brand coloured */
    icon: string;
    title: string;
    text: string;
};
